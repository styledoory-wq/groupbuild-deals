-- REVIEW CANDIDATE, staging only. Apply AFTER review_supplier_onboarding_release.sql.
-- Public catalog project selection is intentionally not private project membership.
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
    CASE WHEN meta_user_type = 'resident' THEN (SELECT p.id FROM public.projects p WHERE p.id = NEW.raw_user_meta_data->>'project_id' AND p.is_active AND NOT p.is_deleted) ELSE NULL END,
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


CREATE OR REPLACE FUNCTION public.complete_onboarding(_role text,_full_name text,_city text,_business_name text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $fn$
DECLARE uid uuid:=auth.uid(); role_val public.app_role; completed boolean; existing_type text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'auth_required'; END IF;
  IF _role IS NULL OR _role NOT IN ('resident','supplier') THEN RAISE EXCEPTION 'invalid_role'; END IF;
  role_val:=_role::public.app_role;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('onboarding:'||uid::text,0));
  SELECT onboarding_completed,user_type INTO completed,existing_type FROM public.profiles WHERE id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'profile_missing'; END IF;
  IF EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=uid AND role<>role_val)
    OR (coalesce(completed,false) AND existing_type IS DISTINCT FROM _role)
  THEN RAISE EXCEPTION 'account_type_conflict'; END IF;
  IF length(trim(coalesce(_full_name,'')))<2 OR
      (_role='resident' AND length(trim(coalesce(_city,'')))<1) OR
      (_role='supplier' AND length(trim(coalesce(_business_name,'')))<2)
  THEN RAISE EXCEPTION 'incomplete_profile'; END IF;
  UPDATE public.profiles SET full_name=trim(_full_name), user_type=_role,
    city=CASE WHEN _role='resident' THEN trim(_city) ELSE city END,
    business_name=CASE WHEN _role='supplier' THEN trim(_business_name) ELSE business_name END,
    onboarding_completed=true,updated_at=now() WHERE id=uid;
  INSERT INTO public.user_roles(user_id,role) VALUES(uid,role_val) ON CONFLICT DO NOTHING;
