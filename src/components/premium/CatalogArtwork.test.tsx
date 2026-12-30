import { fireEvent, render, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CatalogArtwork } from "./CatalogArtwork";
import { PROJECT_ARTWORK } from "@/lib/catalogArtwork";
import { STAGE_ORDER } from "@/lib/stageCatalog";
import { premiumStageImage, DEFAULT_CATALOG_ICON } from "@/lib/premiumStageIcons";
afterEach(cleanup);
describe("sharp catalog artwork", () => {
  it("requests the real image immediately for every project and stage", () => {
    const paths = [...Object.values(PROJECT_ARTWORK), ...Object.values(STAGE_ORDER).flat().map(premiumStageImage)];
    const { container } = render(<>{paths.map((path, i) => <CatalogArtwork key={i} src={path} eager alt=""/>)}</>);
    const images = Array.from(container.querySelectorAll("img"));
    expect(images).toHaveLength(paths.length);
    images.forEach((image, i) => {
      expect(image.getAttribute("src"), paths[i]).toBe(paths[i]);
      expect(image.loading || image.getAttribute("loading")).toBe("eager");
    });
  });
  it("retries the original and default artwork, then keeps the reserved space on failure", () => {
    const src = "/assets/catalog-realistic/house.webp";
    const {container} = render(<CatalogArtwork src={src} eager alt="" width={180} height={180}/>);
    const img = container.querySelector("img")!;
    expect(img.getAttribute("srcset")).toContain("320w");
    fireEvent.error(img);
    expect(img.getAttribute("srcset")).toBeNull();
    expect(img.getAttribute("src")).toBe(src);
    fireEvent.error(img);
    expect(img.getAttribute("src")).toBe(DEFAULT_CATALOG_ICON);
    expect(img.style.visibility).not.toBe("hidden");
    fireEvent.error(img);
    expect(img.style.visibility).toBe("hidden");
    expect(img.getAttribute("width")).toBe("180");
  });
  it("resets fallback when the source changes", () => {
    const {container, rerender} = render(<CatalogArtwork src={DEFAULT_CATALOG_ICON} alt="" />);
    const img = container.querySelector("img")!;
    fireEvent.error(img);
    fireEvent.error(img);
    expect(img.style.visibility).toBe("hidden");
    rerender(<CatalogArtwork src="/assets/catalog-realistic/house.webp" alt="" />);
    expect(container.querySelector("img")!.style.visibility).not.toBe("hidden");
  });
});

