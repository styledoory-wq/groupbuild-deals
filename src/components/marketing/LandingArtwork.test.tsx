import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LandingArtwork } from "./LandingArtwork";
afterEach(cleanup);
const original = "/assets/catalog-approved/new-build-floating.webp";
describe("sharp landing artwork", () => {
  it("requests the original without a placeholder or fade", () => {
    render(<LandingArtwork src={original} alt="בית" width={480} height={480} fetchPriority="high"/>);
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("src",original);
    expect(img).toHaveAttribute("width","480");
    expect(img.style.opacity).toBe("");
  });
  it("keeps its space on failure and resets when the source changes", () => {
    const {rerender}=render(<LandingArtwork src={original} alt="בית"/>);
    fireEvent.error(screen.getByRole("img"));
    expect(screen.getByAltText("בית").style.visibility).toBe("hidden");
    const next="/assets/catalog-approved/renovation-floating.webp";
    rerender(<LandingArtwork src={next} alt="שיפוץ"/>);
    expect(screen.getByRole("img")).toHaveAttribute("src",next);
    expect(screen.getByRole("img").style.visibility).toBe("");
  });
});
