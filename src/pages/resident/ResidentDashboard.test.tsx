import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { MyProjectCard, DealFeedCard, ResidentQuickMenu } from "./ResidentDashboard";
import { summarizeProject, projectCover } from "@/lib/projectStore";
import * as projectStore from "@/lib/projectStore";
import { EditInfoModal, ScheduleModal } from "./ProjectManagement";
import { PremiumFloatingNav } from "@/components/premium/PremiumFloatingNav";
import { Home, Tag } from "lucide-react";

describe("resident home project summary", () => {
  it("keeps project and budget accessible for an account without a configured project", () => {
    const open = vi.fn();
    render(<MemoryRouter><MyProjectCard p={summarizeProject(null)} onOpen={open} onRetry={vi.fn()} /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "הפרויקט שלי" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "התקציב שלי" })).toBeVisible();
    expect(screen.queryByRole("progressbar")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "הגדרת הפרויקט" }));
    expect(open).toHaveBeenCalledOnce();
    cleanup();
  });
  it("keeps the greeting visible and indicates a budget overrun without clipping the accessible progress value", () => {
    const p = summarizeProject({info:{name:"בית בדיקה",projectType:"new_build"}, budget:[{id:"1",label:"שלד",planned:100000,actual:150000}], budget_total:100000, progress:{}});
    render(<MemoryRouter><MyProjectCard p={p} greeting={<h1>שלום, דייר לדוגמה</h1>} onOpen={vi.fn()} onRetry={vi.fn()} /></MemoryRouter>);
    expect(screen.getByRole("heading", {name:"שלום, דייר לדוגמה"})).toBeVisible();
    expect(screen.getByText("חריגה מהתקציב")).toBeVisible();
    expect(screen.getByRole("progressbar", {name:"ניצול התקציב"})).toHaveAttribute("aria-valuenow","100");
    expect(screen.getByRole("progressbar", {name:"ניצול התקציב"})).toHaveAttribute("aria-valuetext","150%");
    cleanup();
  });
  it("keeps the approved card geometry on cold loading without fabricated amounts", () => {
    const { container, rerender } = render(<MemoryRouter><MyProjectCard p={summarizeProject(null)} state="loading" onOpen={vi.fn()} onRetry={vi.fn()}/></MemoryRouter>);
    expect(container.querySelector(".gb-dash-overview")).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector(".gb-dash-project-hero")).toBeVisible();
    expect(container.querySelector(".gb-dash-budget-main")).toBeVisible();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.queryByText("0%")).toBeNull();
    rerender(<MemoryRouter><MyProjectCard p={summarizeProject({info:{name:"בית בדיקה"},budget_total:100000,budget:[],progress:{}})} onOpen={vi.fn()} onRetry={vi.fn()}/></MemoryRouter>);
    expect(container.querySelector(".gb-dash-project-hero")).toBeVisible();
    expect(container.querySelector(".gb-dash-budget-main")).toBeVisible();
    expect(screen.getByText("בית בדיקה")).toBeVisible();
    cleanup();
  });
  it("distinguishes a failed project read from a new project", () => {
    const retry = vi.fn();
    render(<MemoryRouter><MyProjectCard p={summarizeProject(null)} state="error" onOpen={vi.fn()} onRetry={retry} /></MemoryRouter>);
    expect(screen.queryByRole("button", { name: "הגדרת הפרויקט" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "נסה שוב" }));
    expect(retry).toHaveBeenCalledOnce();
    cleanup();
  });
  it("uses actual task and budget values and shows both progress bars", () => {
    const p = summarizeProject({info:{name:"בית בדיקה",projectType:"new_build"}, budget:[{id:"1",label:"שלד",planned:1000000,actual:350000}], budget_total:1000000, progress:{tasksDone:6,tasksTotal:35,stageIdx:3,stagesCount:9,currentStageTitle:"שלד וביסוס"}});
    render(<MemoryRouter><MyProjectCard p={p} onOpen={vi.fn()} onRetry={vi.fn()} /></MemoryRouter>);
    expect(screen.getByText("בית בדיקה")).toBeVisible();
    expect(screen.getByText("4/9")).toBeVisible();
    expect(screen.getByRole("button", { name: "המשך למשימות הפרויקט" })).toBeVisible();
    expect(screen.getByText("לא הוגדר")).toBeVisible();
    expect(screen.getByRole("progressbar", {name:"התקדמות הפרויקט"})).toHaveAttribute("aria-valuenow","17");
    expect(screen.getByRole("progressbar", {name:"ניצול התקציב"})).toHaveAttribute("aria-valuenow","35");
    cleanup();
  });
});

