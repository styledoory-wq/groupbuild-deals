-- STAGING only. All fixtures and temporary grants are rolled back in a subtransaction.
DO $qa$
DECLARE
  u uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); a uuid:=gen_random_uuid();
  mail text:='qa-'||gen_random_uuid()::text||'@example.invalid';
  sid uuid; sid2 uuid; reserved uuid; cat text; stamp timestamptz;
BEGIN
  BEGIN
    SELECT id INTO cat FROM public.categories WHERE is_active AND NOT coalesce(is_deleted,false) LIMIT 1;
    IF cat IS NULL THEN RAISE EXCEPTION 'QA needs active category'; END IF;
    INSERT INTO auth.users(id,email,raw_user_meta_data,raw_app_meta_data,created_at,updated_at) VALUES
      (u,mail,'{"user_type":"supplier","business_name":"QA Supplier"}','{}',now(),now()),
      (v,'qa-'||gen_random_uuid()::text||'@example.invalid','{"user_type":"resident"}','{}',now(),now()),
      (a,'qa-'||gen_random_uuid()::text||'@example.invalid','{"user_type":"admin"}','{}',now(),now());
    IF public.has_role(a,'admin'::public.app_role) THEN RAISE EXCEPTION 'QA unauthorized signup role'; END IF;
    INSERT INTO public.suppliers(business_name,email,user_id,is_active,approval_status)
      VALUES ('QA reserved',mail,NULL,false,'draft') RETURNING id INTO reserved;
    PERFORM set_config('request.jwt.claim.sub',u::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',u,'email',mail,'role','authenticated')::text,true);
    SELECT public.save_supplier_onboarding('QA Supplier',NULL,NULL,mail,NULL,'{}',false,'{}','{}',NULL,false) INTO sid;
    IF sid=reserved OR EXISTS(SELECT 1 FROM public.suppliers WHERE id=reserved AND user_id IS NOT NULL) THEN RAISE EXCEPTION 'QA unauthorized claim'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=sid AND approval_status='draft' AND NOT is_active AND admin_notified_at IS NULL) THEN RAISE EXCEPTION 'QA draft'; END IF;
    BEGIN
      PERFORM public.save_supplier_onboarding('QA Supplier',NULL,NULL,mail,NULL,'{}',false,'{}','{}',NULL,true);
      RAISE EXCEPTION 'QA incomplete accepted';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'יש להשלים את פרטי העסק לפני שליחה לאישור' THEN RAISE; END IF;
    END;
    SELECT public.save_supplier_onboarding('QA Supplier','QA Contact','000000000',mail,'QA description',ARRAY[cat],true,'{}','{}',NULL,true) INTO sid2;
    IF sid2 IS DISTINCT FROM sid THEN RAISE EXCEPTION 'QA repeated save duplicate'; END IF;
    SELECT admin_notified_at INTO stamp FROM public.suppliers WHERE id=sid AND approval_status='pending' AND NOT is_active AND onboarding_completed_at IS NOT NULL;
    IF stamp IS NULL THEN RAISE EXCEPTION 'QA completion state'; END IF;
    SELECT public.save_supplier_onboarding('QA Supplier','QA Contact','000000000',mail,'QA description',ARRAY[cat],true,'{}','{}',NULL,true) INTO sid2;
    IF sid2 IS DISTINCT FROM sid OR NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=sid AND admin_notified_at=stamp) THEN RAISE EXCEPTION 'QA duplicate completion'; END IF;
    -- Test direct client edits with the production-style table grant, without changing staging grants permanently.
    GRANT UPDATE ON public.suppliers TO authenticated;
    SET LOCAL ROLE authenticated;
    BEGIN
      UPDATE public.suppliers SET approval_status='approved',is_active=true WHERE id=sid;
      RAISE EXCEPTION 'QA client self approval';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'שינוי סטטוס ספק דורש הרשאת מנהל' THEN RAISE; END IF;
    END;
    UPDATE public.suppliers SET description='QA allowed profile update' WHERE id=sid;
    IF NOT FOUND THEN RAISE EXCEPTION 'QA own profile write blocked'; END IF;
    RESET ROLE;
    -- Approved state fixture: legacy 10-argument edit must preserve approval and active status.
    UPDATE public.suppliers SET approval_status='approved',is_active=true WHERE id=sid;
    SELECT public.save_supplier_onboarding('QA Renamed','QA Contact','000000000',mail,'QA description',ARRAY[cat],true,'{}','{}',NULL) INTO sid2;
    IF sid2 IS DISTINCT FROM sid OR NOT EXISTS(SELECT 1 FROM public.suppliers WHERE id=sid AND approval_status='approved' AND is_active AND business_name='QA Renamed') THEN RAISE EXCEPTION 'QA approved profile edit regression'; END IF;
    PERFORM set_config('request.jwt.claim.sub',v::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',v,'role','authenticated')::text,true);
    BEGIN
      PERFORM public.save_supplier_onboarding('QA forbidden',NULL,NULL,NULL,NULL,'{}',false,'{}','{}',NULL,false);
      RAISE EXCEPTION 'QA resident allowed';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'נדרש חשבון ספק' THEN RAISE; END IF;
    END;
    IF has_function_privilege('anon','public.save_supplier_onboarding(text,text,text,text,text,text[],boolean,uuid[],uuid[],text,boolean)','EXECUTE') THEN RAISE EXCEPTION 'QA anonymous execute'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback synthetic QA';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
  END;
END $qa$;
