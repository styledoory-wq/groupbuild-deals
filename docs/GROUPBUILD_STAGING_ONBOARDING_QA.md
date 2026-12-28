# GroupBuild staging: onboarding security and DB QA (2026-12-28)

Scope: staging project baxsyiwvnfusxfiqcutr only. No production changes, no charges, no real customers, no external notifications or payments. This is not an app release.

## Applied and verified
- `staging_onboarding_privilege_hardening`: signup role selection only allows resident/supplier; untrusted project_id not assigned; supplier ownership lookup only by authenticated user ID, not form email. Direct client writes to profiles, suppliers and user_roles revoked; supplier private rows owner/admin only. Temporary staging restriction, not a complete product permissions model.
- `staging_restrict_sensitive_rpc_and_duplicate_notification`: revoke client execute on 26 sensitive RPC signatures; disable duplicate notification trigger.
- `staging_supplier_draft_completion_contract`: 11-argument RPC matches QA frontend's _completed input; validates completed data, stores incomplete draft, pending inactive after completion, serializes saves per owner, internal notification marker once. Legacy 10-argument RPC no longer executable by app clients. Both older supplier insert notification triggers disabled in staging; new RPC uses explicit internal notification only on completion.
- Two synthetic DB test blocks passed, with guaranteed subtransaction rollback: allowlisted roles; no admin role from user metadata; no supplier claiming by form email; repeated save uses same ID; draft persists; incomplete submit rejected; valid completion moves to pending/inactive; repeated completion retains same notification marker; resident denied supplier RPC. Final counts auth users/profiles/suppliers/notifications/cron jobs all 0. The DB test simulates authenticated claims, not actual login, device, or browser flows; real email/notification delivery and actual admin approval have NOT been tested.
- Final security advisor: 43 anonymous and 48 authenticated SECURITY DEFINER executable warnings (previous 67/74), 11 intentionally closed no-policy tables, 1 extension-in-public warning. Remaining warnings require function-by-function review before external app traffic.
- Remaining: safe admin approval (missing currently), supplier terms RPC (not deployed), profile edit via scoped authorized interface, supplier public directory, full Auth registration and UI integration, review all remaining historical RPCs, complete staging schema/functional migration. Do not enable real payments or referral credit.

## Exact staging-only SQL and test scripts
### hardeningSQL

