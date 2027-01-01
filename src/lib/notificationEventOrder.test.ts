import { describe, expect, it } from "vitest";
import { notificationEventGroups } from "./notificationEventOrder";

describe("notification settings event order", () => {
  it("puts supplier leads and inquiries first, then account updates", () => {
    expect(notificationEventGroups(true).flatMap(g => g.ids)).toEqual(["lead", "demand", "deal", "deposit", "approval", "system"]);
  });
  it("puts resident offers and vouchers first, omitting supplier-only events", () => {
    expect(notificationEventGroups(false).flatMap(g => g.ids)).toEqual(["offer", "voucher", "deal", "deposit", "approval", "system"]);
  });
});
