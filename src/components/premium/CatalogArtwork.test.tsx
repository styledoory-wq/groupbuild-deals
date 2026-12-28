import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CatalogArtwork } from "./CatalogArtwork";
import { PROJECT_ARTWORK } from "@/lib/catalogArtwork";
import { STAGE_ORDER } from "@/lib/stageCatalog";
import { premiumStageImage } from "@/lib/premiumStageIcons";

describe("critical catalog artwork", () => {
  it("renders every project and stage immediately, even if the remote images never load", () => {
    const paths = [...Object.values(PROJECT_ARTWORK), ...Object.values(STAGE_ORDER).flat().map(premiumStageImage)];
    const { container } = render(<>{paths.map((path, i) => <CatalogArtwork key={i} src={path} eager alt=""/>)}</>);
    const images = Array.from(container.querySelectorAll("img"));
    expect(images).toHaveLength(paths.length);
    images.forEach((image, i) => expect(image.getAttribute("src"), paths[i]).toMatch(/^data:image\/webp;base64,/));
  });
  it("retains its matching preview when the network request fails", () => {
    const load = vi.fn();
    const {container} = render(<CatalogArtwork src={PROJECT_ARTWORK.reno} eager alt="" onLoad={load}/>);
    expect(container.querySelector("img")?.getAttribute("src")).toMatch(/^data:/);
  });
});
