-- STAGING only, no referral records, no mail/payment calls, all fixtures rolled back.
DO $qa$
DECLARE u uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); sid uuid; cat text;
  mail text:='qa-'||gen_random_uuid()::text||'@example.invalid'; result jsonb;
BEGIN
  BEGIN
    SELECT id INTO cat FROM public.categories WHERE is_active AND NOT coalesce(is_deleted,false) LIMIT 1;
    INSERT INTO auth.users(id,email,raw_user_meta_data,raw_app_meta_data,created_at,updated_at) VALUES
      (u,mail,'{"user_type":"supplier"}','{}',now(),now()),
      (a,'qa-'||gen_random_uuid()::text||'@example.invalid','{"user_type":"resident"}','{}',now(),now());
    INSERT INTO public.user_roles(user_id,role) VALUES (a,'admin'::public.app_role);
    PERFORM set_config('request.jwt.claim.sub',u::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'email',mail,'role','authenticated')::text,true);
    SET LOCAL ROLE authenticated;
    SELECT public.save_supplier_onboarding('QA Supplier','QA Contact','000000000',mail,'QA description',ARRAY[cat],true,'{}','{}',NULL,true) INTO sid;
    BEGIN
      PERFORM public.admin_approve_supplier(sid,true);
      RAISE EXCEPTION 'QA supplier admin approval';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'not_authorized' THEN RAISE; END IF;
    END;
    RESET ROLE;
    PERFORM set_config('request.jwt.claim.sub',a::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
    SET LOCAL ROLE authenticated;
    SELECT public.admin_approve_supplier(sid,true) INTO result;
    IF result->>'ok' IS DISTINCT FROM 'true' OR result->>'approval_status' IS DISTINCT FROM 'approved' THEN RAISE EXCEPTION 'QA admin not approved'; END IF;
    IF result->'grant'->>'error' IS DISTINCT FROM 'no_referral' THEN RAISE EXCEPTION 'QA unexpected reward branch'; END IF;
    RESET ROLE;
    IF NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=sid AND approval_status='approved' AND is_active) THEN RAISE EXCEPTION 'QA approved state'; END IF;
    SET LOCAL ROLE authenticated;
    SELECT public.admin_approve_supplier(sid,false) INTO result;
    IF result->>'approval_status' IS DISTINCT FROM 'rejected' THEN RAISE EXCEPTION 'QA admin rejection'; END IF;
    RESET ROLE;
    IF NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=sid AND approval_status='rejected' AND NOT is_active) THEN RAISE EXCEPTION 'QA rejected state'; END IF;
    IF has_function_privilege('anon','public.admin_approve_supplier(uuid,boolean)','EXECUTE') OR has_function_privilege('authenticated','public.grant_referral_reward(uuid)','EXECUTE') THEN RAISE EXCEPTION 'QA unauthorized execute'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback synthetic QA';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
  END;
END $qa$;
