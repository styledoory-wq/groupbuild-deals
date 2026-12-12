import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { computeCreditSplit } from "./supplierReferral";

describe("credit split preview", () => {
  it.each([
    [100, 0, 0, 100],
    [100, 35, 35, 65],
    [100, 100, 100, 0],
    [100, 200, 100, 0],
    [99.99, 33.33, 33.33, 66.66],
    [0.3, 0.1, 0.1, 0.2],
    [1, 0.005, 0, 1],
    [100, -10, 0, 100],
    [100, Infinity, 0, 100],
    [100, NaN, 0, 100],
    [0, 100, 0, 0],
  ])("fee %s and credit %s", (fee, balance, creditApplied, cardAmount) => {
    const result = computeCreditSplit(fee, balance);
    expect(result).toEqual({ creditApplied, cardAmount, fullyCovered: cardAmount === 0 });
    expect(Math.round(result.creditApplied * 100) + Math.round(result.cardAmount * 100)).toBe(Math.round(fee * 100));
  });
  it.each([NaN, Infinity, -1])("does not mark invalid fee %s as covered", fee => {
    expect(computeCreditSplit(fee, 100)).toEqual({ creditApplied: 0, cardAmount: 0, fullyCovered: false });
  });
});
