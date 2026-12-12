import { describe, expect, it } from "vitest";
import { describeCurrentOffer, getAchievedTier, getActiveTier, getNextTier, type OfferPricing, type OfferTier } from "./offerPricing";

const tiers: OfferTier[] = [
  { minParticipants: 10, maxParticipants: null, original_price: 1000, discounted_price: 700 },
  { minParticipants: 5, maxParticipants: 9, original_price: 1000, discounted_price: 850 },
];
const pricing: Partial<OfferPricing> = { offer_type: "price_comparison", base_price: 1000, original_price: 1000, tiers };

describe("achieved group pricing", () => {
  it.each([0, 1, 4])("does not advertise a tier before the first threshold (%i)", (count) => {
    expect(getAchievedTier(tiers, count)).toBeNull();
    expect(describeCurrentOffer(pricing, count)).toMatchObject({ effectivePrice: 1000, discountPercent: null });
    expect(getNextTier(tiers, count)?.minParticipants).toBe(5);
  });
  it.each([[5,850,15],[9,850,15],[10,700,30],[100,700,30]])("selects the achieved tier at count %i", (count, price, pct) => {
    expect(describeCurrentOffer(pricing, count)).toMatchObject({ effectivePrice: price, discountPercent: pct });
  });
  it("keeps the next target distinct from the achieved tier", () => {
    expect(getNextTier(tiers, 5)?.minParticipants).toBe(10);
    expect(getNextTier(tiers, 10)).toBeNull();
  });
  it("preserves the existing conditional join target before the first threshold", () => {
    expect(getActiveTier(tiers, 0)?.minParticipants).toBe(5);
    expect(getAchievedTier(tiers, 0)).toBeNull();
  });
  it("returns no current price when no reference price or achieved tier exists", () => {
    expect(describeCurrentOffer({ offer_type: "price_comparison", tiers }, 0).effectivePrice).toBeNull();
  });
  it("handles an empty schedule and invalid participant counts", () => {
    expect(getAchievedTier([], 5)).toBeNull();
    expect(getAchievedTier(tiers, -1)).toBeNull();
    expect(getAchievedTier(tiers, Number.NaN)).toBeNull();
  });
  it("does not mutate the supplier's tier order", () => {
    getAchievedTier(tiers, 5);
    expect(tiers.map(t => t.minParticipants)).toEqual([10,5]);
  });
  it("preserves non-tier percentage offers", () => {
    expect(describeCurrentOffer({ offer_type: "percentage", base_price: 1000, discount_percentage: 20 }, 0)).toMatchObject({ effectivePrice: 800, discountPercent: 20 });
  });
});