```sql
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

  RETURN NEW;
END;
$function$
;
CREATE OR REPLACE FUNCTION public.save_supplier_onboarding(_business_name text, _contact_name text DEFAULT NULL::text, _phone text DEFAULT NULL::text, _email text DEFAULT NULL::text, _short_description text DEFAULT NULL::text, _category_ids text[] DEFAULT '{}'::text[], _serves_all_country boolean DEFAULT false, _region_ids uuid[] DEFAULT '{}'::uuid[], _city_ids uuid[] DEFAULT '{}'::uuid[], _logo_url text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  jwt_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  clean_email text := nullif(trim(coalesce(_email, auth.jwt() ->> 'email', '')), '');
  sid uuid;
  valid_category_ids text[] := '{}'::text[];
  valid_region_ids uuid[] := '{}'::uuid[];
  valid_city_ids uuid[] := '{}'::uuid[];
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'נדרש להתחבר מחדש לפני שמירת ההרשמה';
  END IF;

  IF NOT public.has_role(uid, 'supplier'::public.app_role) THEN
    RAISE EXCEPTION 'נדרש חשבון ספק';
  END IF;
  IF nullif(trim(coalesce(_business_name, '')), '') IS NULL OR length(trim(_business_name)) < 2 THEN
    RAISE EXCEPTION 'חסר שם עסק תקין';
  END IF;

  SELECT s.id INTO sid
  FROM public.suppliers s
  WHERE s.user_id = uid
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
      FROM public.regions r
      WHERE r.id = ANY(_region_ids);
    END IF;

    IF array_length(coalesce(_city_ids, '{}'::uuid[]), 1) IS NOT NULL THEN
      SELECT coalesce(array_agg(c.id ORDER BY c.name_he), '{}'::uuid[])
        INTO valid_city_ids
      FROM public.cities c
      WHERE c.id = ANY(_city_ids);
    END IF;
  END IF;

  IF sid IS NULL THEN
    INSERT INTO public.suppliers (
      user_id,
      business_name,
      contact_name,
      phone,
      email,
      short_description,
      categories,
      serves_all_country,
      service_areas,
      logo_url,
      is_active,
      approval_status,
      updated_at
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
      'pending',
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
           is_active = CASE WHEN approval_status IN ('approved','active') THEN is_active ELSE false END,
           approval_status = CASE WHEN approval_status IN ('approved', 'active', 'rejected') THEN approval_status ELSE 'pending' END,
           updated_at = now()
     WHERE id = sid;
  END IF;

  DELETE FROM public.supplier_regions WHERE supplier_id = sid;
  DELETE FROM public.supplier_cities WHERE supplier_id = sid;

  IF NOT coalesce(_serves_all_country, false) THEN
    IF array_length(valid_region_ids, 1) IS NOT NULL THEN
      INSERT INTO public.supplier_regions (supplier_id, region_id)
      SELECT sid, unnest(valid_region_ids)
      ON CONFLICT DO NOTHING;
    END IF;
    IF array_length(valid_city_ids, 1) IS NOT NULL THEN
      INSERT INTO public.supplier_cities (supplier_id, city_id)
      SELECT sid, unnest(valid_city_ids)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN sid;
END;
$function$
;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, TRIGGER, REFERENCES ON TABLE public.suppliers, public.profiles, public.user_roles FROM PUBLIC, anon, authenticated;
REVOKE SELECT ON TABLE public.suppliers, public.profiles, public.user_roles FROM PUBLIC, anon;
ALTER POLICY "Public can view approved active suppliers" ON public.suppliers TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::public.app_role));

```

### rpcHardening

```sql
REVOKE EXECUTE ON FUNCTION public.admin_change_demand_status(_demand_id uuid, _new_status text, _note text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_close_demand(_demand_id uuid, _reason text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_convert_demand_to_deal(_demand_id uuid, _supplier_id uuid, _title text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_decide_committee_request(_id uuid, _approve boolean, _notes text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_get_supplier_billing(_supplier_id uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_invite_suppliers_to_demand(_demand_id uuid, _supplier_ids uuid[]) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_list_supplier_billing() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_message_demand_participants(_demand_id uuid, _subject text, _body text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_revoke_committee_role(_user_id uuid, _project_id text, _reason text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.approve_lead_and_deposit(_interest_id uuid, _lead_status text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.claim_supplier_profile_by_email() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.claim_supplier_profile_by_email(_supplier_id uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.close_expired_deals() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_email(queue_name text, message_id bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enqueue_email(queue_name text, payload jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.issue_vouchers_for_deal(_deal_id text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.migrate_supplier_categories_from_legacy() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(source_queue text, dlq_name text, message_id bigint, payload jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.purge_expired_supplier_leads(_supplier_id uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.purge_old_trashed_leads() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(queue_name text, batch_size integer, vt integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.redeem_voucher(_code text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.resident_mark_deposit_paid(_interest_id uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rollback_supplier_categories_migration() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_deposit_hidden(_deposit_id uuid, _hidden boolean) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.supplier_dispute_deposit(_interest_id uuid, _reason text) FROM PUBLIC, anon, authenticated;
ALTER TABLE public.suppliers DISABLE TRIGGER notify_on_new_supplier;

```

### completionSQL

