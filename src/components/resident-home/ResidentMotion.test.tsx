import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResidentMotionProvider, ResidentMotionScene, ResidentMotionToggle, motionSceneVisible } from "./ResidentMotion";

describe("resident landing motion", () => {
  it("starts as soon as a scene enters view, without a long delay", () => {
    expect(motionSceneVisible(790, 1030, 800)).toBe(false);
    expect(motionSceneVisible(760, 1000, 800)).toBe(true);
    expect(motionSceneVisible(-220, 20, 800)).toBe(false);
    expect(motionSceneVisible(0, 400, 800)).toBe(true);
  });
  it("renders five fixed actors with actions across three scenes", () => {
    const { container } = render(<ResidentMotionProvider>
      <ResidentMotionScene scene="hero" />
      <ResidentMotionScene scene="renovation" />
      <ResidentMotionScene scene="neighbors" />
      <ResidentMotionToggle />
    </ResidentMotionProvider>);
    const scenes = [...container.querySelectorAll(".gb-motion-scene")];
    expect(scenes.map(s => s.children.length)).toEqual([2, 1, 2]);
    expect(container.querySelectorAll('[data-action="plan"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-action="paint"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-action="dog"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-walk]')).toHaveLength(0);
    const sprites = [...container.querySelectorAll<HTMLImageElement>(".gb-motion-sprite")];
    expect(sprites).toHaveLength(5);
    fireEvent.load(sprites[0]);
    expect(sprites[0].parentElement?.getAttribute("data-asset-ready")).toBe("true");
    expect(sprites[1].parentElement?.getAttribute("data-asset-ready")).toBeNull();
    expect(scenes.every(s => s.getAttribute("aria-hidden") === "true")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "השהיית אנימציה" }));
    expect(scenes.every(s => s.getAttribute("data-paused") === "true")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "הפעלת אנימציה" }));
    expect(scenes.every(s => s.getAttribute("data-paused") === "false")).toBe(true);
  });
});
