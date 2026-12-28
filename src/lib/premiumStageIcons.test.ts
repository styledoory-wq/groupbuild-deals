import { describe, expect, it } from "vitest";
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import catalog from "../../qa/catalog.json";
import { STAGE_ORDER } from "./stageCatalog";
import { CATEGORY_3D_ICON, STAGE_3D_ICON, DEFAULT_CATALOG_ICON, premiumCategoryImage, premiumStageImage, catalogImageSrcSet } from "./premiumStageIcons";

const local = (src: string) => resolve(process.cwd(), "public", src.slice(1));
describe("realistic production catalog artwork", () => {
  it("ships a working local image and mobile variant for every current category at every depth", () => {
    expect(catalog.length).toBeGreaterThan(300);
    for (const category of catalog) {
      expect(CATEGORY_3D_ICON[category.id], category.id).toBeTruthy();
      const src = premiumCategoryImage(category.id, category.name);
      expect(src).toMatch(/^\/assets\/catalog-(?:realistic|approved)\/[a-z0-9/-]+\.webp$/);
      expect(existsSync(local(src)), src).toBe(true);
      if (src.startsWith("/assets/catalog-realistic/")) expect(existsSync(local(src.replace(".webp", "-320.webp"))), src + " mobile").toBe(true);
    }
  });
  it("covers the full new-build, renovation and shared-building journeys with distinct subjects", () => {
    for (const stages of Object.values(STAGE_ORDER)) {
      const images = stages.map(premiumStageImage);
      expect(new Set(images).size).toBe(stages.length);
      for (const src of images) expect(existsSync(local(src)), src).toBe(true);
    }
  });
  it("keeps approved door images distinct and uses matching artwork for kitchen and bathroom", () => {
    const doors = ["s-door-interior", "s-door-entrance", "s-door-security", "s-door-fire"].map(id => premiumCategoryImage(id));
    expect(new Set(doors).size).toBe(doors.length);
    expect(premiumCategoryImage("sc-kitchen")).toContain("kitchen-floating.webp");
    expect(premiumCategoryImage("sc-bath")).toContain("bathroom-floating.webp");
  });
  it("keeps neighboring services visually distinguishable", () => {
    for (const ids of [
      ["sc-garden", "sc-irrigation", "sc-pools", "sc-fences", "sc-outdoor-kitchen"],
      ["s-kit-custom", "s-kit-modular", "s-kit-worktop"],
      ["s-bath-showers", "s-bath-sanitary", "s-bath-cabinets"],
      ["s-cons-soil", "s-cons-accessibility", "s-cons-acoustic", "s-cons-safety", "s-cons-thermal", "s-cons-gas", "s-cons-green", "s-cons-fire"],
    ]) expect(new Set(ids.map(id => premiumCategoryImage(id))).size).toBe(ids.length);
  });
  it("keeps the network footprint appropriate for a mobile catalog", () => {
    const images = [...new Set([...Object.values(CATEGORY_3D_ICON), ...Object.values(STAGE_3D_ICON)])];
    let total = 0;
    for (const src of images) {
      const bytes = statSync(local(src)).size;
      expect(bytes, src).toBeLessThan(160_000);
      total += bytes;
    }
    expect(total).toBeLessThan(10_000_000);
  });
  it("uses a relevant label for new records and a stable fallback for unknown values", () => {
    expect(premiumCategoryImage(null, "יועץ נגישות")).toContain("accessibility.webp");
    expect(premiumCategoryImage(null, "מערכות השקיה")).toContain("irrigation.webp");
    expect(premiumCategoryImage(null, "מקלחונים")).toContain("shower.webp");
    expect(premiumCategoryImage()).toBe(DEFAULT_CATALOG_ICON);
    expect(premiumCategoryImage("__proto__", "חדש")).toBe(DEFAULT_CATALOG_ICON);
    expect(premiumStageImage("unknown")).toBe(DEFAULT_CATALOG_ICON);
  });
  it("only emits responsive candidates for checked-in artwork", () => {
    expect(catalogImageSrcSet("/assets/catalog-realistic/kitchen.webp")).toBe("/assets/catalog-realistic/kitchen-320.webp 320w, /assets/catalog-realistic/kitchen.webp 640w");
    expect(catalogImageSrcSet("https://example.com/real-supplier.jpg")).toBeUndefined();
    expect(catalogImageSrcSet(premiumCategoryImage("s-door-fire"))).toBeUndefined();
  });
});
