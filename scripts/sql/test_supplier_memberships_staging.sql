-- Staging only. All synthetic rows and launch changes are rolled back. Never run on production.
DO $qa$
DECLARE
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); p uuid:=gen_random_uuid(); n uuid:=gen_random_uuid(); resident uuid:=gen_random_uuid(); deleted_user uuid:=gen_random_uuid();
 sa uuid:=gen_random_uuid(); sb uuid:=gen_random_uuid(); sp uuid:=gen_random_uuid(); sn uuid:=gen_random_uuid(); deleted_supplier uuid:=gen_random_uuid();
 granted integer; result jsonb;
BEGIN
 BEGIN
  LOCK TABLE public.suppliers IN SHARE ROW EXCLUSIVE MODE;
  IF EXISTS(SELECT 1 FROM public.suppliers WHERE user_id IS NOT NULL AND is_active AND approval_status IN ('approved','active')) OR EXISTS(SELECT 1 FROM public.supplier_membership_periods) OR EXISTS(SELECT 1 FROM public.supplier_membership_rollout WHERE launched_at IS NOT NULL) THEN RAISE EXCEPTION 'QA aborted: existing eligible suppliers or launch'; END IF;
  INSERT INTO public.suppliers(id,user_id,business_name,is_active,approval_status,is_deleted) VALUES
    (sa,a,'QA membership A',true,'approved',false),
    (sb,b,'QA membership B',true,'active',false),
    (sp,p,'QA pending',false,'pending',false),
    (deleted_supplier,deleted_user,'QA deleted',true,'approved',true);
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','user_metadata',jsonb_build_object('groupbuild_supplier_plan_preference','premium'))::text,true);
  SET LOCAL ROLE authenticated;
  IF public.get_my_supplier_membership()->>'state' IS DISTINCT FROM 'prelaunch' THEN RAISE EXCEPTION 'QA prelaunch failed'; END IF;
  BEGIN
    INSERT INTO public.supplier_membership_periods VALUES(sa,a,'web','premium',now(),now()+interval '1 day',NULL);
    RAISE EXCEPTION 'QA forged grant accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.launch_supplier_membership_trials();
    RAISE EXCEPTION 'QA unauthorized launch accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RESET ROLE;
  SET LOCAL ROLE service_role;
  SELECT public.launch_supplier_membership_trials() INTO granted;
  IF granted<>2 THEN RAISE EXCEPTION 'QA incorrect cohort count: %',granted; END IF;
  BEGIN
    PERFORM public.launch_supplier_membership_trials();
    RAISE EXCEPTION 'QA duplicate launch';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'already_launched' THEN RAISE; END IF; END;
  RESET ROLE;
  SET LOCAL ROLE authenticated;
  result:=public.get_my_supplier_membership();
  IF result->>'state' IS DISTINCT FROM 'trial' OR result->>'plan' IS DISTINCT FROM 'premium' THEN RAISE EXCEPTION 'QA trial status'; END IF;
  IF (SELECT count(*) FROM public.supplier_membership_periods)<>1 OR EXISTS(SELECT 1 FROM public.supplier_membership_periods WHERE supplier_id=sb) THEN RAISE EXCEPTION 'QA cross-account read'; END IF;
  IF (SELECT valid_until-valid_from FROM public.supplier_membership_periods) IS DISTINCT FROM interval '720 hours' THEN RAISE EXCEPTION 'QA trial duration'; END IF;
  RESET ROLE;
  INSERT INTO public.suppliers(id,user_id,business_name,is_active,approval_status,is_deleted) VALUES(sn,n,'QA new supplier',true,'approved',false);
  UPDATE public.supplier_membership_periods SET valid_from=now()-interval '721 hours',valid_until=now()-interval '1 hour' WHERE supplier_id=sa;
  SET LOCAL ROLE authenticated;
  IF public.get_my_supplier_membership()->>'state' IS DISTINCT FROM 'free' THEN RAISE EXCEPTION 'QA expiry'; END IF;
  PERFORM set_config('request.jwt.claim.sub',n::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',n,'role','authenticated')::text,true);
  IF public.get_my_supplier_membership()->>'state' IS DISTINCT FROM 'free' THEN RAISE EXCEPTION 'QA new supplier'; END IF;
  PERFORM set_config('request.jwt.claim.sub',p::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',p,'role','authenticated')::text,true);
  IF public.get_my_supplier_membership()->>'state' IS DISTINCT FROM 'unavailable' THEN RAISE EXCEPTION 'QA pending status'; END IF;
  PERFORM set_config('request.jwt.claim.sub',resident::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',resident,'role','authenticated')::text,true);
  IF public.get_my_supplier_membership()->>'state' IS DISTINCT FROM 'unavailable' OR EXISTS(SELECT 1 FROM public.supplier_membership_periods) THEN RAISE EXCEPTION 'QA unrelated account'; END IF;
  RESET ROLE;
  INSERT INTO public.supplier_membership_periods VALUES(sa,a,'web','business',now()-interval '1 hour',now()+interval '1 day',NULL);
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  SET LOCAL ROLE authenticated;
  result:=public.get_my_supplier_membership();
  IF result->>'state' IS DISTINCT FROM 'active' OR result->>'plan' IS DISTINCT FROM 'business' THEN RAISE EXCEPTION 'QA simulated paid status'; END IF;
  RESET ROLE;
  UPDATE public.supplier_membership_periods SET revoked_at=now() WHERE supplier_id=sa AND source='web';
  SET LOCAL ROLE authenticated;
  IF public.get_my_supplier_membership()->>'state' IS DISTINCT FROM 'free' THEN RAISE EXCEPTION 'QA revoked status'; END IF;
  RESET ROLE;
  RESET ROLE;
  UPDATE public.suppliers SET is_deleted=true WHERE id=sb;
  PERFORM set_config('request.jwt.claim.sub',b::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
  SET LOCAL ROLE authenticated;
  IF public.get_my_supplier_membership()->>'state' IS DISTINCT FROM 'unavailable' OR EXISTS(SELECT 1 FROM public.supplier_membership_periods) THEN RAISE EXCEPTION 'QA deleted supplier retained access'; END IF;
  RESET ROLE;
  RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='synthetic membership QA passed and rolled back';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN
  RAISE NOTICE 'synthetic membership QA passed; all fixture and launch writes rolled back';
 END;
END $qa$;
