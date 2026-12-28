// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Gateway from "./Gateway";

const auth = vi.hoisted(() => ({ state: {
  user: null as null | { email: string; role: string },
  authReady: false,
  identityReady: false,
  needsOnboarding: false,
} }));
vi.mock("@/store/AppStore", () => ({ useApp: () => auth.state }));
vi.mock("@/lib/i18n/LocaleProvider", () => ({ useLocale: () => ({ t: (s: string) => s, dir: "rtl", language: "he" }) }));
vi.mock("@/components/LanguageSelect", () => ({ LanguageSelect: () => null }));
vi.mock("@/components/public/GlobalSearchBar", () => ({ GlobalSearchBar: () => null }));
vi.mock("@/components/seo/Seo", () => ({ Seo: () => null }));
vi.mock("@/components/BrandLogo", () => ({ BrandMark: () => null }));
vi.mock("@/lib/auth", () => ({ isAdminEmail: () => false }));

function entry() {
  return <MemoryRouter><Routes><Route path="/" element={<Gateway />} /><Route path="/resident" element={<h1>Resident destination</h1>} /><Route path="/supplier" element={<h1>Supplier destination</h1>} /><Route path="/onboarding" element={<h1>Onboarding destination</h1>} /></Routes></MemoryRouter>;
}
afterEach(() => { cleanup(); auth.state = { user:null, authReady:false, identityReady:false, needsOnboarding:false }; });
describe("cold launch gateway", () => {
  it("never shows the chooser while checking a session", () => {
    const view = render(entry());
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.queryByText("אני ספק")).toBeNull();
    auth.state = { ...auth.state, authReady:true, identityReady:true };
    view.rerender(entry());
    expect(screen.getByText("אני ספק")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });
  it("waits for resolved role instead of briefly opening the wrong workspace", async () => {
    auth.state = { ...auth.state, authReady:true, user:{email:"customer@example.com",role:"resident"} };
    const view = render(entry());
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.queryByText("Resident destination")).toBeNull();
    auth.state = { ...auth.state, identityReady:true, user:{email:"customer@example.com",role:"supplier"} };
    view.rerender(entry());
    expect(await screen.findByText("Supplier destination")).toBeTruthy();
    expect(screen.queryByText("Resident destination")).toBeNull();
  });
  it("routes onboarding directly without showing the chooser", async () => {
    auth.state = { user:{email:"customer@example.com",role:"resident"},authReady:true,identityReady:true,needsOnboarding:true };
    render(entry());
    expect(await screen.findByText("Onboarding destination")).toBeTruthy();
    expect(screen.queryByText("אני ספק")).toBeNull();
  });
});
