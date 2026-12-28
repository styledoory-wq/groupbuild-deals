/** Public advertising only — never use this maximum to charge or quote a current price. */
type PricingFields = {
  offer_type?: string | null;
  listing_type?: string | null;
  discount_percentage?: unknown;
  original_price?: unknown;
  discounted_price?: unknown;
  tiers?: unknown;
};
export type AdvertisedDiscount = { percent: number; conditional: boolean };

function numeric(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function percent(value: unknown): number | null {
  const n = numeric(value);
  return n !== null && n > 0 && n <= 100 ? n : null;
}
function compared(before: unknown, after: unknown): number | null {
  const a = numeric(before), b = numeric(after);
  if (a === null || b === null || a <= 0 || b < 0 || b >= a) return null;
  // Never round savings upward in advertising.
  return percent(Math.floor(((a - b) / a) * 1000 + 1e-9) / 10);
}
export function getAdvertisedDiscount(deal: PricingFields): AdvertisedDiscount | null {
  const tiers = Array.isArray(deal.tiers) && deal.listing_type !== "regular" ? deal.tiers : [];
  const priceComparison = deal.offer_type === "price_comparison";
  if (tiers.length) {
    const rates = tiers.flatMap(t => {
      if (!t || typeof t !== "object") return [];
      const min = numeric(t.minParticipants);
      const max = t.maxParticipants == null ? null : numeric(t.maxParticipants);
      if (min === null || !Number.isInteger(min) || min < 1 ||
        (t.maxParticipants != null && (max === null || !Number.isInteger(max) || max < min))) return [];
      const rate = priceComparison
        ? compared(t.original_price ?? deal.original_price, t.discounted_price)
        : percent(t.discount_percentage);
      return rate === null ? [] : [rate];
    });
    return rates.length ? { percent: Math.max(...rates), conditional: true } : null;
  }
  const rate = priceComparison
    ? compared(deal.original_price, deal.discounted_price)
    : percent(deal.discount_percentage);
  return rate === null ? null : { percent: rate, conditional: false };
}
export function advertisedDiscountLabel(
  deal: PricingFields, translate: (text: string) => string = text => text,
): string | null {
  const best = getAdvertisedDiscount(deal);
  return best ? translate(best.conditional ? "עד {percent}% הנחה" : "{percent}% הנחה")
    .replace("{percent}", String(best.percent)) : null;
}
