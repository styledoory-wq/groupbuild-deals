-- REVIEW ONLY. Apply on an isolated test database first, never automatically.
-- No grant of a paid feature, charge, or launch happens when this file is applied.
BEGIN;

CREATE TABLE public.supplier_membership_catalog (
  plan_id text PRIMARY KEY CHECK (plan_id IN ('free','business','premium')),
  monthly_agorot integer NOT NULL CHECK (monthly_agorot >= 0),
  commission_bps integer NOT NULL CHECK (commission_bps BETWEEN 0 AND 10000),
  active_offer_limit integer CHECK (active_offer_limit > 0),
  plan_rank integer NOT NULL UNIQUE CHECK (plan_rank BETWEEN 0 AND 2)
);
INSERT INTO public.supplier_membership_catalog VALUES
  ('free',0,500,1,0),('business',9900,300,5,1),('premium',24900,100,NULL,2);

CREATE TABLE public.supplier_membership_rollout (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  launched_at timestamptz
);
INSERT INTO public.supplier_membership_rollout(singleton) VALUES (true);

-- Only trusted server/operator writes. Intentionally no gateway tokens or external references.
CREATE TABLE public.supplier_membership_periods (
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  owner_user_id uuid NOT NULL,
  source text NOT NULL CHECK (source IN ('launch_trial','web','apple')),
  plan_id text NOT NULL REFERENCES public.supplier_membership_catalog(plan_id) CHECK(plan_id IN ('business','premium')),
  valid_from timestamptz NOT NULL,
  valid_until timestamptz NOT NULL CHECK (valid_until > valid_from),
  revoked_at timestamptz,
  PRIMARY KEY(supplier_id,source),
  CHECK (source <> 'launch_trial' OR (plan_id = 'premium' AND valid_until = valid_from + interval '720 hours'))
);
CREATE INDEX supplier_membership_owner_idx ON public.supplier_membership_periods(owner_user_id,supplier_id);

ALTER TABLE public.supplier_membership_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_membership_rollout ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_membership_periods ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.supplier_membership_catalog, public.supplier_membership_rollout, public.supplier_membership_periods FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.supplier_membership_catalog, public.supplier_membership_rollout, public.supplier_membership_periods TO authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.supplier_membership_catalog, public.supplier_membership_rollout, public.supplier_membership_periods TO service_role;

CREATE POLICY membership_catalog_read ON public.supplier_membership_catalog FOR SELECT TO authenticated USING (true);
CREATE POLICY membership_rollout_read ON public.supplier_membership_rollout FOR SELECT TO authenticated USING (true);
CREATE POLICY membership_period_own_read ON public.supplier_membership_periods FOR SELECT TO authenticated
USING (
  owner_user_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.suppliers s WHERE s.id = supplier_membership_periods.supplier_id AND s.user_id = (SELECT auth.uid()) AND NOT COALESCE(s.is_deleted,false)
  )
);

-- No supplier ID parameter: identity comes from auth.uid(), not user metadata.
-- This is a status API, NOT an authorization gate for current features or billing.
CREATE FUNCTION public.get_my_supplier_membership()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  WITH my_supplier AS (
    SELECT s.id, s.is_active AND s.approval_status IN ('approved','active') AS approved
    FROM public.suppliers s WHERE s.user_id = (SELECT auth.uid()) AND NOT COALESCE(s.is_deleted,false)
    ORDER BY s.updated_at DESC, s.id LIMIT 1
  ), active_period AS (
    SELECT p.plan_id,p.source,p.valid_until
    FROM public.supplier_membership_periods p
    JOIN my_supplier s ON s.id=p.supplier_id AND s.approved
    JOIN public.supplier_membership_catalog c ON c.plan_id=p.plan_id
    WHERE p.owner_user_id=(SELECT auth.uid()) AND p.revoked_at IS NULL
      AND p.valid_from <= now() AND p.valid_until > now()
    ORDER BY c.plan_rank DESC, p.valid_until DESC, p.source LIMIT 1
  )
  SELECT CASE
    WHEN NOT EXISTS (SELECT 1 FROM my_supplier WHERE approved) THEN jsonb_build_object('state','unavailable','plan',NULL)
    WHEN NOT EXISTS (SELECT 1 FROM public.supplier_membership_rollout WHERE singleton AND launched_at <= now()) THEN jsonb_build_object('state','prelaunch','plan',NULL)
    ELSE COALESCE(
      (SELECT jsonb_build_object('state',CASE WHEN source='launch_trial' THEN 'trial' ELSE 'active' END,
      'plan',plan_id,'source',source,'ends_at',valid_until) FROM active_period),
      jsonb_build_object('state','free','plan','free'))
    END
$$;
REVOKE ALL ON FUNCTION public.get_my_supplier_membership() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_supplier_membership() TO authenticated;

-- Explicit launch action. Only one launch ever; snapshot the approved, linked cohort
-- at that moment, using server time. No payment provider calls and no auto-renew.
CREATE FUNCTION public.launch_supplier_membership_trials()
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE started timestamptz := statement_timestamp(); existing timestamptz; granted integer;
BEGIN
  SELECT launched_at INTO existing FROM public.supplier_membership_rollout WHERE singleton FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'missing_rollout_config'; END IF;
  IF existing IS NOT NULL THEN RAISE EXCEPTION 'already_launched'; END IF;
  INSERT INTO public.supplier_membership_periods(supplier_id,owner_user_id,source,plan_id,valid_from,valid_until)
  SELECT DISTINCT ON (s.user_id) s.id,s.user_id,'launch_trial','premium',started,started+interval '720 hours'
  FROM public.suppliers s
  WHERE s.user_id IS NOT NULL AND s.is_active AND NOT COALESCE(s.is_deleted,false) AND s.approval_status IN ('approved','active')
    AND s.created_at <= started
  ORDER BY s.user_id,s.updated_at DESC,s.id;
  GET DIAGNOSTICS granted = ROW_COUNT;
  UPDATE public.supplier_membership_rollout SET launched_at=started WHERE singleton;
  RETURN granted;
END
$$;
REVOKE ALL ON FUNCTION public.launch_supplier_membership_trials() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.launch_supplier_membership_trials() TO service_role;

COMMIT;
