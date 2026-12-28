-- STAGING ONLY: existing production function definitions with client referral grants removed.
-- No reward path may be tested until all referral dependencies and settings are restored.
CREATE OR REPLACE FUNCTION public.advance_referral_for_supplier(
  _supplier_id uuid,
  _to_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref public.supplier_referrals%ROWTYPE;
  v_from text;
  v_allowed boolean := false;
BEGIN
  IF _to_status IS NULL OR _to_status NOT IN (
    'registered','onboarding_completed','pending_approval','approved','rejected','cancelled'
  ) THEN
    RAISE EXCEPTION 'invalid_status';
  END IF;

  SELECT * INTO v_ref
  FROM public.supplier_referrals
  WHERE invitee_supplier_id = _supplier_id
  LIMIT 1;

  IF v_ref.id IS NULL THEN
    -- Try link by supplier.user_id if referral was attached before supplier row existed
    UPDATE public.supplier_referrals r
    SET invitee_supplier_id = _supplier_id,
        updated_at = now()
    FROM public.suppliers s
    WHERE s.id = _supplier_id
      AND r.invitee_user_id = s.user_id
      AND r.invitee_supplier_id IS NULL;

    SELECT * INTO v_ref
    FROM public.supplier_referrals
    WHERE invitee_supplier_id = _supplier_id
    LIMIT 1;
  END IF;

  IF v_ref.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'referral_not_found');
  END IF;

  IF v_ref.status IN ('reward_granted', 'cancelled') THEN
    RETURN jsonb_build_object('ok', true, 'status', v_ref.status, 'skipped', true);
  END IF;

  v_from := v_ref.status;

  -- Monotonic-ish progression; allow reject/cancel anytime before reward
  IF _to_status IN ('rejected', 'cancelled') THEN
    v_allowed := true;
  ELSIF _to_status = 'onboarding_completed' AND v_from IN ('invited','registered') THEN
    v_allowed := true;
  ELSIF _to_status = 'pending_approval' AND v_from IN ('invited','registered','onboarding_completed') THEN
    v_allowed := true;
  ELSIF _to_status = 'approved' AND v_from IN ('invited','registered','onboarding_completed','pending_approval') THEN
    v_allowed := true;
  ELSIF _to_status = v_from THEN
    RETURN jsonb_build_object('ok', true, 'status', v_from, 'skipped', true);
  END IF;

  IF NOT v_allowed THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_transition', 'from', v_from, 'to', _to_status);
  END IF;

  UPDATE public.supplier_referrals
  SET status = _to_status, updated_at = now()
  WHERE id = v_ref.id;

  PERFORM public._write_referral_audit(
    v_ref.id, auth.uid(), 'status_advanced', v_from, _to_status, '{}'::jsonb
  );

  RETURN jsonb_build_object('ok', true, 'referral_id', v_ref.id, 'status', _to_status);
END;
$$;

