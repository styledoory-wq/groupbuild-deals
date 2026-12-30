import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { RequireRole, RequireAuth } from "./guards";

const state = vi.hoisted(() => ({
  value: { user: { id: "supplier", email: "supplier@example.test", role: "resident" } as null | {id:string;email:string;role:string}, authReady:true, identityReady:false, identityError:false }
}));
vi.mock("@/store/AppStore", () => ({useApp: () => state.value}));
vi.mock("@/lib/showcase", () => ({isShowcase: () => false}));
vi.mock("@/lib/previewMode", () => ({getPreviewRole: () => null}));
vi.mock("@/components/StartupLoading", () => ({StartupLoading: () => <p>waiting for identity</p>}));
vi.mock("@/config/appMode", () => ({IS_RESIDENTS_BUILD:false, IS_SUPPLIERS_BUILD:false}));
afterEach(cleanup);
function show(authOnly = false) {
  return render(<MemoryRouter initialEntries={["/supplier/leads"]}><Routes>
    <Route path="/supplier/leads" element={authOnly ? <RequireAuth><p>supplier screen</p></RequireAuth> : <RequireRole role="supplier"><p>supplier screen</p></RequireRole>}/>
    <Route path="/resident" element={<p>resident home</p>}/>
    <Route path="/auth/resident" element={<p>resident login</p>}/>
    <Route path="/auth/supplier" element={<p>supplier login</p>}/>
  </Routes></MemoryRouter>);
}
it("waits for the verified role before redirecting a supplier", () => {
  state.value = {user:{id:"s",email:"supplier@example.test",role:"resident"},authReady:true,identityReady:false,identityError:false};
  show();
  expect(screen.getByText("waiting for identity")).toBeVisible();
  expect(screen.queryByText("resident home")).not.toBeInTheDocument();
});
it("does not redirect to a resident route after identity failure", () => {
  state.value = {user:{id:"s",email:"supplier@example.test",role:"resident"},authReady:true,identityReady:true,identityError:true};
  show();
  expect(screen.getByText("לא הצלחנו לאמת את החשבון")).toBeVisible();
  expect(screen.queryByText("resident home")).not.toBeInTheDocument();
});
it("redirects a signed-out supplier URL to the supplier login", () => {
  state.value = {user:null,authReady:true,identityReady:true,identityError:false};
  show(true);
  expect(screen.getByText("supplier login")).toBeVisible();
});
