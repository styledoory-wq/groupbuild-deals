import { describe, expect, it } from "vitest";
import { estimateOfferRevenue, findForecastTier, getTierSavings, tierParticipantLabel } from "./offerForecast";

const tier = (min: string, max: string, discounted_price: string, discount_percentage = "") =>
  ({ minParticipants: min, maxParticipants: max, discounted_price, discount_percentage });

describe("offer forecast", () => {
  it("calculates savings against the original price for both offer types", () => {
    expect(getTierSavings("price_comparison", "6000", tier("1","1","5700"))).toEqual({price:5700,savings:300,discountPercent:5});
    expect(getTierSavings("price_comparison", "6000", tier("2","3","5500"))?.savings).toBe(500);
    expect(getTierSavings("percentage", "6000", tier("4","","","15"))).toEqual({price:5100,savings:900,discountPercent:15});
    expect(getTierSavings("percentage", "6000", tier("4","","","100"))?.price).toBe(0);
    expect(getTierSavings("price_comparison", "", tier("1","","5000"))).toBeNull();
    expect(getTierSavings("price_comparison", "5000", tier("1","","5500"))).toBeNull();
  });
  it("selects a single tier and refuses gaps or overlapping ranges", () => {
    const tiers = [tier("1","1","5700"),tier("2","3","5500"),tier("4","","5000")];
    expect(findForecastTier(tiers, 1)).toBe(tiers[0]);
    expect(findForecastTier(tiers, 3)).toBe(tiers[1]);
    expect(findForecastTier(tiers, 20)).toBe(tiers[2]);
    expect(findForecastTier(tiers, 0)).toBeNull();
    expect(findForecastTier([tiers[0], tiers[2]], 2)).toBeNull();
    expect(findForecastTier([tier("1","","5700"),tiers[2]], 4)).toBeNull();
    expect(tierParticipantLabel(tiers[0])).toBe("1");
    expect(tierParticipantLabel(tiers[2])).toBe("4+");
  });
  it("estimates commission and remaining revenue without adding monthly fees to a deal", () => {
    expect(estimateOfferRevenue(5000,4,"free")).toMatchObject({gross:20000,commission:1000,remaining:19000,rate:5,monthly:0});
    expect(estimateOfferRevenue(5000,4,"business")).toMatchObject({commission:600,remaining:19400,rate:3,monthly:99});
    expect(estimateOfferRevenue(5000,4,"premium")).toMatchObject({commission:200,remaining:19800,rate:1,monthly:249});
    expect(estimateOfferRevenue(99.99,3,"business")).toMatchObject({gross:299.97,commission:9,remaining:290.97});
    expect(estimateOfferRevenue(5000,0,"free")).toBeNull();
    expect(estimateOfferRevenue(5000,1.5,"free")).toBeNull();
  });
});
