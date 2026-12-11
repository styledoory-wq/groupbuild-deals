import { describe, expect, it } from "vitest";
import { describeCurrentOffer, getAchievedTier, getActiveTier, getNextTier, type OfferTier } from "./offerPricing";
const tiers: OfferTier[] = [
  { minParticipants: 10, maxParticipants: null, original_price: 1000, discounted_price: 800 },
  { minParticipants: 5, maxParticipants: 9, original_price: 1000, discounted_price: 900 },
];
const offer = { offer_type: "price_comparison" as const, original_price: 1000, base_price: 1000, discounted_price: 800, tiers };
describe("current group pricing", () => {
  it.each([0, 4])("does not show a future discount at %i participants", count => {
    expect(getAchievedTier(tiers, count)).toBeNull();
    expect(describeCurrentOffer(offer, count).effectivePrice).toBe(1000);
    expect(describeCurrentOffer(offer, count).discountPercent).toBeNull();
    expect(getNextTier(tiers, count)?.minParticipants).toBe(5);
  });
  it.each([[5, 900], [9, 900], [10, 800], [12, 800]])("uses achieved threshold at %i", (count, price) => {
    expect(describeCurrentOffer(offer, count).effectivePrice).toBe(price);
  });
  it("does not change existing conditional join target", () => {
    expect(getActiveTier(tiers, 0)?.minParticipants).toBe(5);
  });
  it("does not invent a price before the first threshold", () => {
    expect(describeCurrentOffer({ ...offer, base_price: null, original_price: null }, 0).effectivePrice).toBeNull();
  });
  it("does not promise future percentage discounts as achieved", () => {
    const p = { offer_type: "percentage" as const, tiers: [{ minParticipants: 2, maxParticipants: null, discount_percentage: 15 }] };
    expect(describeCurrentOffer(p, 1).discountPercent).toBeNull();
    expect(describeCurrentOffer(p, 2).discountPercent).toBe(15);
  });
});