describe("resident home deals", () => {
  it("advertises the highest configured group tier without presenting it as guaranteed", () => {
    const open = vi.fn();
    render(<DealFeedCard deal={{id:"a", title:"הצעה", cover_image_url:null, supplier_name:"ספק", offer_type:"percentage", listing_type:"group_buy", discount_percentage:5, tiers:[{minParticipants:1,discount_percentage:5},{minParticipants:10,discount_percentage:15}]}} onClick={open} />);
    expect(screen.getByText("עד 15% הנחה")).toBeVisible();
    expect(screen.getByText("בהתאם לכמות המצטרפים")).toBeVisible();
    fireEvent.click(screen.getByRole("button"));
    expect(open).toHaveBeenCalledOnce();
    cleanup();
  });
});


describe("resident header shortcuts", () => {
  it.each([
    ["חיפוש", "/resident/search"],
    ["מועדפים", "/resident/favorites"],
    ["שוברים", "/resident/my-vouchers"],
  ])("opens %s from the menu", (label, destination) => {
    localStorage.setItem("gb_onboarded_resident_v1", "1");
    render(<MemoryRouter><ResidentQuickMenu/><LocationProbe/></MemoryRouter>);
    const trigger = screen.getByRole("button", {name:"קיצורי דרך נוספים"});
    expect(screen.queryByRole("menuitem")).toBeNull();
    fireEvent.keyDown(trigger, {key:"Enter"});
    expect(screen.getAllByRole("menuitem")).toHaveLength(4);
    fireEvent.click(screen.getByRole("menuitem", {name:label}));
    expect(screen.getByTestId("location").textContent).toBe(destination);
    cleanup();
  });
  it("opens the original usage guide when selected", () => {
    localStorage.setItem("gb_onboarded_resident_v1", "1");
    render(<MemoryRouter><ResidentQuickMenu/></MemoryRouter>);
    fireEvent.keyDown(screen.getByRole("button", {name:"קיצורי דרך נוספים"}), {key:"Enter"});
    fireEvent.click(screen.getByRole("menuitem", {name:"מדריך שימוש"}));
    expect(screen.getByText("ברוכים הבאים ל-GroupBuild")).toBeVisible();
    cleanup();
  });
});
function LocationProbe() { return <span data-testid="location">{useLocation().pathname}</span>; }

describe("resident dock viewport isolation", () => {
  it("renders outside the scrolling route and preserves router navigation", () => {
    const { container } = render(<MemoryRouter initialEntries={["/resident"]}><div style={{ transform: "translateY(0)" }}><PremiumFloatingNav residentDock items={[{to:"/resident",label:"בית",icon:Home},{to:"/resident/deals",label:"עסקאות",icon:Tag}]}/><LocationProbe/></div></MemoryRouter>);
    const dock=screen.getByRole("navigation");
    expect(dock.parentElement).toBe(document.body);
    expect(container.contains(dock)).toBe(false);
    expect(dock).toHaveClass("gb-dock--resident");
    expect(screen.getByRole("link",{name:"בית"})).toHaveAttribute("aria-current","page");
    fireEvent.click(screen.getByRole("link",{name:"עסקאות"}));
    expect(screen.getByTestId("location").textContent).toBe("/resident/deals");
    expect(screen.getByRole("link",{name:"עסקאות"})).toHaveAttribute("aria-current","page");
    cleanup();
    expect(screen.queryByRole("navigation")).toBeNull();
  });
});

describe("private project cover", () => {
  const cover = "data:image/jpeg;base64,AA==";
  it("uses the selected project cover on the dashboard", () => {
    const p = summarizeProject({info:{name:"בית בדיקה",projectType:"new_build",coverImage:cover}, budget:[], budget_total:0, progress:{}});
    render(<MemoryRouter><MyProjectCard p={p} onOpen={vi.fn()} onRetry={vi.fn()} /></MemoryRouter>);
    expect(screen.getByRole("img", {name:"תמונת הפרויקט"})).toHaveAttribute("src", cover);
    cleanup();
  });
  it("rejects external URLs, SVG and oversized thumbnails", () => {
    expect(projectCover(cover)).toBe(cover);
    expect(projectCover("https://example.com/private.jpg")).toBeUndefined();
    expect(projectCover("data:image/svg+xml;base64,AA==")).toBeUndefined();
    expect(projectCover("data:image/jpeg;base64,"+"A".repeat(80000))).toBeUndefined();
  });
});