REVOKE ALL ON FUNCTION public.advance_referral_for_supplier(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.advance_referral_for_supplier(uuid, text) TO service_role;

-- Idempotent reward grant
CREATE OR REPLACE FUNCTION public.grant_referral_reward(_referral_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref public.supplier_referrals%ROWTYPE;
  v_amount numeric;
  v_tx_id uuid;
  v_supplier public.suppliers%ROWTYPE;
  v_idem text;
BEGIN
  SELECT * INTO v_ref FROM public.supplier_referrals WHERE id = _referral_id FOR UPDATE;
  IF v_ref.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  IF v_ref.status = 'reward_granted' THEN
    RETURN jsonb_build_object('ok', true, 'already_granted', true, 'transaction_id', v_ref.reward_transaction_id);
  END IF;

  IF v_ref.status = 'cancelled' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'cancelled');
  END IF;

  IF v_ref.fraud_flag THEN
    RETURN jsonb_build_object('ok', false, 'error', 'fraud_flag');
  END IF;

  IF v_ref.duplicate_suspicion THEN
    RETURN jsonb_build_object('ok', false, 'error', 'duplicate_suspicion');
  END IF;

  IF NOT public._referral_program_active() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'program_disabled');
  END IF;

  IF v_ref.invitee_supplier_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'no_supplier');
  END IF;

  SELECT * INTO v_supplier FROM public.suppliers WHERE id = v_ref.invitee_supplier_id;
  IF v_supplier.id IS NULL OR coalesce(v_supplier.is_deleted, false) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'supplier_missing');
  END IF;

  IF v_supplier.approval_status NOT IN ('approved', 'active') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_approved');
  END IF;

  -- Self-referral re-check
  IF v_ref.referrer_user_id = v_ref.invitee_user_id
     OR v_ref.referrer_user_id = v_supplier.user_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'self_referral');
  END IF;

  -- One reward per invitee supplier forever
  IF EXISTS (
    SELECT 1 FROM public.supplier_referrals
    WHERE invitee_supplier_id = v_ref.invitee_supplier_id
      AND status = 'reward_granted'
      AND id <> v_ref.id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'already_rewarded_elsewhere');
  END IF;

  v_amount := public._referral_reward_amount();
  IF v_amount IS NULL OR v_amount <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_reward_amount');
  END IF;

  v_idem := 'referral_reward:' || v_ref.id::text;

  IF EXISTS (
    SELECT 1 FROM public.resident_credit_transactions WHERE idempotency_key = v_idem
  ) THEN
    SELECT id INTO v_tx_id FROM public.resident_credit_transactions WHERE idempotency_key = v_idem;
    UPDATE public.supplier_referrals
    SET status = 'reward_granted',
        reward_amount = v_amount,
        reward_granted_at = coalesce(reward_granted_at, now()),
        reward_transaction_id = v_tx_id,
        updated_at = now()
    WHERE id = v_ref.id;
    RETURN jsonb_build_object('ok', true, 'already_granted', true, 'transaction_id', v_tx_id);
  END IF;

  PERFORM public._ensure_credit_wallet(v_ref.referrer_user_id);

  INSERT INTO public.resident_credit_transactions (
    user_id, amount, type, source, referral_id, status, description, idempotency_key, created_by
  ) VALUES (
    v_ref.referrer_user_id,
    v_amount,
    'referral_reward',
    'supplier_referral',
    v_ref.id,
    'posted',
    'קרדיט על הפניית ספק שאושר',
    v_idem,
    auth.uid()
  )
  RETURNING id INTO v_tx_id;

  UPDATE public.resident_credit_wallets
  SET available_balance = available_balance + v_amount,
      total_earned = total_earned + v_amount,
      updated_at = now()
  WHERE user_id = v_ref.referrer_user_id;

  UPDATE public.supplier_referrals
  SET status = 'reward_granted',
      reward_amount = v_amount,
      reward_granted_at = now(),
      reward_transaction_id = v_tx_id,
      updated_at = now()
  WHERE id = v_ref.id;

  PERFORM public._write_referral_audit(
    v_ref.id, auth.uid(), 'reward_granted', v_ref.status, 'reward_granted',
    jsonb_build_object('amount', v_amount, 'transaction_id', v_tx_id)
  );

  RETURN jsonb_build_object(
    'ok', true,
    'transaction_id', v_tx_id,
    'amount', v_amount,
    'referrer_user_id', v_ref.referrer_user_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.grant_referral_reward(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_referral_reward(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.admin_approve_supplier(_supplier_id uuid, _approve boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_exists boolean;
  v_ref_id uuid;
  v_grant jsonb;
  v_advance jsonb;
BEGIN
  IF v_caller IS NULL OR NOT public.has_role(v_caller, 'admin'::app_role) THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;

  SELECT true INTO v_exists FROM public.suppliers WHERE id = _supplier_id;
  IF v_exists IS NOT TRUE THEN
    RAISE EXCEPTION 'supplier_not_found';
  END IF;

  UPDATE public.suppliers
     SET approval_status = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
         is_active = CASE WHEN _approve THEN true ELSE false END,
         updated_at = now()
   WHERE id = _supplier_id;

  v_advance := public.advance_referral_for_supplier(
    _supplier_id, CASE WHEN _approve THEN 'approved' ELSE 'rejected' END
  );

  IF _approve THEN
    SELECT id INTO v_ref_id
      FROM public.supplier_referrals
     WHERE invitee_supplier_id = _supplier_id
     LIMIT 1;

    IF v_ref_id IS NOT NULL THEN
      v_grant := public.grant_referral_reward(v_ref_id);
    ELSE
      v_grant := jsonb_build_object('ok', false, 'error', 'no_referral');
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'approved', _approve,
    'approval_status', CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
    'advance', v_advance,
    'grant', v_grant,
    'referral_id', v_ref_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_approve_supplier(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_approve_supplier(uuid, boolean) TO authenticated, service_role;

