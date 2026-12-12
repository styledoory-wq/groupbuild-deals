-- A single DO statement makes the swap atomic even without a runner transaction.
-- Keep the existing index until its stricter replacement has been built.
DO $migration$
BEGIN
  PERFORM set_config('lock_timeout', '5s', true);

  CREATE UNIQUE INDEX uniq_active_deposit_per_user_deal_v2
    ON public.deposits (user_id, deal_id)
    WHERE status IN (
      'pending'::public.deposit_status,
      'paid'::public.deposit_status,
      'awaiting_confirmation'::public.deposit_status
    ) AND COALESCE(is_deleted, false) = false;

  DROP INDEX public.uniq_active_deposit_per_user_deal;

  ALTER INDEX public.uniq_active_deposit_per_user_deal_v2
    RENAME TO uniq_active_deposit_per_user_deal;
END
$migration$;
