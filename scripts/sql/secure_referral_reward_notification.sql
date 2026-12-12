-- Reviewed production rollout script. Apply only after isolated regression tests.
CREATE OR REPLACE FUNCTION public.claim_referral_reward_notification(_referral_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_recipient uuid;
  v_amount numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'not_authorized' USING ERRCODE = '42501';
  END IF;

  UPDATE public.supplier_referrals
  SET reward_notified_at = now()
  WHERE id = _referral_id
    AND status = 'reward_granted'
    AND reward_notified_at IS NULL
    AND referrer_user_id IS NOT NULL
    AND reward_amount IS NOT NULL
    AND reward_amount > 0
  RETURNING referrer_user_id, reward_amount INTO v_recipient, v_amount;

  IF NOT FOUND THEN RETURN false; END IF;

  PERFORM public.notify_user(
    v_recipient,
    'קיבלת קרדיט!',
    'הספק שהזמנת אושר ל־GroupBuild.' || chr(10) ||
      'קיבלת ' || v_amount::text || ' ₪ קרדיט להצטרפות לעסקאות קבוצתיות.',
    'system',
    '/resident/credits',
    jsonb_build_object('kind', 'referral_reward', 'referral_id', _referral_id, 'amount', v_amount)
  );
  RETURN true;
END;
$function$;
