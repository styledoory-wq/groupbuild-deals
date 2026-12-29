import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResidentMotionProvider, ResidentMotionScene, ResidentMotionToggle, motionSceneVisible, frameAt, frameRect } from "./ResidentMotion";
import { motionActors } from "./motionAssets";

describe("resident landing motion", () => {
  it("activates exactly when visible", () => {
    expect(motionSceneVisible(800, 1030, 800)).toBe(false);
    expect(motionSceneVisible(790, 1000, 800)).toBe(true);
    expect(motionSceneVisible(-220, 0, 800)).toBe(false);
    expect(motionSceneVisible(-220, 20, 800)).toBe(true);
  });
  it("selects frames by elapsed time, not scroll, on a square atlas", () => {
    const actor = motionActors.renovation[0];
    expect(frameAt(0, actor)).toBe(0);
    expect(frameAt(500, actor)).toBe(5);
    expect(frameAt(1600, actor)).toBe(0);
    expect(frameRect(7, 200)).toEqual({ x: 600, y: 200 });
    expect(frameRect(15, 200)).toEqual({ x: 600, y: 600 });
  });
  it("keeps posters, fixed canvas sizes and pause control", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 10, bottom: 210, height: 200, x: 0, y: 10, width: 300, left: 0, right: 300, toJSON() {} });
    const { container, unmount } = render(<ResidentMotionProvider><ResidentMotionScene scene="hero" /><ResidentMotionScene scene="renovation" /><ResidentMotionToggle /></ResidentMotionProvider>);
    const scenes = [...container.querySelectorAll(".gb-motion-scene")];
    expect(scenes.map(s => s.children.length)).toEqual([3, 1]);
    expect(container.querySelectorAll(".gb-motion-poster")).toHaveLength(4);
    expect([...container.querySelectorAll("canvas")].every(c => c.width === 200 && c.height === 200)).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "השהיית אנימציה" }));
    expect(scenes[0].getAttribute("data-active")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "הפעלת אנימציה" }));
    expect(scenes[0].getAttribute("data-active")).toBe("true");
    rect.mockReturnValue({ top: -400, bottom: -200, height: 200, x: 0, y: -400, width: 300, left: 0, right: 300, toJSON() {} });
    fireEvent(window, new Event("resize"));
    expect(scenes[0].getAttribute("data-active")).toBe("false");
    unmount();
    rect.mockRestore();
    canvas.mockRestore();
    vi.unstubAllGlobals();
  });
});
