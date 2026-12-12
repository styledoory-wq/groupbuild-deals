export function parsePaymentAmount(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !/^[0-9]+(?:\.[0-9]+)?$/.test(value)) return null;
  const n = Number(value);
  const cents = Math.round(n * 100);
  if (!Number.isFinite(n) || n <= 0 || cents <= 0 || !Number.isSafeInteger(cents) || Math.abs(n * 100 - cents) > 1e-7) return null;
  return cents / 100;
}
export function verifiedAmountMatches(expected: unknown, actual: unknown): boolean {
  const e = parsePaymentAmount(expected), a = parsePaymentAmount(actual);
  return e !== null && a !== null && Math.round(e * 100) === Math.round(a * 100);
}
