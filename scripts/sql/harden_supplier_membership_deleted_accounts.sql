-- Existing staging install only. Does not activate membership or modify accounts.
BEGIN;
ALTER POLICY membership_period_own_read ON public.supplier_membership_periods TO authenticated
USING (
  owner_user_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.suppliers s WHERE s.id = supplier_membership_periods.supplier_id AND s.user_id = (SELECT auth.uid()) AND NOT COALESCE(s.is_deleted,false)
  )
);

CREATE OR REPLACE FUNCTION public.get_my_supplier_membership()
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
CREATE OR REPLACE FUNCTION public.launch_supplier_membership_trials()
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
