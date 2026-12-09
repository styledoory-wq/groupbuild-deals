import { describe, expect, it } from "vitest";
import { resolveActiveNavIndex, type PremiumNavItem } from "./PremiumFloatingNav";
import { Home, LayoutGrid, Search, Tag, User } from "lucide-react";

const residentItems: PremiumNavItem[] = [
  { to: "/resident", label: "בית", icon: Home, match: (p) => p === "/resident" || p === "/resident/" },
  { to: "/resident/deals", label: "עסקאות", icon: Tag, match: (p) => p === "/resident/deals" || p.startsWith("/resident/deals/") },
  {
    to: "/resident/categories",
    label: "קטגוריות",
    icon: LayoutGrid,
    match: (p) => p === "/resident/categories" || p.startsWith("/resident/categories/"),
  },
  { to: "/resident/search", label: "חיפוש", icon: Search, match: (p) => p === "/resident/search" || p.startsWith("/resident/search/") },
  { to: "/resident/profile", label: "פרופיל", icon: User, match: (p) => p === "/resident/profile" || p.startsWith("/resident/profile/") },
];

describe("resolveActiveNavIndex", () => {
  it("marks only home on /resident", () => {
    expect(resolveActiveNavIndex("/resident", residentItems)).toBe(0);
  });

  it("marks only categories on nested category routes", () => {
    expect(resolveActiveNavIndex("/resident/categories", residentItems)).toBe(2);
    expect(resolveActiveNavIndex("/resident/categories/sc-plumb", residentItems)).toBe(2);
    expect(resolveActiveNavIndex("/resident/categories/stages", residentItems)).toBe(2);
  });

  it("never double-activates home when on categories", () => {
    const idx = resolveActiveNavIndex("/resident/categories", residentItems);
    expect(idx).toBe(2);
    expect(idx).not.toBe(0);
  });

  it("marks deals on deal detail paths", () => {
    expect(resolveActiveNavIndex("/resident/deals/abc", residentItems)).toBe(1);
  });
});
