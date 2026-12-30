import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), createSignedUrls: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: mocks.rpc, storage: { from: () => ({ createSignedUrls: mocks.createSignedUrls }) } },
}));
import { fetchProjectMemberDirectory } from "./projectClient";
const member = { id: "m", project_id: "p", user_id: "u", role: "partner", joined_at: "2026-12-30", full_name: "Test Partner", email: null, avatar_url: "u/avatar.webp" };
beforeEach(() => vi.resetAllMocks());
describe("project member directory", () => {
  it("loads partner name and a short-lived signed avatar without email", async () => {
    mocks.rpc.mockResolvedValue({data: [member], error: null});
    mocks.createSignedUrls.mockResolvedValue({data: [{path: member.avatar_url, signedUrl: "https://example.test/signed"}]});
    const [result] = await fetchProjectMemberDirectory("p");
    expect(mocks.rpc).toHaveBeenCalledWith("get_project_member_directory", {p_project_id:"p"});
    expect(mocks.createSignedUrls).toHaveBeenCalledWith([member.avatar_url], 300);
    expect(result).toMatchObject({full_name:"Test Partner", avatarUrl:"https://example.test/signed", email:undefined, role:"partner"});
  });
  it("keeps the member visible if avatar signing fails", async () => {
    mocks.rpc.mockResolvedValue({data: [member], error: null});
    mocks.createSignedUrls.mockRejectedValue(new Error("unavailable"));
    const [result] = await fetchProjectMemberDirectory("p");
    expect(result.full_name).toBe("Test Partner");
    expect(result.avatarUrl).toBeUndefined();
  });
  it("does not sign absent avatars, and reports directory errors", async () => {
    mocks.rpc.mockResolvedValueOnce({data:[{...member, avatar_url:null}],error:null}).mockResolvedValueOnce({error:new Error("denied")});
    expect((await fetchProjectMemberDirectory("p"))[0].avatarUrl).toBeUndefined();
    expect(mocks.createSignedUrls).not.toHaveBeenCalled();
    await expect(fetchProjectMemberDirectory("p")).rejects.toThrow("denied");
  });
});