```sql
CREATE OR REPLACE FUNCTION public.save_supplier_onboarding(_business_name text, _contact_name text, _phone text, _email text, _short_description text, _category_ids text[], _serves_all_country boolean, _region_ids uuid[], _city_ids uuid[], _logo_url text, _completed boolean)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  jwt_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  clean_email text := nullif(trim(coalesce(_email, auth.jwt() ->> 'email', '')), '');
  sid uuid;
  valid_category_ids text[] := '{}'::text[];
  valid_region_ids uuid[] := '{}'::uuid[];
  valid_city_ids uuid[] := '{}'::uuid[];
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'נדרש להתחבר מחדש לפני שמירת ההרשמה';
  END IF;

  IF NOT public.has_role(uid, 'supplier'::public.app_role) THEN
    RAISE EXCEPTION 'נדרש חשבון ספק';
  END IF;
  IF nullif(trim(coalesce(_business_name, '')), '') IS NULL OR length(trim(_business_name)) < 2 THEN
    RAISE EXCEPTION 'חסר שם עסק תקין';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,0));
  SELECT s.id INTO sid
  FROM public.suppliers s
  WHERE s.user_id = uid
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
      FROM public.regions r
      WHERE r.id = ANY(_region_ids);
    END IF;

    IF array_length(coalesce(_city_ids, '{}'::uuid[]), 1) IS NOT NULL THEN
      SELECT coalesce(array_agg(c.id ORDER BY c.name_he), '{}'::uuid[])
        INTO valid_city_ids
      FROM public.cities c
      WHERE c.id = ANY(_city_ids);
    END IF;
  END IF;

  IF sid IS NOT NULL AND EXISTS (SELECT 1 FROM public.suppliers WHERE id=sid AND approval_status IN ('approved','active','rejected')) THEN
    RAISE EXCEPTION 'יש לערוך את הפרופיל דרך ניהול הספק';
  END IF;
  IF sid IS NOT NULL AND NOT coalesce(_completed,false) AND EXISTS (SELECT 1 FROM public.suppliers WHERE id=sid AND onboarding_completed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'ההרשמה כבר הושלמה; יש לשלוח פרטים מלאים';
  END IF;
  IF coalesce(_completed,false) AND (
    length(trim(coalesce(_contact_name,''))) < 2 OR
    length(regexp_replace(coalesce(_phone,''),'[^0-9]','','g')) < 9 OR
    coalesce(clean_email,'') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' OR
    cardinality(valid_category_ids) = 0 OR
    (NOT coalesce(_serves_all_country,false) AND cardinality(valid_region_ids)=0 AND cardinality(valid_city_ids)=0) OR
    length(trim(coalesce(_short_description,''))) < 10
  ) THEN RAISE EXCEPTION 'יש להשלים את פרטי העסק לפני שליחה לאישור'; END IF;
  IF sid IS NULL THEN
    INSERT INTO public.suppliers (
      user_id,
      business_name,
      contact_name,
      phone,
      email,
      short_description,
      categories,
      serves_all_country,
      service_areas,
      logo_url,
      is_active,
      approval_status,
      onboarding_completed_at,
      updated_at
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
      CASE WHEN coalesce(_completed,false) THEN 'pending' ELSE 'draft' END,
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
           is_active = CASE WHEN approval_status IN ('approved','active') THEN is_active ELSE false END,
           approval_status = CASE WHEN approval_status IN ('approved', 'active', 'rejected','pending') THEN approval_status WHEN coalesce(_completed,false) THEN 'pending' ELSE 'draft' END,
           onboarding_completed_at = CASE WHEN coalesce(_completed,false) THEN coalesce(onboarding_completed_at,now()) ELSE onboarding_completed_at END,
           updated_at = now()
     WHERE id = sid;
  END IF;

  DELETE FROM public.supplier_regions WHERE supplier_id = sid;
  DELETE FROM public.supplier_cities WHERE supplier_id = sid;

  IF NOT coalesce(_serves_all_country, false) THEN
    IF array_length(valid_region_ids, 1) IS NOT NULL THEN
      INSERT INTO public.supplier_regions (supplier_id, region_id)
      SELECT sid, unnest(valid_region_ids)
      ON CONFLICT DO NOTHING;
    END IF;
    IF array_length(valid_city_ids, 1) IS NOT NULL THEN
      INSERT INTO public.supplier_cities (supplier_id, city_id)
      SELECT sid, unnest(valid_city_ids)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  IF coalesce(_completed,false) THEN
    UPDATE public.suppliers SET admin_notified_at=now()
      WHERE id=sid AND user_id=uid AND approval_status='pending' AND admin_notified_at IS NULL;
    IF FOUND THEN
      PERFORM public.notify_admins('ספק חדש סיים הרשמה',trim(_business_name)||' ממתין לאישור','system','/admin/suppliers',jsonb_build_object('supplier_id',sid));
    END IF;
  END IF;
  RETURN sid;
END;
$function$
;
REVOKE ALL ON FUNCTION public.save_supplier_onboarding(text,text,text,text,text,text[],boolean,uuid[],uuid[],text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_supplier_onboarding(text,text,text,text,text,text[],boolean,uuid[],uuid[],text,boolean) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.save_supplier_onboarding(text,text,text,text,text,text[],boolean,uuid[],uuid[],text) FROM PUBLIC, anon, authenticated;
ALTER TABLE public.suppliers DISABLE TRIGGER trg_notify_new_supplier;
```

