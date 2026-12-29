import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ResidentMotionProvider, ResidentMotionScene, ResidentMotionToggle, motionSceneVisible } from "./ResidentMotion";
const mocks = vi.hoisted(() => ({ timelines: [] as { paused: ReturnType<typeof vi.fn> }[], triggers: [] as { onToggle: () => void }[] }));
vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: vi.fn(), set: vi.fn(),
    context: (fn: () => void) => { fn(); return { revert: vi.fn() }; },
    timeline: () => {
      const t = { paused: vi.fn(), to: () => t };
      mocks.timelines.push(t);
      return t;
    },
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: { create: (options: { onToggle: () => void }) => { mocks.triggers.push(options); return { kill: vi.fn() }; } },
}));

describe("resident landing motion", () => {
  it("activates exactly when visible", () => {
    expect(motionSceneVisible(800, 1030, 800)).toBe(false);
    expect(motionSceneVisible(790, 1000, 800)).toBe(true);
    expect(motionSceneVisible(-220, 0, 800)).toBe(false);
    expect(motionSceneVisible(-220, 20, 800)).toBe(true);
  });
  it("plays loaded actors only while visible and unpaused", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 10, bottom: 210, height: 200, x: 0, y: 10, width: 300, left: 0, right: 300, toJSON() {} });
    const { container } = render(<ResidentMotionProvider><ResidentMotionScene scene="hero" /><ResidentMotionScene scene="renovation" /><ResidentMotionToggle /></ResidentMotionProvider>);
    const scenes = [...container.querySelectorAll(".gb-motion-scene")];
    expect(scenes.map(s => s.children.length)).toEqual([3, 1]);
    const sprites = [...container.querySelectorAll<HTMLImageElement>(".gb-motion-sprite")];
    expect(sprites).toHaveLength(4);
    expect(mocks.timelines[0].paused).toHaveBeenLastCalledWith(true);
    fireEvent.load(sprites[0]);
    expect(sprites[0].parentElement?.getAttribute("data-asset-ready")).toBe("true");
    expect(mocks.timelines[0].paused).toHaveBeenLastCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: "השהיית אנימציה" }));
    expect(mocks.timelines[0].paused).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole("button", { name: "הפעלת אנימציה" }));
    expect(mocks.timelines[0].paused).toHaveBeenLastCalledWith(false);
    rect.mockReturnValue({ top: -400, bottom: -200, height: 200, x: 0, y: -400, width: 300, left: 0, right: 300, toJSON() {} });
    mocks.triggers[0].onToggle();
    expect(mocks.timelines[0].paused).toHaveBeenLastCalledWith(true);
    expect(scenes[0].getAttribute("data-active")).toBe("false");
    rect.mockRestore();
    vi.unstubAllGlobals();
  });
});
