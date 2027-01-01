/** Filters visible voucher records without changing accounting totals. */
export function matchesRedemptionPeriod(date: string | null | undefined, period: string, now = new Date()): boolean {
  if (period === "all") return true;
  if (!date) return false;
  const time = new Date(date).getTime();
  const cutoff = period === "month" ? new Date(now.getFullYear(), now.getMonth(), 1).getTime() : now.getTime() - Number(period) * 86400000;
  return Number.isFinite(time) && Number.isFinite(cutoff) && time >= cutoff;
}