### qaSQL

```sql
DO $qa$
DECLARE
  supplier_uid uuid := gen_random_uuid();
  resident_uid uuid := gen_random_uuid();
  reserved_supplier uuid;
  created_supplier uuid;
  second_supplier uuid;
  qa_email text := 'supplier-' || gen_random_uuid()::text || '@example.invalid';
  reserved_email text := 'reserved-' || gen_random_uuid()::text || '@example.invalid';
BEGIN
  BEGIN
    INSERT INTO auth.users(id,email,raw_user_meta_data,raw_app_meta_data,created_at,updated_at)
      VALUES (supplier_uid,qa_email,'{"user_type":"supplier","full_name":"QA Supplier"}','{}',now(),now()),
             (resident_uid,'resident-'||gen_random_uuid()::text||'@example.invalid','{"user_type":"admin","full_name":"QA Resident"}','{}',now(),now());
    IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=supplier_uid AND role='supplier') THEN
      RAISE EXCEPTION 'QA supplier role missing';
    END IF;
    IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=resident_uid AND role='admin') THEN
      RAISE EXCEPTION 'QA unauthorized admin role';
    END IF;
    INSERT INTO public.suppliers(business_name,email,user_id,is_active,approval_status)
      VALUES ('Reserved QA supplier',reserved_email,NULL,false,'pending') RETURNING id INTO reserved_supplier;
    PERFORM set_config('request.jwt.claim.sub',supplier_uid::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',supplier_uid,'email',qa_email,'role','authenticated')::text,true);
    SELECT public.save_supplier_onboarding('QA Supplier',_email=>reserved_email) INTO created_supplier;
    IF created_supplier=reserved_supplier OR EXISTS(SELECT 1 FROM public.suppliers WHERE id=reserved_supplier AND user_id IS NOT NULL) THEN
      RAISE EXCEPTION 'QA supplier ownership violation';
    END IF;
    IF NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=created_supplier AND user_id=supplier_uid AND approval_status='pending' AND NOT is_active) THEN
      RAISE EXCEPTION 'QA incorrect new supplier state';
    END IF;
    SELECT public.save_supplier_onboarding('QA Supplier updated',_email=>qa_email) INTO second_supplier;
    IF second_supplier IS DISTINCT FROM created_supplier THEN RAISE EXCEPTION 'QA duplicate signup'; END IF;
    PERFORM set_config('request.jwt.claim.sub',resident_uid::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',resident_uid,'role','authenticated')::text,true);
    BEGIN
      PERFORM public.save_supplier_onboarding('QA forbidden');
      RAISE EXCEPTION 'QA unexpected success';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'נדרש חשבון ספק' THEN RAISE; END IF;
    END;
    RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='rollback synthetic QA';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    NULL;
  END;
END
$qa$;
```

