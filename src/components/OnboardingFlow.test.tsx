import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { OnboardingFlow } from "./OnboardingFlow";

vi.mock("@/lib/showcase", () => ({ isShowcase: () => false }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.clear(); });

describe("supplier onboarding", () => {
  it("shows a compact, correctly ordered count and finds current navigation targets", () => {
    const close = vi.fn();
    const scroll = vi.fn();
    render(<><a data-nav="/supplier" href="/supplier">בית ספק</a><OnboardingFlow role="supplier" open onClose={close}/></>);
    const link = screen.getByText("בית ספק");
    const rect = { top: 700, left: 290, width: 70, height: 44, bottom: 744, right: 360, x: 290, y: 700, toJSON: () => ({}) } as DOMRect;
    vi.spyOn(link, "getClientRects").mockReturnValue([rect] as unknown as DOMRectList);
    vi.spyOn(link, "getBoundingClientRect").mockReturnValue(rect);
    Object.defineProperty(link, "scrollIntoView", { value: scroll });
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole("button", { name: "הבא" }));
    fireEvent.click(screen.getByRole("button", { name: "התחל סיור" }));
    const dialog = screen.getByRole("dialog", { name: "מדריך שימוש" });
    expect(within(dialog).getByText("שלב 1 מתוך 6")).toBeVisible();
    expect(within(dialog).getByText(/מרכז פעולות/)).toHaveStyle({ textAlign: "right", wordSpacing: "normal" });
    expect(scroll).not.toHaveBeenCalled();
    expect(document.querySelector("mask rect[fill=black]")).not.toBeNull();
    for (let i = 2; i <= 6; i++) {
      fireEvent.click(within(dialog).getByRole("button", { name: "הבא" }));
      expect(within(dialog).getByText(`שלב ${i} מתוך 6`)).toBeVisible();
    }
    fireEvent.click(within(dialog).getByRole("button", { name: "סיום" }));
    expect(close).toHaveBeenCalledOnce();
  });
});
