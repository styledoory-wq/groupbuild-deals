import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const result = vi.fn();
  const chain = {
    select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn(), maybeSingle: result,
  };
  chain.select.mockReturnValue(chain);
  chain.eq.mockReturnValue(chain);
  chain.order.mockReturnValue(chain);
  chain.limit.mockReturnValue(chain);
  return { chain, result, from: vi.fn(() => chain), rpc: vi.fn() };
});
vi.mock("@/integrations/supabase/client", () => ({supabase: {from: mocks.from, rpc: mocks.rpc}}));
import { resolveSupplierForUser } from "./supplierAuth";

describe("supplier ownership resolution", () => {
  beforeEach(() => vi.clearAllMocks());
  it("loads only the requested user's linked supplier", async () => {
    mocks.result.mockResolvedValue({ data: { id: "supplier-a" }, error: null });
    expect(await resolveSupplierForUser("owner-a", "contact@example.invalid")).toEqual({id: "supplier-a"});
    expect(mocks.chain.eq).toHaveBeenCalledWith("user_id", "owner-a");
    expect(mocks.from).toHaveBeenCalledTimes(1);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("never claims an unlinked or other user's supplier based on email", async () => {
    mocks.result.mockResolvedValue({data:null,error:null});
    expect(await resolveSupplierForUser("owner-b","contact@example.invalid")).toBeNull();
    expect(mocks.from).toHaveBeenCalledTimes(1);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("preserves the distinction between failed loading and no profile", async () => {
    const error = new Error("network failure");
    mocks.result.mockResolvedValue({data:null,error});
    await expect(resolveSupplierForUser("owner-a")).rejects.toThrow("network failure");
  });
});
