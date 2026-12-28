import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CatalogArtwork, catalogPreview } from "./CatalogArtwork";
import { PremiumCategoryTile } from "./PremiumCategoryTile";
import { CategorySquareCard } from "@/components/categories/CategorySquareCard";
import { CATEGORY_3D_ICON, premiumCategoryImage } from "@/lib/premiumStageIcons";

afterEach(cleanup);
describe("catalog image coverage at every depth", () => {
  it("has a bundled matching WebP preview for every mapped category and its fallback subjects", () => {
    const paths = [...new Set(Object.values(CATEGORY_3D_ICON)), ...["דלת","חלון","מטבח","אש","ריצוף","מיזוג","חשמל","פרגולה","גבס","חיפוי","סולאר","אינסטלציה"].map(x=>premiumCategoryImage(null,x))];
    expect(paths.length).toBeGreaterThan(100);
    for (const src of paths) {
      expect(catalogPreview(src), src).toMatch(/^data:image\/webp;base64,/);
    }
  });
  it("both category card types and the detail heading show real matching previews immediately", () => {
    const path = Object.values(CATEGORY_3D_ICON).find(p=>p.includes("unique/"))!;
    expect(path).toBeTruthy();
    const {container} = render(<>
      <PremiumCategoryTile title="קטגוריה" iconSrc={path} eager count={3}/>
      <CategorySquareCard title="תחום משנה" iconSrc={path} eager count={2}/>
      <CatalogArtwork src={path} eager alt=""/>
    </>);
    const imgs = Array.from(container.querySelectorAll("img"));
    expect(imgs).toHaveLength(3);
    for (const img of imgs) expect(img.getAttribute("src")).toBe(catalogPreview(path));
  });
});