### qaCompletion

```sql
DO $qa$
DECLARE
  u uuid := gen_random_uuid();
  v uuid := gen_random_uuid();
  sid uuid;
  sid2 uuid;
  reserved uuid;
  cat text;
  stamp timestamptz;
  mail text := 'qa-'||gen_random_uuid()::text||'@example.invalid';
  othermail text := 'reserved-'||gen_random_uuid()::text||'@example.invalid';
BEGIN
  BEGIN
    SELECT id INTO cat FROM public.categories WHERE coalesce(is_active,true) AND NOT coalesce(is_deleted,false) ORDER BY id LIMIT 1;
    IF cat IS NULL THEN RAISE EXCEPTION 'QA no active category'; END IF;
    INSERT INTO auth.users(id,email,raw_user_meta_data,raw_app_meta_data,created_at,updated_at) VALUES
    (u,mail,'{"user_type":"supplier","full_name":"QA Supplier"}','{}',now(),now()),
    (v,'qa-'||gen_random_uuid()::text||'@example.invalid','{"user_type":"resident"}','{}',now(),now());
    INSERT INTO public.suppliers(business_name,email,user_id,is_active,approval_status) VALUES ('QA reserved',othermail,NULL,false,'pending') RETURNING id INTO reserved;
    PERFORM set_config('request.jwt.claim.sub',u::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'email',mail,'role','authenticated')::text,true);
    SELECT public.save_supplier_onboarding('QA Supplier',NULL,NULL,othermail,NULL,'{}',false,'{}','{}',NULL,false) INTO sid;
    IF sid=reserved OR EXISTS(SELECT 1 FROM public.suppliers WHERE id=reserved AND user_id IS NOT NULL) THEN RAISE EXCEPTION 'QA ownership mismatch'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=sid AND approval_status='draft' AND NOT is_active AND onboarding_completed_at IS NULL AND admin_notified_at IS NULL) THEN RAISE EXCEPTION 'QA draft state'; END IF;
    BEGIN
      PERFORM public.save_supplier_onboarding('QA Supplier',NULL,NULL,mail,NULL,'{}',false,'{}','{}',NULL,true);
      RAISE EXCEPTION 'QA invalid data accepted';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> 'יש להשלים את פרטי העסק לפני שליחה לאישור' THEN RAISE; END IF;
    END;
    SELECT public.save_supplier_onboarding('QA Supplier','QA Contact','000000000',mail,'QA supplier description',ARRAY[cat],true,'{}','{}',NULL,true) INTO sid2;
    IF sid2 IS DISTINCT FROM sid THEN RAISE EXCEPTION 'QA duplicate supplier'; END IF;
    SELECT admin_notified_at INTO stamp FROM public.suppliers WHERE id=sid AND approval_status='pending' AND NOT is_active AND onboarding_completed_at IS NOT NULL;
    IF stamp IS NULL THEN RAISE EXCEPTION 'QA not submitted'; END IF;
    SELECT public.save_supplier_onboarding('QA Supplier','QA Contact','000000000',mail,'QA supplier description',ARRAY[cat],true,'{}','{}',NULL,true) INTO sid2;
    IF sid2 IS DISTINCT FROM sid OR NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=sid AND admin_notified_at=stamp) THEN RAISE EXCEPTION 'QA duplicate submission'; END IF;
    PERFORM set_config('request.jwt.claim.sub',v::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',v,'role','authenticated')::text,true);
    BEGIN
      PERFORM public.save_supplier_onboarding('QA forbidden',NULL,NULL,NULL,NULL,'{}',false,'{}','{}',NULL,false);
      RAISE EXCEPTION 'QA unexpected success';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'נדרש חשבון ספק' THEN RAISE; END IF;
    END;
    RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='rollback synthetic QA';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
  END;
END
$qa$;
```
