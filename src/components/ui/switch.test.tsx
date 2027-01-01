import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Switch } from "./switch";

afterEach(cleanup);

describe("Switch in both writing directions", () => {
  it.each(["rtl", "ltr"] as const)("uses logical movement in %s, without breaking the toggle", (dir) => {
    const change = vi.fn();
    render(<div dir={dir}><Switch aria-label="Notifications" defaultChecked onCheckedChange={change} /></div>);
    const control = screen.getByRole("switch", {name: "Notifications"});
    expect(control).toHaveAttribute("aria-checked", "true");
    const thumb = control.querySelector("[data-state]");
    expect(thumb).toHaveClass("data-[state=checked]:ms-5");
    expect(thumb).not.toHaveClass("data-[state=checked]:translate-x-5");
    fireEvent.click(control);
    expect(change).toHaveBeenCalledWith(false);
    expect(control).toHaveAttribute("aria-checked", "false");
  });
});
