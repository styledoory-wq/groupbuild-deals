import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SupplierLeads from "./SupplierLeads";

const { changeStatus, readTable, identity, extra } = vi.hoisted(() => ({ changeStatus: vi.fn(), readTable: vi.fn(), extra: vi.fn(), identity: {id:"user-1", email:"test@example.test"} }));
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
      const chain = { select: () => chain, eq: () => chain, in: () => chain, order: () => chain,
        update: (value: unknown) => { changeStatus(value); return chain; },
        single: async () => ({ data: { id: "direct-1" }, error: null }),
        then: (resolve: (data: unknown) => void) => Promise.resolve(table === "supplier_inquiries" ? {data:result,error:null} : extra(table) ?? {data:result,error:null}).then(resolve) };
      return chain;
    },
  },
}));
afterEach(() => { cleanup(); changeStatus.mockClear(); readTable.mockClear(); extra.mockReset(); identity.id = "user-1"; });
function showLeads(client = new QueryClient({defaultOptions:{queries:{retry:false}}})) {
  return render(<QueryClientProvider client={client}><MemoryRouter><SupplierLeads/></MemoryRouter></QueryClientProvider>);
}

describe("supplier direct inquiries", () => {
  it("shows leads while secondary profile data is still pending", async () => {
    extra.mockImplementation((table: string) => {
      if (table === "deals") return { data: [{id:"deal-1", title:"הצעה"}], error:null };
      if (table === "deal_interests") return { data: [{id:"lead-1", user_id:"resident-1", deal_id:"deal-1", status:"interested", full_name:"לקוח מהצעה", created_at:"2026-12-30T10:00:00Z"}], error:null };
      if (table === "profiles") return new Promise(() => {});
    });
    const client = new QueryClient();
    showLeads(client);
    expect(await screen.findByText("לקוח מהצעה")).toBeVisible();
    expect(await screen.findByRole("heading", {name:"לקוח בדיקה"})).toBeVisible();
    await waitFor(() => expect(client.getQueryState(["supplier-workspace","user-1","lead-profiles",["resident-1"]])?.status).toBe("pending"));
  });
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
