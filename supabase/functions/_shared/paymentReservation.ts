// Amounts must be finite, nonnegative and represent exact agorot.
function agorot(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !/^[0-9]+(?:\.[0-9]+)?$/.test(value)) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  const cents = Math.round(n * 100);
  if (!Number.isSafeInteger(cents) || Math.abs(n * 100 - cents) > 1e-7) return null;
  return cents;
}
export function reservationMatches(expected: number, actual: unknown, fee: number): boolean {
  const e = agorot(expected), a = agorot(actual), f = agorot(fee);
  return e !== null && a !== null && f !== null && f > 0 && e > 0 && e <= f && a === e;
}
