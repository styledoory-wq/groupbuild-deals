import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CategoriesList from "./CategoriesList";

vi.mock("@/store/AppStore", () => { const categories: never[] = []; return {useApp: () => ({categories})}; });
vi.mock("@/components/layout/BottomNav", () => ({BottomNav: () => null}));
vi.mock("@/components/seo/Seo", () => ({Seo: () => null}));
vi.mock("@/hooks/usePullToRefresh", () => ({usePullToRefresh: () => ({})}));
vi.mock("@/components/ui/PullToRefreshIndicator", () => ({PullToRefreshIndicator: () => null}));
vi.mock("@/lib/supplierCatalog", () => ({
  CATEGORY_STAGES_KEY: "demo",
  peekCategoryProjectStages: () => [],
  loadCategoryProjectStages: async () => [],
}));
vi.mock("@/lib/searchCatalog", () => ({
  localCatalogSearch: () => [],
  peekCatalogSearch: () => [],
  searchCatalog: async () => [],
}));
vi.mock("@/lib/clientCache", () => ({invalidateCache: () => {}}));
describe("project type selector", () => {
  beforeEach(() => localStorage.clear());
  it("keeps three accessible choices and changes the category set without navigation", () => {
    render(<MemoryRouter><CategoriesList /></MemoryRouter>);
    const newBuild = screen.getByRole("button", {name: /בנייה חדשה/});
    const renovation = screen.getByRole("button", {name: /^שיפוץ/});
    const building = screen.getByRole("button", {name: /בניין משותף/});
    expect(newBuild).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(renovation);
    expect(renovation).toHaveAttribute("aria-pressed", "true");
    expect(newBuild).toHaveAttribute("aria-pressed", "false");
    expect(localStorage.getItem("gb:projectType")).toBe("reno");
    fireEvent.click(building);
    expect(building).toHaveAttribute("aria-pressed", "true");
    expect(renovation).toHaveAttribute("aria-pressed", "false");
    expect(localStorage.getItem("gb:projectType")).toBe("building");
  });
});
