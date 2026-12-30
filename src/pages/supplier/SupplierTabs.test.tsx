import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import SupplierOffers, { supplierOffersOptions } from "./SupplierOffers";
import SupplierRevenue, { supplierRevenueOptions } from "./SupplierRevenue";
const { identity, response } = vi.hoisted(() => ({ identity: { id: "supplier-user", email: "test@example.test" }, response: vi.fn() }));
vi.mock("@/store/AppStore", () => ({ useApp: () => ({ user: identity }) }));
vi.mock("@/lib/showcase", async original => ({ ...(await original<typeof import("@/lib/showcase")>()), isShowcase: () => false }));
vi.mock("@/lib/supplierAuth", () => ({ resolveSupplierForUser: async () => ({ id: "supplier-id", approval_status: "approved" }) }));
vi.mock("@/components/layout/MobileShell", () => ({ MobileShell: ({children}: {children: ReactNode}) => <div>{children}</div> }));
vi.mock("@/components/layout/BottomNav", () => ({ BottomNav: () => null }));
vi.mock("@/components/deals/DealActionsMenu", () => ({ DealActionsMenu: () => null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (table: string) => {
    const chain = { select: () => chain, eq: () => chain, in: () => chain, order: () => chain, limit: () => chain,
      then: (resolve: (value: unknown) => void) => Promise.resolve(response(table)).then(resolve) };
    return chain;
  } }
}));
afterEach(() => { cleanup(); response.mockReset(); identity.id = "supplier-user"; });
function renderTab(Component: () => JSX.Element, client = new QueryClient()) {
  return render(<QueryClientProvider client={client}><MemoryRouter><Component/></MemoryRouter></QueryClientProvider>);
}
describe("supplier tab loading", () => {
  it("opens a preloaded tab immediately without waiting for a new network response", async () => {
    response.mockResolvedValue({ data: [], error: null });
    const client = new QueryClient();
    await client.prefetchQuery(supplierOffersOptions(identity.id, identity.email, client));
    await client.prefetchQuery(supplierRevenueOptions(identity.id, identity.email, client));
    response.mockImplementation(() => new Promise(() => {}));
    const first = renderTab(SupplierOffers, client);
    expect(screen.getByText("אין הצעות עדיין")).toBeVisible();
    first.unmount();
    renderTab(SupplierRevenue, client);
    expect(screen.getByText("סה״כ הכנסות")).toBeVisible();
  });
  it("keeps successful offers visible on re-entry even while refresh is waiting, isolated by account", async () => {
    response.mockResolvedValue({ data: [], error: null });
    const client = new QueryClient();
    const first = renderTab(SupplierOffers, client);
    expect(await screen.findByText("אין הצעות עדיין")).toBeVisible();
    first.unmount();
    response.mockImplementation(() => new Promise(() => {}));
    const second = renderTab(SupplierOffers, client);
    expect(screen.getByText("אין הצעות עדיין")).toBeVisible();
    second.unmount();
    identity.id = "other-user";
    renderTab(SupplierOffers, client);
    expect(screen.queryByText("אין הצעות עדיין")).not.toBeInTheDocument();
  });
  it("shows revenue errors instead of fake zero and allows a successful retry", async () => {
    response.mockResolvedValue({ data: null, error: new Error("network error") });
    renderTab(SupplierRevenue);
    const retry = await screen.findByRole("button", { name: "נסה שוב" });
    expect(screen.queryByText("סה״כ הכנסות")).not.toBeInTheDocument();
    response.mockResolvedValue({ data: [], error: null });
    fireEvent.click(retry);
    expect(await screen.findByText("סה״כ הכנסות")).toBeVisible();
  });
});
