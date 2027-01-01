import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearSupplierDraft,
  draftHasContent,
  loadSupplierDraft,
  saveSupplierDraft,
  type SupplierOnboardingDraft,
} from "./supplierOnboardingDraft";

const sample: Omit<SupplierOnboardingDraft, "savedAt"> = {
  businessName: "Demo business", contactName: "Demo contact",
  phone: "0500000000", email: "demo@example.test",
  selectedCategories: ["category-1"],
  areas: { servesAllCountry: false, regionIds: ["region-1"], cityIds: [] },
  shortDescription: "Example description", logoUrl: null, openStep: "area",
};

describe("supplier onboarding draft recovery", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });
  it("round-trips form fields and the active step", () => {
    expect(saveSupplierDraft("user-a", sample)).toBe(true);
    expect(loadSupplierDraft("user-a")).toMatchObject(sample);
    expect(draftHasContent(loadSupplierDraft("user-a"))).toBe(true);
  });
  it("restores a saved plan preference and stage", () => {
    saveSupplierDraft("user-a", { ...sample, openStep: "plan", planPreference: "business" });
    expect(loadSupplierDraft("user-a")).toMatchObject({ openStep: "plan", planPreference: "business" });
  });
  it("isolates accounts on a shared device", () => {
    saveSupplierDraft("user-a", sample);
    expect(loadSupplierDraft("user-b")).toBeNull();
    saveSupplierDraft("user-b", { ...sample, businessName: "Other" });
    expect(loadSupplierDraft("user-a")?.businessName).toBe(sample.businessName);
  });
  it("preserves intentionally cleared categories and service areas", () => {
    saveSupplierDraft("user-a", sample);
    const edited = { ...sample, selectedCategories: [], areas: { servesAllCountry: false, regionIds: [], cityIds: [] } };
    expect(saveSupplierDraft("user-a", edited)).toBe(true);
    expect(loadSupplierDraft("user-a")).toMatchObject(edited);
  });
  it("reports device storage failure instead of claiming the new draft was saved", () => {
    saveSupplierDraft("user-a", sample);
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
    expect(saveSupplierDraft("user-a", { ...sample, businessName: "Unsaved change" })).toBe(false);
    spy.mockRestore();
    expect(loadSupplierDraft("user-a")?.businessName).toBe(sample.businessName);
  });
  it("clears only the requested account draft", () => {
    saveSupplierDraft("user-a", sample);
    saveSupplierDraft("user-b", sample);
    clearSupplierDraft("user-a");
    expect(loadSupplierDraft("user-a")).toBeNull();
    expect(loadSupplierDraft("user-b")).not.toBeNull();
  });
});
