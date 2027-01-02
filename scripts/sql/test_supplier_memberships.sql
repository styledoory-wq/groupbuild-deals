\set ON_ERROR_STOP on
-- Isolated PostgreSQL service only. Synthetic fixture, no production connection.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
 SELECT NULLIF(current_setting('request.jwt.claim.sub', true),'')::uuid
$$;
GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE TABLE public.suppliers(id uuid PRIMARY KEY,user_id uuid,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),is_active boolean NOT NULL,approval_status text NOT NULL,is_deleted boolean NOT NULL DEFAULT false);
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.suppliers TO authenticated,service_role;
CREATE POLICY supplier_read ON public.suppliers FOR SELECT TO authenticated USING (true); -- deliberately permissive to test independent membership isolation
INSERT INTO public.suppliers(id,user_id,is_active,approval_status) VALUES
 ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001',true,'approved'),
 ('10000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002',true,'active'),
 ('10000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000003',false,'pending'),
 ('10000000-0000-0000-0000-000000000004',NULL,true,'approved');
INSERT INTO public.suppliers(id,user_id,is_active,approval_status,is_deleted) VALUES ('10000000-0000-0000-0000-000000000006','20000000-0000-0000-0000-000000000007',true,'approved',true);
\ir prepare_supplier_memberships.sql
DO $$ BEGIN
 IF has_function_privilege('anon','public.get_my_supplier_membership()','EXECUTE') OR
    has_function_privilege('authenticated','public.launch_supplier_membership_trials()','EXECUTE') OR
    has_table_privilege('authenticated','public.supplier_membership_periods','INSERT,UPDATE,DELETE') OR
    has_table_privilege('anon','public.supplier_membership_periods','SELECT') OR
    has_table_privilege('authenticated','public.supplier_membership_rollout','UPDATE') THEN RAISE EXCEPTION 'unsafe grants'; END IF;
 IF EXISTS(SELECT 1 FROM public.supplier_membership_periods) THEN RAISE EXCEPTION 'trial activated on deployment'; END IF;
END $$;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000001',false);
DO $$ BEGIN
 IF public.get_my_supplier_membership()->>'state' <> 'prelaunch' THEN RAISE EXCEPTION 'prelaunch status'; END IF;
 BEGIN
   INSERT INTO public.supplier_membership_periods VALUES ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','web','premium',now(),now()+interval '1 day',NULL);
   RAISE EXCEPTION 'client forged premium';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET ROLE service_role;
DO $$ BEGIN
 IF public.launch_supplier_membership_trials() <> 2 THEN RAISE EXCEPTION 'wrong launch cohort'; END IF;
 BEGIN
   PERFORM public.launch_supplier_membership_trials();
   RAISE EXCEPTION 'duplicate launch succeeded';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM <> 'already_launched' THEN RAISE; END IF; END;
END $$;
RESET ROLE;
SET ROLE authenticated;
DO $$ BEGIN
 IF public.get_my_supplier_membership()->>'state' <> 'trial' THEN RAISE EXCEPTION 'eligible trial missing'; END IF;
 IF (SELECT count(*) FROM public.supplier_membership_periods) <> 1 THEN RAISE EXCEPTION 'other supplier data leaked'; END IF;
 IF (SELECT valid_until-valid_from FROM public.supplier_membership_periods) <> interval '720 hours' THEN RAISE EXCEPTION 'wrong trial duration'; END IF;
END $$;
RESET ROLE;
-- New supplier after launch: not eligible. Expiring trial must fall back to free.
INSERT INTO public.suppliers(id,user_id,is_active,approval_status) VALUES ('10000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000005',true,'approved');
UPDATE public.supplier_membership_periods SET valid_from=now()-interval '721 hours',valid_until=now()-interval '1 hour' WHERE supplier_id='10000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
DO $$ BEGIN IF public.get_my_supplier_membership()->>'state' <> 'free' THEN RAISE EXCEPTION 'expired trial still active'; END IF; END $$;
SELECT set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000005',false);
DO $$ BEGIN IF public.get_my_supplier_membership()->>'state' <> 'free' THEN RAISE EXCEPTION 'new supplier trial'; END IF; END $$;
SELECT set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000003',false);
DO $$ BEGIN IF public.get_my_supplier_membership()->>'state' <> 'unavailable' THEN RAISE EXCEPTION 'pending supplier eligible'; END IF; END $$;
SELECT set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000006',false);
DO $$ BEGIN IF public.get_my_supplier_membership()->>'state' <> 'unavailable' THEN RAISE EXCEPTION 'resident eligible'; END IF; END $$;
RESET ROLE;
-- Verified-provider period simulation (no real provider).
INSERT INTO public.supplier_membership_periods VALUES ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','web','business',now()-interval '1 hour',now()+interval '1 day',NULL);
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000001',false);
DO $$ BEGIN IF public.get_my_supplier_membership()->>'plan' <> 'business' OR public.get_my_supplier_membership()->>'state' <> 'active' THEN RAISE EXCEPTION 'verified provider status'; END IF; END $$;
RESET ROLE;
UPDATE public.supplier_membership_periods SET revoked_at=now() WHERE source='web';
SET ROLE authenticated;
DO $$ BEGIN IF public.get_my_supplier_membership()->>'state' <> 'free' THEN RAISE EXCEPTION 'revoked period active'; END IF; END $$;
RESET ROLE;

-- A soft-deleted approved supplier cannot read a previously assigned membership.
UPDATE public.suppliers SET is_deleted=true WHERE id='10000000-0000-0000-0000-000000000002';
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000002',false);
DO $$ BEGIN IF public.get_my_supplier_membership()->>'state' IS DISTINCT FROM 'unavailable' OR EXISTS(SELECT 1 FROM public.supplier_membership_periods) THEN RAISE EXCEPTION 'deleted supplier retained access'; END IF; END $$;
SELECT set_config('request.jwt.claim.sub','20000000-0000-0000-0000-000000000007',false);
DO $$ BEGIN IF public.get_my_supplier_membership()->>'state' IS DISTINCT FROM 'unavailable' THEN RAISE EXCEPTION 'deleted supplier eligible'; END IF; END $$;
RESET ROLE;