END;
$fn$;
REVOKE ALL ON FUNCTION public.complete_onboarding(text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.complete_onboarding(text,text,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_resident_project_selection() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $fn$
BEGIN
  IF current_user NOT IN ('anon','authenticated') OR public.has_role(auth.uid(),'admin'::public.app_role) THEN RETURN NEW; END IF;
  IF TG_OP='UPDATE' AND NEW.user_type IS DISTINCT FROM OLD.user_type THEN RAISE EXCEPTION 'account_type_conflict'; END IF;
  IF TG_OP='INSERT' AND NEW.user_type NOT IN ('resident','supplier') THEN RAISE EXCEPTION 'invalid_role'; END IF;
  IF NEW.project_id IS NOT NULL AND (TG_OP='INSERT' OR NEW.project_id IS DISTINCT FROM OLD.project_id) THEN
    IF NOT EXISTS(SELECT 1 FROM public.projects p WHERE p.id=NEW.project_id AND p.is_active AND NOT p.is_deleted) THEN
      RAISE EXCEPTION 'invalid_public_project';
    END IF;
  END IF;
  RETURN NEW;
END;
$fn$;
DROP TRIGGER IF EXISTS guard_resident_project_selection ON public.profiles;
CREATE TRIGGER guard_resident_project_selection BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_resident_project_selection();
REVOKE ALL ON FUNCTION public.guard_resident_project_selection() FROM PUBLIC,anon,authenticated;

-- Creation trigger and accept RPC are the authorized insert paths; no self-join by project UUID.
ALTER POLICY "upm_insert_owner" ON public.user_project_members WITH CHECK (public.user_project_role_of(project_id,auth.uid())='owner' AND role IN ('partner','viewer'));
ALTER POLICY "upi_insert_owner_partner" ON public.user_project_invitations WITH CHECK (invited_by=auth.uid() AND role IN ('partner','viewer') AND public.user_project_role_of(project_id,auth.uid()) IN ('owner','partner'));
CREATE OR REPLACE FUNCTION public.accept_user_project_invitation(_token text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $fn$
DECLARE v_inv public.user_project_invitations%ROWTYPE; u uuid:=auth.uid();
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'auth_required'; END IF;
  IF NOT (public.has_role(u,'resident'::public.app_role) OR public.has_role(u,'committee'::public.app_role)) THEN RAISE EXCEPTION 'not_authorized'; END IF;
  SELECT * INTO v_inv FROM public.user_project_invitations WHERE token=_token LIMIT 1 FOR UPDATE;
  IF v_inv.id IS NULL THEN RAISE EXCEPTION 'invitation_not_found'; END IF;
  IF v_inv.expires_at<now() THEN RAISE EXCEPTION 'invitation_expired'; END IF;
  IF v_inv.role NOT IN ('partner','viewer') OR coalesce(public.user_project_role_of(v_inv.project_id,v_inv.invited_by)::text,'') NOT IN ('owner','partner') THEN RAISE EXCEPTION 'invitation_invalid'; END IF;
  IF nullif(trim(v_inv.invited_email),'') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM auth.users WHERE id=u AND email_confirmed_at IS NOT NULL AND lower(email)=lower(trim(v_inv.invited_email))) THEN RAISE EXCEPTION 'invitation_identity_mismatch'; END IF;
  IF nullif(trim(v_inv.invited_phone),'') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM auth.users WHERE id=u AND phone_confirmed_at IS NOT NULL AND regexp_replace(coalesce(phone,''),'[^0-9]','','g')=regexp_replace(v_inv.invited_phone,'[^0-9]','','g')) THEN RAISE EXCEPTION 'invitation_identity_mismatch'; END IF;
  INSERT INTO public.user_project_members(project_id,user_id,role) VALUES(v_inv.project_id,u,v_inv.role)
    ON CONFLICT(project_id,user_id) DO NOTHING;
  UPDATE public.user_project_invitations SET accepted_at=now(),accepted_by=u WHERE id=v_inv.id AND accepted_at IS NULL;
  RETURN v_inv.project_id;
END;
$fn$;
REVOKE ALL ON FUNCTION public.accept_user_project_invitation(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.accept_user_project_invitation(text) TO authenticated;
CREATE OR REPLACE FUNCTION public.ensure_user_project()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_project uuid;
  v_full_name text;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'auth_required';
  END IF;

  IF NOT (public.has_role(v_user,'resident'::public.app_role) OR public.has_role(v_user,'committee'::public.app_role)) THEN RAISE EXCEPTION 'not_authorized'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('project:'||v_user::text,0));

  SELECT project_id
    INTO v_project
  FROM public.user_project_members
  WHERE user_id = v_user
  ORDER BY joined_at ASC
  LIMIT 1;

  IF v_project IS NOT NULL THEN
    RETURN v_project;
  END IF;

  SELECT full_name
    INTO v_full_name
  FROM public.profiles
  WHERE id = v_user
  LIMIT 1;

  INSERT INTO public.user_projects (name, project_type, created_by)
  VALUES (
    COALESCE(NULLIF(v_full_name, ''), 'הפרויקט שלי'),
    NULL,
    v_user
  )
  RETURNING id INTO v_project;

  INSERT INTO public.user_project_members (project_id, user_id, role)
  VALUES (v_project, v_user, 'owner')
  ON CONFLICT (project_id, user_id) DO UPDATE SET role = 'owner';

  INSERT INTO public.user_project_data (project_id)
  VALUES (v_project)
  ON CONFLICT (project_id) DO NOTHING;

  RETURN v_project;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_user_project() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ensure_user_project() FROM anon;
GRANT EXECUTE ON FUNCTION public.ensure_user_project() TO authenticated;
