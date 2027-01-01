import { describe, expect, it } from "vitest";
import { matchesRedemptionPeriod } from "./supplierRedemptionFilters";
describe("supplier redemption period", () => {
  const now = new Date(2026, 11, 15, 12);
  it("includes every record for all periods", () => {
    expect(matchesRedemptionPeriod(null, "all", now)).toBe(true);
  });
  it("keeps only recent records for a rolling range", () => {
    expect(matchesRedemptionPeriod(new Date(2026, 11, 10).toISOString(), "7", now)).toBe(true);
    expect(matchesRedemptionPeriod(new Date(2026, 11, 1).toISOString(), "7", now)).toBe(false);
  });
  it("uses the calendar month boundary and excludes missing dates", () => {
    expect(matchesRedemptionPeriod(new Date(2026, 11, 1).toISOString(), "month", now)).toBe(true);
    expect(matchesRedemptionPeriod(new Date(2026, 10, 30).toISOString(), "month", now)).toBe(false);
    expect(matchesRedemptionPeriod(undefined, "month", now)).toBe(false);
    expect(matchesRedemptionPeriod("invalid", "month", now)).toBe(false);
  });
});
