import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ProjectStagesStepper } from "./ProjectStagesStepper";

describe("ProjectStagesStepper", () => {
  it("shows actual completed stages and keeps all stages accessible", () => {
    const select = vi.fn();
    render(<ProjectStagesStepper stages={[
      {key:"planning",num:1,short:"תכנון"},
      {key:"structure",num:2,short:"שלד"},
      {key:"systems",num:3,short:"מערכות"},
    ]} currentIdx={0} doneBeforeIdx={0} completedKeys={["systems"]} onSelect={select}/>);
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveAttribute("aria-current", "step");
    expect(buttons[1]).not.toHaveAttribute("data-complete");
    expect(buttons[2]).toHaveAttribute("data-complete","true");
    fireEvent.click(buttons[1]);
    expect(select).toHaveBeenCalledWith(1);
  });
});
