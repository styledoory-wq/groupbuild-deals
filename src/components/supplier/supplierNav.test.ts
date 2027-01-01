import { describe, expect, it } from "vitest";
import { isSupplierNavActive, SUPPLIER_NAV } from "./supplierNav";
describe("supplier navigation", () => {
  it("highlights the landing tab only on its own route", () => {
    expect(isSupplierNavActive("/supplier", "/supplier")).toBe(true);
    expect(isSupplierNavActive("/supplier/offers/new", "/supplier")).toBe(false);
  });
  it("keeps the parent tab selected on a nested offer route", () => {
    expect(isSupplierNavActive("/supplier/offers/123/edit", "/supplier/offers")).toBe(true);
    expect(isSupplierNavActive("/supplier/offers-other", "/supplier/offers")).toBe(false);
  });
  it("has unique destinations", () => {
    const destinations = SUPPLIER_NAV.flatMap(group => group.items.map(item => item.to));
    expect(new Set(destinations).size).toBe(destinations.length);
  });
});
