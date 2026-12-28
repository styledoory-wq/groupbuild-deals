-- REVIEW CANDIDATE: staging-tested; do not auto-apply to production before backup/QA.
-- Existing 11-argument function has defaults on production; remove overload ambiguity.
DROP FUNCTION public.save_supplier_onboarding(text,text,text,text,text,text[],boolean,uuid[],uuid[],text,boolean) RESTRICT;
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  meta_user_type TEXT := CASE WHEN NEW.raw_user_meta_data->>'user_type' IN ('resident','supplier') THEN NEW.raw_user_meta_data->>'user_type' ELSE NULL END;
  has_explicit_type BOOLEAN := meta_user_type IS NOT NULL AND meta_user_type <> '';
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, city, user_type, business_name, project_id, onboarding_completed)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone),
    COALESCE(NEW.raw_user_meta_data->>'city', ''),
    COALESCE(meta_user_type, 'resident'),
    NULLIF(NEW.raw_user_meta_data->>'business_name', ''),
    NULL,
    has_explicit_type
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = now();

  IF has_explicit_type THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, meta_user_type::app_role)
    ON CONFLICT DO NOTHING;
  END IF;

  IF meta_user_type = 'supplier' THEN
    INSERT INTO public.suppliers (
      user_id, business_name, contact_name, phone, email,
      is_active, approval_status, updated_at
    )
    SELECT
      NEW.id,
      COALESCE(NULLIF(NEW.raw_user_meta_data->>'business_name',''), NULLIF(NEW.raw_user_meta_data->>'full_name',''), 'הרשמה שלא הושלמה'),
      NULLIF(NEW.raw_user_meta_data->>'full_name',''),
      COALESCE(NULLIF(NEW.raw_user_meta_data->>'phone',''), NEW.phone),
      NEW.email,
      false,
      'draft',
      now()
    WHERE NOT EXISTS (
      SELECT 1 FROM public.suppliers s WHERE s.user_id = NEW.id
    );
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_supplier_onboarding(
  _business_name text,
  _contact_name text,
  _phone text,
  _email text,
  _short_description text,
  _category_ids text[],
  _serves_all_country boolean,
  _region_ids uuid[],
  _city_ids uuid[],
  _logo_url text,
  _completed boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  clean_email text := nullif(trim(coalesce(_email, auth.jwt() ->> 'email', '')), '');
  sid uuid;
  prev_status text;
  prev_completed timestamptz;
  valid_category_ids text[] := '{}'::text[];
  valid_region_ids uuid[] := '{}'::uuid[];
  valid_city_ids uuid[] := '{}'::uuid[];
  new_status text;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'נדרש להתחבר מחדש לפני שמירת ההרשמה';
  END IF;

  IF NOT public.has_role(uid, 'supplier'::public.app_role) THEN
    RAISE EXCEPTION 'נדרש חשבון ספק';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,0));

  IF nullif(trim(coalesce(_business_name, '')), '') IS NULL OR length(trim(_business_name)) < 2 THEN
    RAISE EXCEPTION 'חסר שם עסק תקין';
  END IF;

  SELECT s.id, s.approval_status, s.onboarding_completed_at
    INTO sid, prev_status, prev_completed
  FROM public.suppliers s
  WHERE s.user_id = uid AND NOT coalesce(s.is_deleted,false)
  ORDER BY s.updated_at DESC NULLS LAST, s.created_at DESC NULLS LAST
  LIMIT 1;

  IF array_length(coalesce(_category_ids, '{}'::text[]), 1) IS NOT NULL THEN
    SELECT coalesce(array_agg(c.id ORDER BY c.display_order, c.name), '{}'::text[])
      INTO valid_category_ids
    FROM public.categories c
    WHERE c.id = ANY(_category_ids)
      AND coalesce(c.is_active, true) = true
      AND coalesce(c.is_deleted, false) = false;
  END IF;

  IF NOT coalesce(_serves_all_country, false) THEN
    IF array_length(coalesce(_region_ids, '{}'::uuid[]), 1) IS NOT NULL THEN
      SELECT coalesce(array_agg(r.id ORDER BY r.name_he), '{}'::uuid[])
        INTO valid_region_ids
      FROM public.regions r WHERE r.id = ANY(_region_ids);
    END IF;
    IF array_length(coalesce(_city_ids, '{}'::uuid[]), 1) IS NOT NULL THEN
      SELECT coalesce(array_agg(c.id ORDER BY c.name_he), '{}'::uuid[])
        INTO valid_city_ids
      FROM public.cities c WHERE c.id = ANY(_city_ids);
    END IF;
  END IF;

  IF coalesce(_completed,false) AND coalesce(prev_status,'') NOT IN ('approved','active','rejected') AND (
    length(trim(coalesce(_contact_name,''))) < 2 OR
    length(regexp_replace(coalesce(_phone,''),'[^0-9]','','g')) < 9 OR
    coalesce(clean_email,'') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' OR
    cardinality(valid_category_ids) = 0 OR
    (NOT coalesce(_serves_all_country,false) AND cardinality(valid_region_ids)=0 AND cardinality(valid_city_ids)=0) OR
    length(trim(coalesce(_short_description,''))) < 10
  ) THEN RAISE EXCEPTION 'יש להשלים את פרטי העסק לפני שליחה לאישור'; END IF;

  IF coalesce(prev_status,'') IN ('approved','active','rejected') THEN
    new_status := prev_status;
  ELSIF coalesce(_completed, false) OR prev_completed IS NOT NULL OR prev_status = 'pending' THEN
    new_status := 'pending';
  ELSE
    new_status := 'draft';
  END IF;

  IF sid IS NULL THEN
    INSERT INTO public.suppliers (
      user_id, business_name, contact_name, phone, email, short_description,
      categories, serves_all_country, service_areas, logo_url,
      is_active, approval_status, onboarding_completed_at, updated_at
    ) VALUES (
      uid,
      trim(_business_name),
      nullif(trim(coalesce(_contact_name, '')), ''),
      nullif(trim(coalesce(_phone, '')), ''),
      clean_email,
      nullif(trim(coalesce(_short_description, '')), ''),
      valid_category_ids,
      coalesce(_serves_all_country, false),
      CASE WHEN coalesce(_serves_all_country, false) THEN ARRAY['כל הארץ']::text[] ELSE '{}'::text[] END,
      nullif(trim(coalesce(_logo_url, '')), ''),
      false,
      new_status,
      CASE WHEN coalesce(_completed,false) THEN now() ELSE NULL END,
      now()
    )
    RETURNING id INTO sid;
  ELSE
    UPDATE public.suppliers
       SET user_id = uid,
           business_name = trim(_business_name),
           contact_name = nullif(trim(coalesce(_contact_name, '')), ''),
           phone = nullif(trim(coalesce(_phone, '')), ''),
           email = coalesce(clean_email, email, nullif(auth.jwt() ->> 'email', '')),
           short_description = nullif(trim(coalesce(_short_description, '')), ''),
           categories = valid_category_ids,
           serves_all_country = coalesce(_serves_all_country, false),
           service_areas = CASE WHEN coalesce(_serves_all_country, false) THEN ARRAY['כל הארץ']::text[] ELSE '{}'::text[] END,
           logo_url = nullif(trim(coalesce(_logo_url, '')), ''),
           is_active = CASE WHEN new_status IN ('approved','active') THEN is_active ELSE false END,
           approval_status = new_status,
           onboarding_completed_at = CASE
             WHEN coalesce(_completed,false) THEN coalesce(onboarding_completed_at, now())
             ELSE onboarding_completed_at END,
           updated_at = now()
     WHERE id = sid;
  END IF;

  DELETE FROM public.supplier_regions WHERE supplier_id = sid;
  DELETE FROM public.supplier_cities WHERE supplier_id = sid;

  IF NOT coalesce(_serves_all_country, false) THEN
    IF array_length(valid_region_ids, 1) IS NOT NULL THEN
      INSERT INTO public.supplier_regions (supplier_id, region_id)
      SELECT sid, unnest(valid_region_ids) ON CONFLICT DO NOTHING;
    END IF;
    IF array_length(valid_city_ids, 1) IS NOT NULL THEN
      INSERT INTO public.supplier_cities (supplier_id, city_id)
      SELECT sid, unnest(valid_city_ids) ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  -- notify admins once, when onboarding is first completed
  IF coalesce(_completed, false) AND new_status = 'pending' THEN
    UPDATE public.suppliers SET admin_notified_at = now() WHERE id = sid AND user_id = uid AND admin_notified_at IS NULL;
    IF FOUND THEN
      PERFORM public.notify_admins(
        'ספק חדש סיים הרשמה',
        trim(_business_name) || ' ממתין לאישור',
        'supplier_pending',
        '/admin/suppliers/' || sid::text,
        jsonb_build_object('supplier_id', sid)
      );
    END IF;
  END IF;

  RETURN sid;
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_supplier_onboarding(
 _business_name text, _contact_name text DEFAULT NULL, _phone text DEFAULT NULL,
 _email text DEFAULT NULL, _short_description text DEFAULT NULL, _category_ids text[] DEFAULT '{}'::text[],
 _serves_all_country boolean DEFAULT false, _region_ids uuid[] DEFAULT '{}'::uuid[],
 _city_ids uuid[] DEFAULT '{}'::uuid[], _logo_url text DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $fn$
DECLARE should_complete boolean;
BEGIN
  -- Legacy client: only infer completion when all required fields were supplied.
  should_complete := length(trim(coalesce(_contact_name,''))) >= 2
    AND length(regexp_replace(coalesce(_phone,''),'[^0-9]','','g')) >= 9
    AND coalesce(_email,auth.jwt()->>'email','') ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    AND cardinality(coalesce(_category_ids,'{}'::text[])) > 0
    AND (coalesce(_serves_all_country,false) OR cardinality(coalesce(_region_ids,'{}'::uuid[])) > 0 OR cardinality(coalesce(_city_ids,'{}'::uuid[])) > 0)
    AND length(trim(coalesce(_short_description,''))) >= 10;
  RETURN public.save_supplier_onboarding(_business_name,_contact_name,_phone,_email,_short_description,
    _category_ids,_serves_all_country,_region_ids,_city_ids,_logo_url,should_complete);
END;
$fn$;

REVOKE ALL ON FUNCTION public.save_supplier_onboarding(text,text,text,text,text,text[],boolean,uuid[],uuid[],text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_supplier_onboarding(text,text,text,text,text,text[],boolean,uuid[],uuid[],text,boolean) TO authenticated;
REVOKE ALL ON FUNCTION public.save_supplier_onboarding(text,text,text,text,text,text[],boolean,uuid[],uuid[],text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_supplier_onboarding(text,text,text,text,text,text[],boolean,uuid[],uuid[],text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.claim_supplier_profile_by_email() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.claim_supplier_profile_by_email(uuid) FROM PUBLIC, anon, authenticated;
ALTER TABLE public.suppliers DISABLE TRIGGER notify_on_new_supplier;
ALTER TABLE public.suppliers DISABLE TRIGGER trg_notify_new_supplier;
CREATE OR REPLACE FUNCTION public.guard_supplier_client_write() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $fn$
BEGIN
  -- Definer RPCs, verified admins and server operations retain their existing responsibilities.
  IF current_user NOT IN ('authenticated','anon') OR public.has_role(auth.uid(),'admin'::public.app_role) THEN RETURN NEW; END IF;
  IF auth.uid() IS NULL OR NEW.user_id IS DISTINCT FROM auth.uid() OR NOT public.has_role(auth.uid(),'supplier'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  IF TG_OP='INSERT' THEN
    IF NEW.approval_status IS DISTINCT FROM 'draft' OR coalesce(NEW.is_active,false) OR NEW.onboarding_completed_at IS NOT NULL OR NEW.admin_notified_at IS NOT NULL OR NEW.accepted_terms_at IS NOT NULL OR NEW.accepted_terms_version IS NOT NULL OR NEW.accepted_terms_metadata IS NOT NULL OR coalesce(NEW.is_deleted,false) THEN
      RAISE EXCEPTION 'יש לשמור הרשמה דרך אשף הספקים';
    END IF;
  ELSE
    IF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.approval_status IS DISTINCT FROM OLD.approval_status
      OR NEW.onboarding_completed_at IS DISTINCT FROM OLD.onboarding_completed_at
      OR NEW.admin_notified_at IS DISTINCT FROM OLD.admin_notified_at
      OR NEW.accepted_terms_at IS DISTINCT FROM OLD.accepted_terms_at
      OR NEW.accepted_terms_version IS DISTINCT FROM OLD.accepted_terms_version
      OR NEW.accepted_terms_metadata IS DISTINCT FROM OLD.accepted_terms_metadata
      OR NEW.terms_version IS DISTINCT FROM OLD.terms_version
      OR NEW.requires_reacceptance IS DISTINCT FROM OLD.requires_reacceptance
      OR NEW.is_deleted IS DISTINCT FROM OLD.is_deleted
      OR (coalesce(NEW.is_active,false) AND NEW.approval_status NOT IN ('approved','active') AND NEW.is_active IS DISTINCT FROM OLD.is_active)
    THEN RAISE EXCEPTION 'שינוי סטטוס ספק דורש הרשאת מנהל'; END IF;
  END IF;
  RETURN NEW;
END;
$fn$;
DROP TRIGGER IF EXISTS guard_supplier_client_write ON public.suppliers;
CREATE TRIGGER guard_supplier_client_write BEFORE INSERT OR UPDATE ON public.suppliers
FOR EACH ROW EXECUTE FUNCTION public.guard_supplier_client_write();
REVOKE ALL ON FUNCTION public.guard_supplier_client_write() FROM PUBLIC, anon, authenticated;
