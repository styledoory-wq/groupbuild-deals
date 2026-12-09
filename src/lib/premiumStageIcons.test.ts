import { describe, expect, it } from "vitest";
import { STAGE_ORDER } from "./stageCatalog";
import { CATEGORY_3D_ICON, STAGE_3D_ICON, premiumCategoryImage, premiumStageImage } from "./premiumStageIcons";
import { iconShapes } from "../../scripts/emerald-icon-shapes";

describe("unified catalog icons", () => {
  it("uses only the canonical WebP family and known geometry", () => {
    for (const src of [...Object.values(STAGE_3D_ICON), ...Object.values(CATEGORY_3D_ICON)]) {
      expect(src).toMatch(/^\/assets\/icons-champagne-v3\/[a-z-]+\.webp$/);
      const name = src.split("/").pop()!.replace(".webp", "");
      expect(Object.hasOwn(iconShapes,name)).toBe(true);
    }
  });
  it("has a distinct icon for every stage in each project type", () => {
    for (const stages of Object.values(STAGE_ORDER)) {
      const icons = stages.map(premiumStageImage);
      expect(icons.every(Boolean)).toBe(true);
      expect(new Set(icons).size).toBe(icons.length);
    }
  });
  it("has distinct icons for canonical service category IDs", () => {
    const icons = Object.entries(CATEGORY_3D_ICON).filter(([id]) => id.startsWith("sc-")).map(([,src])=>src);
    expect(new Set(icons).size).toBe(icons.length);
  });
  it("distinguishes outdoor services and cleaning", () => {
    const ids=["sc-garden","sc-irrigation","sc-hardscape","sc-outdoor-kitchen","sc-pools","sc-fences","sc-cleaning"];
    expect(new Set(ids.map(id=>premiumCategoryImage(id))).size).toBe(ids.length);
    expect(premiumCategoryImage(null,"השקיה")).toContain("sprinkler.webp");
    expect(premiumCategoryImage(null,"בריכות")).toContain("pool.webp");
    expect(premiumCategoryImage(null,"גדרות ושערים")).toContain("fence.webp");
    expect(premiumCategoryImage(null,"ניקיון")).toContain("broom.webp");
  });
});
