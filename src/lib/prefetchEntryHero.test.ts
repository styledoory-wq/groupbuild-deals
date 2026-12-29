// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
class FakeImage {
  static created: FakeImage[] = [];
  src = "";
  fetchPriority = "";
  complete = false;
  naturalWidth = 0;
  onload: (()=>void) | null = null;
  onerror: (()=>void) | null = null;
  decode = vi.fn().mockResolvedValue(undefined);
  constructor() { FakeImage.created.push(this); }
}
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); FakeImage.created = []; vi.resetModules(); });
describe("landing first paint", () => {
  it("only warms the real landing, not authenticated pages or supplier profiles", async () => {
    const {resolveEntryRole} = await import("./prefetchEntryHero");
    expect(resolveEntryRole("/residents")).toBe("resident");
    expect(resolveEntryRole("/suppliers")).toBe("supplier");
    expect(resolveEntryRole("/resident")).toBeNull();
    expect(resolveEntryRole("/suppliers/a-profile")).toBeNull();
  });
  it("waits for all eight resident images and posters to decode; repeated calls share the work", async () => {
    vi.stubGlobal("Image", FakeImage);
    const {warmLandingArtwork,isLandingArtworkReady}=await import("./prefetchEntryHero");
    const p=warmLandingArtwork("resident");
    expect(warmLandingArtwork("resident")).toBe(p);
    expect(FakeImage.created).toHaveLength(8);
    expect(isLandingArtworkReady("resident")).toBe(false);
    FakeImage.created.forEach(i=>i.onload?.());
    await p;
    expect(FakeImage.created.every(i=>i.decode.mock.calls.length===1)).toBe(true);
    expect(isLandingArtworkReady("resident")).toBe(true);
  });
  it("releases the screen after a bounded wait on weak networks", async () => {
    vi.useFakeTimers(); vi.stubGlobal("Image", FakeImage);
    const {warmLandingArtwork,isLandingArtworkReady}=await import("./prefetchEntryHero");
    const p=warmLandingArtwork("supplier",150);
    await vi.advanceTimersByTimeAsync(149);
    expect(isLandingArtworkReady("supplier")).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await p;
    expect(isLandingArtworkReady("supplier")).toBe(true);
  });
});