describe("project cover editor", () => {
  const info = { name:"בית בדיקה", subtitle:"", manager:"", targetDate:"", groupSavings:0, projectType:"new_build" as const };
  const cover = "data:image/jpeg;base64,AA==";
  it("previews a selected image, then submits it only when saving", async () => {
    const prepare = vi.spyOn(projectStore, "prepareProjectCover").mockResolvedValue(cover);
    const save = vi.fn();
    render(<EditInfoModal info={info} onClose={vi.fn()} onSave={save} onReset={vi.fn()}/>);
    fireEvent.change(screen.getByLabelText("בחירת קובץ תמונת הפרויקט"), {target:{files:[new File(["test"],"photo.jpg",{type:"image/jpeg"})]}});
    await waitFor(() => expect(screen.getByAltText("תצוגה מקדימה של תמונת הפרויקט")).toHaveAttribute("src", cover));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button",{name:"שמירה"}));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({name:info.name,coverImage:cover}));
    cleanup();
    prepare.mockRestore();
  });
  it("removes the custom cover while preserving the remaining details", () => {
    const save = vi.fn();
    render(<EditInfoModal info={{...info,coverImage:cover}} onClose={vi.fn()} onSave={save} onReset={vi.fn()}/>);
    fireEvent.click(screen.getByRole("button",{name:"חזרה לתמונת ברירת המחדל"}));
    expect(screen.getByAltText("תמונת ברירת המחדל")).toBeVisible();
    fireEvent.click(screen.getByRole("button",{name:"שמירה"}));
    expect(save.mock.calls[0][0].coverImage).toBeUndefined();
    expect(save.mock.calls[0][0].name).toBe(info.name);
    cleanup();
  });
});

it("keeps the Hebrew project dock label compact and accessible", () => {
  render(<MemoryRouter initialEntries={["/resident/project-management"]}>
    <PremiumFloatingNav residentDock items={[{to:"/resident/project-management",label:"הפרויקט שלי",icon:Home}]} />
  </MemoryRouter>);
  const link = screen.getByRole("link", {name:"הפרויקט שלי"});
  expect(link).toHaveAttribute("aria-current", "page");
  const label = link.querySelector(".gb-dock-label--he-project");
  expect(label?.textContent).toBe("הפרויקט שלי");
  expect(label?.children).toHaveLength(2);
  cleanup();
});

describe("resident schedule sheet", () => {
  const stages = [
    { key: "planning", num: 1, title: "תכנון והיתרים", short: "תכנון", catIds: [], tasks: [], recommendations: [] },
    { key: "structure", num: 2, title: "שלד וביסוס", short: "שלד", catIds: [], tasks: [], recommendations: [] },
  ];
  it("portals above navigation with visible empty dates and a separate save footer", () => {
    const { container, unmount } = render(<ScheduleModal schedule={{}} stages={stages} onClose={vi.fn()} onSave={vi.fn()} />);
    const dialog = screen.getByRole("dialog", {name:"לוח זמנים — שלבי הפרויקט"});
    expect(container.contains(dialog)).toBe(false);
    expect(dialog.parentElement?.parentElement).toBe(document.body);
    expect(dialog.querySelectorAll(".gb-project-date-grid")).toHaveLength(2);
    expect(screen.getAllByText("לא הוגדר")).toHaveLength(4);
    expect(screen.getByRole("button", {name:"שמירה"}).closest(".gb-project-modal-footer")).not.toBeNull();
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(document.body.style.overflow).toBe("");
  });
  it("displays chosen dates and submits unchanged ISO values for every stage", () => {
    const save = vi.fn();
    render(<ScheduleModal schedule={{planning:{start:"2026-12-30",end:""}}} stages={stages} onClose={vi.fn()} onSave={save}/>);
    const dialog = screen.getByRole("dialog");
    const inputs = dialog.querySelectorAll<HTMLInputElement>("input[type=date]");
    expect(inputs[0].value).toBe("2026-12-30");
    expect(dialog.querySelector(".gb-project-date-value")?.textContent).toMatch(/30.*12.*2026/);
    fireEvent.change(inputs[1], {target:{value:"2027-01-15"}});
    expect(inputs[1].value).toBe("2027-01-15");
    fireEvent.click(screen.getByRole("button", {name:"שמירה"}));
    expect(save).toHaveBeenCalledWith({planning:{start:"2026-12-30",end:"2027-01-15"},structure:{start:"",end:""}});
    cleanup();
  });
  it("closes an untouched empty schedule without an unnecessary confirmation", () => {
    const close = vi.fn();
    const confirm = vi.spyOn(window,"confirm").mockReturnValue(false);
    render(<ScheduleModal schedule={{}} stages={stages} onClose={close} onSave={vi.fn()}/>);
    fireEvent.click(screen.getByRole("button",{name:"סגירה"}));
    expect(confirm).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledOnce();
    confirm.mockRestore();
    cleanup();
  });
});
