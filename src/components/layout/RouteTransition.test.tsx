import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { RouteTransition } from "./RouteTransition";

function Navigation() {
  const navigate = useNavigate();
  return <><button onClick={() => navigate("/resident/categories")}>categories</button><button onClick={() => navigate("/resident/documents?folder=plans")}>folder</button><button onClick={() => navigate("/resident/categories?filter=1")}>filter</button><button onClick={() => navigate(-1)}>back</button></>;
}
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe("route scroll", () => {
  it("resets new screens, preserves filter scroll, restores back position", async () => {
    let top = 0;
    vi.spyOn(window, "scrollY", "get").mockImplementation(() => top);
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation((o: number | ScrollToOptions | null) => { top = o && typeof o === "object" ? o.top ?? 0 : 0; });
    render(<MemoryRouter initialEntries={["/resident"]}><RouteTransition><Navigation/></RouteTransition></MemoryRouter>);
    top = 430; fireEvent.scroll(window);
    await act(async () => fireEvent.click(screen.getByText("categories")));
    expect(scroll).toHaveBeenLastCalledWith({top:0, behavior:"instant"});
    top=210; fireEvent.scroll(window);
    scroll.mockClear();
    await act(async () => fireEvent.click(screen.getByText("filter")));
    expect(scroll).not.toHaveBeenCalled();
    await act(async () => fireEvent.click(screen.getByText("folder")));
    expect(scroll).toHaveBeenLastCalledWith({top:0,behavior:"instant"});
    await act(async () => fireEvent.click(screen.getByText("back")));
    expect(scroll).toHaveBeenLastCalledWith({top:210,behavior:"instant"});
  });
});

