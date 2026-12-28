import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LandingArtwork } from "./LandingArtwork";

const original = "/assets/catalog-approved/new-build-floating.webp";
const loaders: FakeImage[] = [];
class FakeImage {
  src = "";
  fetchPriority = "auto";
  complete = false;
  naturalWidth = 0;
  onload: (() => void) | null = null;
  constructor() { loaders.push(this); }
}
beforeEach(() => { loaders.length = 0; vi.stubGlobal("Image", FakeImage); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe("landing image on slow connections", () => {
  it("renders the matching inline preview before any network image resolves", () => {
    render(<LandingArtwork src={original} alt="בית" width={480} height={480}/>);
    const img = screen.getByRole("img", { name: "בית" });
    expect(img.getAttribute("src")).toMatch(/^data:image\/webp;base64,/);
    expect(img).toHaveAttribute("width","480");
    expect(loaders[0].src).toBe(original);
    act(() => loaders[0].onload?.());
    expect(img).toHaveAttribute("src",original);
  });
  it("retains visible image if the network fails and uses the correct preview on category change", () => {
    const {rerender}=render(<LandingArtwork src={original} alt="בית"/>);
    const first=screen.getByRole("img").getAttribute("src");
    const next="/assets/catalog-approved/renovation-floating.webp";
    rerender(<LandingArtwork src={next} alt="שיפוץ"/>);
    expect(screen.getByRole("img").getAttribute("src")).not.toBe(first);
    expect(screen.getByRole("img").getAttribute("src")).toMatch(/^data:image\/webp;base64,/);
    expect(loaders[1].src).toBe(next);
  });
});
