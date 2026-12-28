import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResidentMotionProvider, ResidentMotionScene, ResidentMotionToggle } from "./ResidentMotion";

describe("resident landing motion", () => {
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
