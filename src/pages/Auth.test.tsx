import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import Auth from "./Auth";
import { LandingPhotoHeader } from "@/components/marketing/LandingPhotoHeader";

vi.mock("@/store/AppStore", () => ({ useApp: () => ({ setUser: vi.fn(), projects: [] }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));
afterEach(cleanup);

function LocationProbe() { return <span data-testid="auth-location">{useLocation().search}</span>; }
function showAuth(url: string, role: "resident" | "supplier" = "resident") {
  return render(<QueryClientProvider client={new QueryClient()}><HelmetProvider><MemoryRouter initialEntries={[url]}><Auth lockedRole={role}/><LocationProbe/></MemoryRouter></HelmetProvider></QueryClientProvider>);
}

describe("visible auth mode choice", () => {
  it("opens sign-in from the combined landing link and exposes sign-up above the form", () => {
    const intent = vi.fn();
    render(<QueryClientProvider client={new QueryClient()}><HelmetProvider><MemoryRouter initialEntries={["/residents"]}><Routes>
      <Route path="/residents" element={<LandingPhotoHeader signedIn={false} role="resident" onIntent={intent}/>}/>
      <Route path="/auth/resident" element={<Auth lockedRole="resident"/>}/>
    </Routes></MemoryRouter></HelmetProvider></QueryClientProvider>);
    fireEvent.click(screen.getByRole("link", { name: "הרשמה / התחברות" }));
    expect(intent).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "התחברות" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "הרשמה" })).toBeVisible();
    expect(screen.queryByPlaceholderText("שם מלא")).toBeNull();
    const group = screen.getByRole("group", { name: "הרשמה / התחברות" });
    const email = screen.getByPlaceholderText("כתובת מייל");
    expect(group.compareDocumentPosition(email) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("preserves referral and return parameters and entered details when switching modes", () => {
    showAuth("/auth/resident?mode=signup&returnUrl=%2Fresident%2Fdeals");
    expect(screen.getByRole("button", { name: "הרשמה" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.change(screen.getByPlaceholderText("שם מלא"), { target: { value: "דייר בדיקה" } });
    fireEvent.click(screen.getByRole("button", { name: "התחברות" }));
    expect(screen.queryByPlaceholderText("שם מלא")).toBeNull();
    expect(screen.getByTestId("auth-location")).toHaveTextContent("returnUrl=%2Fresident%2Fdeals");
    fireEvent.click(screen.getByRole("button", { name: "הרשמה" }));
    expect(screen.getByPlaceholderText("שם מלא")).toHaveValue("דייר בדיקה");
  });

  it("keeps explicit supplier signup links and the supplier role", () => {
    showAuth("/auth/supplier?mode=signup&ref=DEMO", "supplier");
    expect(screen.getByPlaceholderText("שם העסק")).toBeVisible();
    expect(screen.queryByPlaceholderText("עיר")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "התחברות" }));
    expect(screen.getByTestId("auth-location")).toHaveTextContent("ref=DEMO");
    expect(screen.getByRole("button", { name: "התחברות" })).toHaveAttribute("aria-pressed", "true");
  });
});
