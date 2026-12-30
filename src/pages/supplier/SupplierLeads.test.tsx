import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SupplierLeads from "./SupplierLeads";

const { changeStatus, readTable, identity } = vi.hoisted(() => ({ changeStatus: vi.fn(), readTable: vi.fn(), identity: {id:"user-1", email:"test@example.test"} }));
vi.mock("@/store/AppStore", () => ({useApp: () => ({ user: identity })}));
vi.mock("@/lib/showcase", async importOriginal => ({
  ...(await importOriginal<typeof import("@/lib/showcase")>()), isShowcase: () => false,
}));
vi.mock("@/lib/supplierAuth", () => ({ resolveSupplierForUser: async () => ({ id: "supplier-1", approval_status: "approved" }) }));
vi.mock("@/components/layout/MobileShell", () => ({ MobileShell: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock("@/components/layout/BottomNav", () => ({ BottomNav: () => null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: "user-1", email: "test@example.test" } } } }) },
    from: (table: string) => {
      readTable(table);
      const result = table === "supplier_inquiries" ? [{
        id: "direct-1", supplier_id: "supplier-1", full_name: "לקוח בדיקה", phone: "0501234567",
        email: null, city: "צפת", project_name: null, message: "בקשת הצעת מחיר לדלת", status: "new", created_at: "2026-12-30T10:00:00Z",
      }] : [];
      const chain = { select: () => chain, eq: () => chain, order: () => chain,
        update: (value: unknown) => { changeStatus(value); return chain; },
        single: async () => ({ data: { id: "direct-1" }, error: null }),
        then: (resolve: (data: unknown) => void) => resolve({ data: result, error: null }) };
      return chain;
    },
  },
}));
afterEach(() => { cleanup(); changeStatus.mockClear(); readTable.mockClear(); identity.id = "user-1"; });
function showLeads(client = new QueryClient({defaultOptions:{queries:{retry:false}}})) {
  return render(<QueryClientProvider client={client}><MemoryRouter><SupplierLeads/></MemoryRouter></QueryClientProvider>);
}

describe("supplier direct inquiries", () => {
  it("reuses fresh account data on tab return and never reuses it across accounts", async () => {
    const client = new QueryClient();
    const first = showLeads(client);
    expect(await screen.findByRole("heading", {name:"לקוח בדיקה"})).toBeVisible();
    first.unmount();
    const reads = readTable.mock.calls.length;
    const second = showLeads(client);
    expect(screen.getByRole("heading", {name:"לקוח בדיקה"})).toBeVisible();
    expect(readTable.mock.calls.length).toBe(reads);
    second.unmount();
    identity.id = "user-2";
    showLeads(client);
    expect(screen.queryByRole("heading", {name:"לקוח בדיקה"})).not.toBeInTheDocument();
    expect(await screen.findByRole("heading", {name:"לקוח בדיקה"})).toBeVisible();
    expect(readTable.mock.calls.length).toBeGreaterThan(reads);
  });
  it("shows direct inquiries even with no deals, filters them, and marks them answered", async () => {
    showLeads();
    expect(await screen.findByRole("heading", { name: "לקוח בדיקה" })).toBeVisible();
    expect(screen.getByText("בקשת הצעת מחיר לדלת")).toBeVisible();
    expect(screen.queryByText("עוד אין לידים")).not.toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("חיפוש שם, טלפון או הצעה"), { target: { value: "no match" } });
    expect(screen.queryByRole("heading", { name: "לקוח בדיקה" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("חיפוש שם, טלפון או הצעה"), { target: { value: "צפת" } });
    expect(screen.getByRole("heading", { name: "לקוח בדיקה" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "סמן שנענה" }));
    await waitFor(() => expect(changeStatus).toHaveBeenCalledWith({ status: "contacted" }));
    expect(await screen.findByRole("button", { name: "סגור פנייה" })).toBeVisible();
  });
});
