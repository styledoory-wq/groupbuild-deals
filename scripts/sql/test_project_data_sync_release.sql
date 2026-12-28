-- STAGING ONLY: synthetic accounts and all changes roll back.
DO $qa$
DECLARE a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
  pid uuid; rev timestamptz; n int;
BEGIN
  BEGIN
    INSERT INTO auth.users(id,email,raw_user_meta_data,raw_app_meta_data,created_at,updated_at)
    SELECT uid,'qa-'||uid||'@example.invalid','{"user_type":"resident"}','{}',now(),now() FROM unnest(ARRAY[a,b,c]) uid;
    PERFORM set_config('request.jwt.claim.sub',a::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
    SET LOCAL ROLE authenticated;
    pid:=public.ensure_user_project();
    SELECT updated_at INTO rev FROM public.user_project_data WHERE project_id=pid;
    IF rev IS NULL THEN RAISE EXCEPTION 'QA no owner snapshot'; END IF;
    UPDATE public.user_project_data SET budget_total=500, info='{"name":"QA"}', tasks='{"a":true}',
      progress='{"tasksDone":1,"tasksTotal":5}'
      WHERE project_id=pid AND updated_at=rev;
    GET DIAGNOSTICS n=ROW_COUNT;
    IF n<>1 THEN RAISE EXCEPTION 'QA owner update failed'; END IF;
    UPDATE public.user_project_data SET budget_total=99 WHERE project_id=pid AND updated_at=rev-interval '1 second';
    GET DIAGNOSTICS n=ROW_COUNT;
    IF n<>0 THEN RAISE EXCEPTION 'QA stale revision updated'; END IF;
    RESET ROLE;
    INSERT INTO public.user_project_members(project_id,user_id,role) VALUES(pid,b,'viewer');
    PERFORM set_config('request.jwt.claim.sub',b::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
    SET LOCAL ROLE authenticated;
    IF NOT EXISTS(SELECT 1 FROM public.user_project_data WHERE project_id=pid AND budget_total=500) THEN RAISE EXCEPTION 'QA viewer cannot read'; END IF;
    UPDATE public.user_project_data SET budget_total=999 WHERE project_id=pid;
    GET DIAGNOSTICS n=ROW_COUNT;
    IF n<>0 THEN RAISE EXCEPTION 'QA viewer wrote'; END IF;
    RESET ROLE;
    PERFORM set_config('request.jwt.claim.sub',c::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated')::text,true);
    SET LOCAL ROLE authenticated;
    IF EXISTS(SELECT 1 FROM public.user_project_data WHERE project_id=pid) THEN RAISE EXCEPTION 'QA unrelated account read'; END IF;
    UPDATE public.user_project_data SET budget_total=999 WHERE project_id=pid;
    GET DIAGNOSTICS n=ROW_COUNT;
    IF n<>0 THEN RAISE EXCEPTION 'QA unrelated account wrote'; END IF;
    RESET ROLE;
    UPDATE public.user_project_members SET role='partner' WHERE project_id=pid AND user_id=b;
    PERFORM set_config('request.jwt.claim.sub',b::text,true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
    SET LOCAL ROLE authenticated;
    UPDATE public.user_project_data SET budget_total=600 WHERE project_id=pid;
    GET DIAGNOSTICS n=ROW_COUNT;
    IF n<>1 OR NOT EXISTS(SELECT 1 FROM public.user_project_data WHERE project_id=pid AND tasks='{"a":true}' AND progress->>'tasksDone'='1') THEN RAISE EXCEPTION 'QA partner patch failed or lost tasks'; END IF;
    RESET ROLE;
    RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback synthetic QA';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
  END;
END $qa$;
