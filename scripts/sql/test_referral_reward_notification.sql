-- Disposable database only. No production credentials.
BEGIN;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
CREATE TYPE public.app_role AS ENUM ('admin','resident');
CREATE FUNCTION public.has_role(uuid, public.app_role) RETURNS boolean LANGUAGE sql AS
$$ SELECT $1 = '00000000-0000-0000-0000-000000000001'::uuid AND $2 = 'admin' $$;
CREATE TABLE public.supplier_referrals(id uuid PRIMARY KEY, status text, reward_notified_at timestamptz, referrer_user_id uuid, reward_amount numeric);
CREATE TABLE public.notifications(user_id uuid NOT NULL, title text, body text, type text, link text, metadata jsonb);
CREATE FUNCTION public.notify_user(uuid,text,text,text,text,jsonb) RETURNS void LANGUAGE plpgsql AS
$$ BEGIN
IF current_setting('test.fail',true) = 'yes' THEN RAISE EXCEPTION 'synthetic failure'; END IF;
INSERT INTO public.notifications VALUES ($1,$2,$3,$4,$5,$6);
END $$;
\ir secure_referral_reward_notification.sql
INSERT INTO public.supplier_referrals VALUES
('10000000-0000-0000-0000-000000000001','reward_granted',NULL,'20000000-0000-0000-0000-000000000001',37.50),
('10000000-0000-0000-0000-000000000002','reward_granted',NULL,'20000000-0000-0000-0000-000000000001',55),
('10000000-0000-0000-0000-000000000003','pending',NULL,'20000000-0000-0000-0000-000000000001',55);
DO $test$
DECLARE rid uuid := '10000000-0000-0000-0000-000000000001'; rid2 uuid := '10000000-0000-0000-0000-000000000002';
BEGIN
  PERFORM set_config('test.uid','',true);
  BEGIN PERFORM public.claim_referral_reward_notification(rid); RAISE EXCEPTION 'anonymous allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  PERFORM set_config('test.uid','00000000-0000-0000-0000-000000000002',true);
  BEGIN PERFORM public.claim_referral_reward_notification(rid); RAISE EXCEPTION 'resident allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF EXISTS (SELECT 1 FROM public.supplier_referrals WHERE reward_notified_at IS NOT NULL) OR EXISTS (SELECT 1 FROM public.notifications) THEN RAISE EXCEPTION 'unauthorized side effect'; END IF;
  PERFORM set_config('test.uid','00000000-0000-0000-0000-000000000001',true);
  IF NOT public.claim_referral_reward_notification(rid) THEN RAISE EXCEPTION 'admin claim failed'; END IF;
  IF public.claim_referral_reward_notification(rid) THEN RAISE EXCEPTION 'duplicate claim'; END IF;
  IF (SELECT count(*) FROM public.notifications) <> 1 OR NOT EXISTS (SELECT 1 FROM public.notifications WHERE user_id='20000000-0000-0000-0000-000000000001' AND metadata->>'referral_id'=rid::text AND (metadata->>'amount')::numeric=37.50) THEN RAISE EXCEPTION 'wrong notification'; END IF;
  IF public.claim_referral_reward_notification('10000000-0000-0000-0000-000000000003') THEN RAISE EXCEPTION 'ungranted reward claimed'; END IF;
  PERFORM set_config('test.fail','yes',true);
  BEGIN
    PERFORM public.claim_referral_reward_notification(rid2);
    RAISE EXCEPTION 'expected notification failure';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'synthetic failure' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT 1 FROM public.supplier_referrals WHERE id=rid2 AND reward_notified_at IS NOT NULL) THEN RAISE EXCEPTION 'claim did not roll back'; END IF;
  PERFORM set_config('test.fail','no',true);
  IF NOT public.claim_referral_reward_notification(rid2) THEN RAISE EXCEPTION 'retry failed'; END IF;
  IF (SELECT count(*) FROM public.notifications) <> 2 THEN RAISE EXCEPTION 'wrong count after retry'; END IF;
END $test$;
ROLLBACK;
