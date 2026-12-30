import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
vi.mock("@/store/AppStore", () => ({ useApp: () => ({ user: { id: "owner" } }) }));
vi.mock("@/lib/projectClient", () => ({
  useProjectMembers: () => ({
    members: [
      { id: "owner", user_id: "owner", full_name: "דניאל כהן", email: "daniel1996@example.com", role: "owner" },
      { id: "partner", user_id: "partner", full_name: "נועה אפרת כהן", role: "partner" },
    ],
    loading: false, error: null, refetch: vi.fn(),
  }),
  useMyProjectRole: () => "owner",
  createInvitation: async () => ({ token: "fixture" }),
  inviteLinkFor: () => "https://example.com/join/fixture",
  removeMember: vi.fn(),
}));
vi.mock("@/components/ui/confirm-dialog", () => ({ useConfirm: () => async () => false }));
import { ProjectMembersCard } from "./ProjectMembersCard";

describe("Project members typography", () => {
  it("isolates names and LTR email, allows wrapping, and retains invitation flow", async () => {
    render(<ProjectMembersCard projectId="fixture" />);
    fireEvent.click(screen.getByRole("button", { name: /חברי הפרויקט/ }));
    const name = screen.getByText("נועה אפרת כהן");
    expect(name.tagName).toBe("BDI");
    expect(name.getAttribute("dir")).toBe("auto");
    const email = screen.getByText("daniel1996@example.com");
    expect(email.getAttribute("dir")).toBe("ltr");
    expect(email.parentElement?.classList.contains("truncate")).toBe(false);
    expect(email.closest(".gb-project-members-sheet")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "צור קישור הזמנה" }));
    expect(await screen.findByText("https://example.com/join/fixture")).toBeTruthy();
  });
});
