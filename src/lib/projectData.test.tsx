import { type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor, act } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useProjectData, type ProjectRow } from "./projectData";
import { summarizeProject } from "./projectStore";

const mocks = vi.hoisted(() => ({
  from: vi.fn(), getUser: vi.fn(), channel: vi.fn(), removeChannel: vi.fn(),
  ensure: vi.fn(), getActive: vi.fn(), update: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { ...mocks, auth: { getUser: mocks.getUser } } }));
vi.mock("@/lib/projectClient", () => ({
  ensureMyProjectId: mocks.ensure, getActiveProjectId: mocks.getActive,
}));
const row = (id: string): ProjectRow => ({
  project_id: id, info: { name: id }, budget: [], budget_total: 100,
  schedule: {}, tasks: {}, progress: {}, current_idx: 0,
  updated_at: "2026-01-01T00:00:00Z", updated_by: null,
});
function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}
let currentUser = "a";
let role = "owner";
let readError = false;
let embedded = false;
let writeResult: { data: ProjectRow | null; error: null };
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  currentUser = "a"; role = "owner"; readError = false; embedded = false;
  writeResult = { data: row("p-a"), error: null };
  mocks.getUser.mockImplementation(async () => ({ data: { user: { id: currentUser } }, error: null }));
  mocks.channel.mockImplementation(() => { const ch = { on: vi.fn(), subscribe: vi.fn() }; ch.on.mockReturnValue(ch); ch.subscribe.mockReturnValue(ch); return ch; });
  mocks.from.mockImplementation((table: string) => {
    const q = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), single: vi.fn(), update: mocks.update, maybeSingle: vi.fn() };
    let id = "";
    q.select.mockReturnValue(q);
    q.eq.mockImplementation((key, value) => { if (key === "project_id" || key === "user_id") id = value; return q; });
    q.order.mockImplementation(async () => ({ data: [{ project_id: "p-" + id, role, ...(embedded ? { user_projects: { user_project_data: row("p-" + id) } } : {}) }], error: null }));
    q.single.mockImplementation(async () => readError ? { data: null, error: new Error("offline") } : { data: row(id), error: null });
    q.maybeSingle.mockImplementation(async () => writeResult);
    mocks.update.mockReturnValue(q);
    expect(["user_project_members", "user_project_data"]).toContain(table);
    return q;
  });
});
describe("authorized project snapshots", () => {
  it("never reads or uploads legacy local data and isolates account switches", async () => {
    localStorage.setItem("gb:pm:info", '{"name":"previous private project"}');
    const { result, rerender } = renderHook(({ uid }) => useProjectData(uid, true), { initialProps: { uid: "a" }, wrapper: wrapper() });
    await waitFor(() => expect(result.current.row?.project_id).toBe("p-a"));
    currentUser = "b";
    rerender({ uid: "b" });
    expect(result.current.row).toBeUndefined();
    await waitFor(() => expect(result.current.row?.project_id).toBe("p-b"));
    expect(mocks.update).not.toHaveBeenCalled();
    expect(localStorage.getItem("gb:pm:info")).toContain("previous private project");
  });
  it("loads membership and project together and reuses an authorized snapshot on route entry", async () => {
    embedded = true;
    const wrap = wrapper();
    const home = renderHook(() => useProjectData("a"), { wrapper: wrap });
    await waitFor(() => expect(home.result.current.row?.project_id).toBe("p-a"));
    expect(mocks.from).not.toHaveBeenCalledWith("user_project_data");
    home.unmount();
    const editor = renderHook(() => useProjectData("a", true), { wrapper: wrap });
    expect(editor.result.current.row?.project_id).toBe("p-a");
    expect(editor.result.current.isPending).toBe(false);
    editor.unmount();
    const reopened = renderHook(() => useProjectData("a"), { wrapper: wrap });
    expect(reopened.result.current.row?.project_id).toBe("p-a");
    expect(reopened.result.current.isPending).toBe(false);
  });
  it("does not write on failed initial read", async () => {
    readError = true;
    const { result } = renderHook(() => useProjectData("a", true), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    await expect(result.current.save({ budget_total: 200 })).rejects.toThrow("project_edit_denied");
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("denies viewer writes before calling the database", async () => {
    role = "viewer";
    const { result } = renderHook(() => useProjectData("a", true), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.role).toBe("viewer"));
    await expect(result.current.save({ budget_total: 200 })).rejects.toThrow("project_edit_denied");
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("does not treat a stale revision or zero affected rows as success", async () => {
    writeResult = { data: null, error: null };
    const { result } = renderHook(() => useProjectData("a", true), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.row).toBeDefined());
    await act(async () => { await expect(result.current.save({ budget_total: 200 }, "older")).rejects.toThrow("project_edit_conflict"); });
    expect(mocks.update).toHaveBeenCalledWith({ budget_total: 200 });
  });
  it("updates only the requested fields, verifies identity and reports the confirmed result", async () => {
    writeResult = { data: { ...row("p-a"), budget_total: 200 }, error: null };
    const { result } = renderHook(() => useProjectData("a", true), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.row).toBeDefined());
    await act(async () => { expect((await result.current.save({ budget_total: 200 })).budget_total).toBe(200); });
    currentUser = "b";
    await expect(result.current.save({ budget_total: 500 })).rejects.toThrow("project_edit_denied");
    expect(mocks.update).toHaveBeenCalledTimes(1);
  });
  it("summarizes budget and progress from the same confirmed row", () => {
    const summary = summarizeProject({ ...row("p-a"), budget_total: 500, budget: [{ id: "x", label: "work", actual: 300, planned: 500 }], progress: { tasksDone: 3, tasksTotal: 10, stageIdx: 1 } });
    expect(summary).toMatchObject({ budgetUsed: 300, budgetTotal: 500, progressPct: 30, stageIdx: 1 });
    expect(summarizeProject(null).hasProject).toBe(false);
  });
});
