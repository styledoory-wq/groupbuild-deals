import { describe, expect, it } from "vitest";
import { advertisedDiscountLabel, getAdvertisedDiscount } from "./advertisedDiscount";

describe("honest promotional maximum", () => {
  it("uses the highest real group tier, not the first 5% tier", () => {
    const deal = { offer_type: "percentage", discount_percentage: 5, tiers: [
      {minParticipants: 2, maxParticipants: 4, discount_percentage: 5},
      {minParticipants: 5, maxParticipants: 9, discount_percentage: 10},
      {minParticipants: 10, maxParticipants: null, discount_percentage: 15},
    ] };
    expect(getAdvertisedDiscount(deal)).toEqual({percent: 15, conditional: true});
    expect(advertisedDiscountLabel(deal)).toBe("עד 15% הנחה");
  });
  it("compares real tier prices and never rounds up", () => {
    expect(advertisedDiscountLabel({offer_type:"price_comparison", original_price: 300, tiers:[
      {minParticipants:2, discounted_price: 270},
      {minParticipants:5, discounted_price: 250},
    ]})).toBe("עד 16.6% הנחה");
  });
  it("keeps fixed discounts fixed, and ignores stale regular tiers", () => {
    expect(advertisedDiscountLabel({listing_type:"regular", discount_percentage:5,tiers:[{minParticipants:5,discount_percentage:30}]})).toBe("5% הנחה");
    expect(advertisedDiscountLabel({discount_percentage:5})).toBe("5% הנחה");
  });
  it("does not invent a saving from missing, malformed or invalid prices", () => {
    expect(advertisedDiscountLabel({discount_percentage: null})).toBeNull();
    expect(advertisedDiscountLabel({discount_percentage: 200})).toBeNull();
    expect(advertisedDiscountLabel({tiers:[null,{minParticipants:3,discount_percentage:200}]})).toBeNull();
    expect(advertisedDiscountLabel({offer_type:"price_comparison",original_price:100,discounted_price:120})).toBeNull();
  });
  it("supports translated offer labels", () => {
    expect(advertisedDiscountLabel({discount_percentage:5}, () => "{percent}% off")).toBe("5% off");
  });
});
