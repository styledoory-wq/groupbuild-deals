import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.rpc } }));
import { acceptSupplierTerms, SUPPLIER_TERMS_VERSION } from "./supplierTerms";

describe("supplier terms confirmation", () => {
  beforeEach(() => vi.clearAllMocks());
  it("accepts only explicit server confirmation", async () => {
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    await expect(acceptSupplierTerms()).resolves.toBeUndefined();
    expect(mocks.rpc).toHaveBeenCalledWith("accept_supplier_terms",
      expect.objectContaining({ _version: SUPPLIER_TERMS_VERSION }));
  });
  it.each([false, null])("does not report acceptance when the server returns %s", async data => {
    mocks.rpc.mockResolvedValue({ data, error: null });
    await expect(acceptSupplierTerms()).rejects.toThrow("לא התקבל אישור");
  });
  it("reports server errors", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error("server error") });
    await expect(acceptSupplierTerms()).rejects.toThrow("server error");
  });
});
