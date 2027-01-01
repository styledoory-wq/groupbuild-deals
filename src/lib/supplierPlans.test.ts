import { describe, expect, it } from "vitest";
import { estimateSupplierPlans, normalizeSupplierPlan } from "./supplierPlans";

describe("proposed supplier pricing", () => {
  it("calculates monthly costs, including the success fee", () => {
    expect(estimateSupplierPlans(50000).map(p => p.cost)).toEqual([2500,1599,749]);
    expect(estimateSupplierPlans(0).map(p => p.cost)).toEqual([0,99,249]);
    expect(estimateSupplierPlans(4950).map(p => p.cost)).toEqual([247.5,247.5,298.5]);
    expect(estimateSupplierPlans(7500).map(p => p.cost)).toEqual([375,324,324]);
  });
  it("normalizes unknown preferences and invalid volumes", () => {
    expect(normalizeSupplierPlan("premium")).toBe("premium");
    expect(normalizeSupplierPlan("admin")).toBe("free");
    expect(estimateSupplierPlans(-100).map(p => p.cost)).toEqual([0,99,249]);
    expect(estimateSupplierPlans(NaN).map(p => p.cost)).toEqual([0,99,249]);
  });
});
