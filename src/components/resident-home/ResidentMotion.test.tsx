import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResidentMotionProvider, ResidentMotionScene, ResidentMotionToggle, motionWalkTiming, motionSceneVisible } from "./ResidentMotion";

describe("resident landing motion", () => {
  it("uses a slower, stride-matched walking cadence even for short paths", () => {
    expect(motionWalkTiming(30, 50)).toEqual({ duration: 4100, gait: 2050 });
    expect(motionWalkTiming(150, 50)).toEqual({ duration: 12300, gait: 2050 });
    expect(motionWalkTiming(-150, 50)).toEqual(motionWalkTiming(150, 50));
  });
  it("starts on meaningful visibility instead of entering the preload margin", () => {
    expect(motionSceneVisible(760, 1000, 800)).toBe(false);
    expect(motionSceneVisible(650, 890, 800)).toBe(true);
    expect(motionSceneVisible(-220, 20, 800)).toBe(false);
    expect(motionSceneVisible(0, 400, 800)).toBe(true);
  });
  it("renders seven decorative actors with purposeful destinations across three scenes", () => {
    const { container } = render(<ResidentMotionProvider>
      <ResidentMotionScene scene="hero" />
      <ResidentMotionScene scene="renovation" />
      <ResidentMotionScene scene="neighbors" />
      <ResidentMotionToggle />
    </ResidentMotionProvider>);
    const scenes = [...container.querySelectorAll(".gb-motion-scene")];
    expect(scenes.map(s => s.children.length)).toEqual([4, 1, 2]);
    expect(container.querySelectorAll('[data-action="plan"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-action="paint"]')).toHaveLength(1);
    expect(scenes.every(s => s.getAttribute("aria-hidden") === "true")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "השהיית אנימציה" }));
    expect(scenes.every(s => s.getAttribute("data-paused") === "true")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "הפעלת אנימציה" }));
    expect(scenes.every(s => s.getAttribute("data-paused") === "false")).toBe(true);
  });
});
