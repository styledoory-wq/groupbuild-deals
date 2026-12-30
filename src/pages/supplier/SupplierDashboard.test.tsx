import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { Home, Users } from "lucide-react";
import type { ReactNode } from "react";
import { LocaleProvider, LANGUAGE_KEY } from "@/lib/i18n/LocaleProvider";
import { PremiumFloatingNav } from "@/components/premium/PremiumFloatingNav";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SupplierDashboard from "./SupplierDashboard";

vi.mock("@/lib/showcase", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/showcase")>()),
  isShowcase: () => true,
}));
vi.mock("@/store/AppStore", () => ({ useApp: () => ({ user: { name: "אלמוג" }, logout: vi.fn() }) }));
vi.mock("@/components/layout/MobileShell", () => ({ MobileShell: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock("@/components/layout/BottomNav", () => ({ BottomNav: () => null }));
vi.mock("@/components/OnboardingFlow", () => ({ HelpButton: () => null }));

afterEach(() => { cleanup(); localStorage.removeItem(LANGUAGE_KEY); });
function LocationProbe() { return <output data-testid="pathname">{useLocation().pathname}</output>; }
function showDashboard(language: "he" | "en" | "ar" = "he") {
  localStorage.setItem(LANGUAGE_KEY, language);
  return render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><LocaleProvider><MemoryRouter initialEntries={["/supplier"]}><Routes>
    <Route path="/supplier" element={<SupplierDashboard/>}/>
    <Route path="*" element={<LocationProbe/>}/>
  </Routes></MemoryRouter></LocaleProvider></QueryClientProvider>);
}

describe("approved supplier dashboard", () => {
  it("prioritizes pending work, preserves demo totals, and shows the leading offer", async () => {
    showDashboard();
    const action = await screen.findByRole("heading", { name: "ממתין לטיפול" });
    const management = screen.getByRole("heading", { name: "ניהול העסק" });
    expect(action.compareDocumentPosition(management) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: "לידים חדשים 4" })).toBeVisible();
    expect(screen.getByRole("button", { name: "לקוחות ללא מענה 2" })).toBeVisible();
    expect(screen.getByRole("button", { name: "הצעות לקראת סיום 1" })).toBeVisible();
    expect(screen.getByRole("button", { name: "הצעות בטיוטה 1" })).toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByText("₪31,500")).toBeVisible();
    expect(screen.getByText("₪1,071,000")).toBeVisible();
  }, 20000);

  it.each([
    ["טפל בלידים", "/supplier/leads"],
    ["יצירת הצעה חדשה", "/supplier/offers/new"],
    ["עריכת דף העסק", "/supplier/profile/edit"],
    ["דף ציבורי", "/suppliers/showcase-supplier-1"],
    ["פניות מלקוחות", "/supplier/leads"],
    ["ביקושים פתוחים", "/supplier/demand-inbox"],
    ["הצעות ופרסום", "/supplier/offers"],
    ["פיקדונות", "/supplier/deposits"],
    ["לנתונים המלאים", "/supplier/analytics"],
    ["ניהול הצעה", "/supplier/offers/showcase-deal-kitchen/edit"],
    ["התראות", "/settings/notifications"],
    ["תמיכה", "/support"],
    ["חשבון", "/supplier/account"],
    ["מימוש שובר", "/supplier/scan"],
  ])("routes %s to %s", async (label, path) => {
    showDashboard();
    fireEvent.click(await screen.findByRole("button", { name: label }));
    await waitFor(() => expect(screen.getByTestId("pathname")).toHaveTextContent(path));
  });

  it("translates dashboard UI and flips layout to LTR", async () => {
    const { container } = showDashboard("en");
    expect(await screen.findByRole("heading", { name: "Needs attention" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Create a new offer" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Manage business" })).toBeVisible();
    expect(container.querySelector(".gb-supplier-home")).toHaveAttribute("dir", "ltr");
  });

  it("portals the supplier dock outside scrolling content and highlights exactly one tab", () => {
    const { container } = render(<MemoryRouter initialEntries={["/supplier"]}>
      <div style={{ transform: "translateY(0)" }}><PremiumFloatingNav supplierDock items={[
        {to:"/supplier",label:"בית",icon:Home},{to:"/supplier/leads",label:"לידים",icon:Users}
      ]}/></div>
    </MemoryRouter>);
    const dock = screen.getByRole("navigation");
    expect(dock.parentElement).toBe(document.body);
    expect(container.contains(dock)).toBe(false);
    expect(dock).toHaveClass("gb-dock--supplier");
    expect(screen.getByRole("link", { name: "בית" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "לידים" })).not.toHaveAttribute("aria-current");
  });
});
