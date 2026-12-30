import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider, onlineManager } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import SupplierDashboard from "./SupplierDashboard";
import SupplierLeads from "./SupplierLeads";

const { resolveIdentity, readTable } = vi.hoisted(() => ({
  resolveIdentity: vi.fn(),
  readTable: vi.fn(),
}));
vi.mock("@/store/AppStore", () => ({ useApp: () => ({ user: { id: "owner", name: "Test", email: "owner@example.test" } }) }));
vi.mock("@/lib/showcase", async original => ({ ...(await original<typeof import("@/lib/showcase")>()), isShowcase: () => false }));
vi.mock("@/lib/supplierAuth", () => ({ resolveSupplierForUser: resolveIdentity }));
vi.mock("@/lib/supplierCompleteness", () => ({ loadSupplierCompletenessForUser: () => new Promise(() => {}) }));
vi.mock("@/components/layout/MobileShell", () => ({ MobileShell: ({children}: {children: ReactNode}) => <div>{children}</div> }));
vi.mock("@/components/layout/BottomNav", () => ({ BottomNav: () => null }));
vi.mock("@/components/OnboardingFlow", () => ({ HelpButton: () => null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (table: string) => {
    const chain = { select: () => chain, eq: () => chain, in: () => chain, order: () => chain, limit: () => chain,
      then: (resolve: (value: unknown) => void) => Promise.resolve(readTable(table)).then(resolve) };
    return chain;
  } }
}));
const clients: QueryClient[] = [];
afterEach(() => {
  cleanup(); clients.forEach(c => c.clear()); clients.length = 0;
  onlineManager.setOnline(true); readTable.mockReset(); resolveIdentity.mockReset();
});
function show(Component: () => JSX.Element, client = new QueryClient()) {
  clients.push(client);
  return render(<QueryClientProvider client={client}><LocaleProvider><MemoryRouter><Component/></MemoryRouter></LocaleProvider></QueryClientProvider>);
}
const supplier = { id: "supplier-id", business_name: "עסק בדיקה", approval_status: "approved", is_active: true };
describe("supplier network recovery", () => {
  it("renders management after identity even while all metrics remain pending", async () => {
    resolveIdentity.mockResolvedValue(supplier);
    readTable.mockImplementation(() => new Promise(() => {}));
    const client = new QueryClient();
    show(SupplierDashboard, client);
    expect(await screen.findByRole("button", {name:"עריכת דף העסק"})).toBeVisible();
    expect(screen.queryByText("הכול מעודכן")).not.toBeInTheDocument();
    expect(screen.getByText("ביצועי השבוע")).toBeVisible();
    expect(client.getQueryState(["supplier-workspace","owner","dashboard"])?.status).toBe("pending");
  });
  it("does not hold dashboard metrics behind profile completeness", async () => {
    resolveIdentity.mockResolvedValue(supplier);
    readTable.mockResolvedValue({ data: [], count: 0, error: null });
    const client = new QueryClient();
    show(SupplierDashboard, client);
    await waitFor(() => expect(client.getQueryState(["supplier-workspace","owner","dashboard"])?.status).toBe("success"));
    expect(client.getQueryState(["supplier-workspace","owner","completeness"])?.status).toBe("pending");
  });
  it("attempts a bounded request even when the browser reports offline instead of pausing forever", async () => {
    onlineManager.setOnline(false);
    resolveIdentity.mockRejectedValue(new Error("network error"));
    show(SupplierLeads);
    expect(await screen.findByRole("button", {name:"נסה שוב"})).toBeVisible();
    expect(resolveIdentity).toHaveBeenCalledTimes(1);
  });
  it("shares a single identity request across home and leads", async () => {
    resolveIdentity.mockResolvedValue(supplier);
    readTable.mockResolvedValue({ data: [], count: 0, error: null });
    const client = new QueryClient();
    const first = show(SupplierDashboard, client);
    expect(await screen.findByRole("button", {name:"עריכת דף העסק"})).toBeVisible();
    first.unmount();
    show(SupplierLeads, client);
    expect(await screen.findByText("עוד אין לידים")).toBeVisible();
    expect(resolveIdentity).toHaveBeenCalledTimes(1);
  });
});
