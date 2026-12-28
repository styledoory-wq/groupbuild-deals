-- STAGING ONLY: synthetic accounts and all updates rolled back.
DO $qa$
DECLARE a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
  pub text:='qa-'||gen_random_uuid()::text; pid uuid; joinid uuid;
  tok text:=gen_random_uuid()::text; email_b text:='qa-'||gen_random_uuid()::text||'@example.invalid';
BEGIN
  BEGIN
    INSERT INTO public.projects(id,name,city) VALUES(pub,'QA Public','QA');
    INSERT INTO auth.users(id,email,raw_user_meta_data,raw_app_meta_data,created_at,updated_at) VALUES
      (a,'qa-'||a||'@example.invalid',jsonb_build_object('user_type','resident','project_id',pub),'{}',now(),now()),
      (b,email_b,jsonb_build_object('user_type','resident','project_id','nonexistent'),'{}',now(),now()),
      (c,'qa-'||c||'@example.invalid','{}','{}',now(),now());
    IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=a AND project_id=pub) THEN RAISE EXCEPTION 'QA public project selection lost'; END IF;
    IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=b AND project_id IS NULL) THEN RAISE EXCEPTION 'QA invalid project accepted'; END IF;
    PERFORM set_config('request.jwt.claim.sub',c::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
    SET LOCAL ROLE authenticated;
    PERFORM public.complete_onboarding('resident','QA OAuth','QA','');
    BEGIN
      PERFORM public.complete_onboarding('supplier','QA OAuth','','QA Business');
      RAISE EXCEPTION 'QA dual role accepted';
    EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'account_type_conflict' THEN RAISE; END IF;
    END;
    RESET ROLE;
    PERFORM set_config('request.jwt.claim.sub',a::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
    SET LOCAL ROLE authenticated;
    pid:=public.ensure_user_project();
    IF pid IS NULL OR public.ensure_user_project() IS DISTINCT FROM pid THEN RAISE EXCEPTION 'QA duplicate project or missing'; END IF;
    RESET ROLE;
    INSERT INTO public.user_project_invitations(project_id,token,role,invited_by) VALUES(pid,tok,'viewer',a);
    PERFORM set_config('request.jwt.claim.sub',b::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
    GRANT INSERT,SELECT ON public.user_project_members TO authenticated;
    SET LOCAL ROLE authenticated;
    BEGIN
      INSERT INTO public.user_project_members(project_id,user_id,role) VALUES(pid,b,'owner');
      RAISE EXCEPTION 'QA unauthorized self join';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    joinid:=public.accept_user_project_invitation(tok);
    IF joinid IS DISTINCT FROM pid OR public.user_project_role_of(pid,b) IS DISTINCT FROM 'viewer'::public.user_project_role THEN RAISE EXCEPTION 'QA valid viewer join failed'; END IF;
    IF public.accept_user_project_invitation(tok) IS DISTINCT FROM pid THEN RAISE EXCEPTION 'QA repeated invite failed'; END IF;
    RESET ROLE;
    IF (SELECT count(*) FROM public.user_project_members WHERE project_id=pid AND user_id=b)<>1 THEN RAISE EXCEPTION 'QA duplicate membership'; END IF;
    IF (SELECT count(*) FROM public.user_project_members WHERE project_id=pid AND user_id=c)<>0 THEN RAISE EXCEPTION 'QA unrelated membership'; END IF;
    IF has_function_privilege('anon','public.accept_user_project_invitation(text)','EXECUTE') THEN RAISE EXCEPTION 'QA anonymous invitation execute'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback synthetic QA';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
  END;
END $qa$;
