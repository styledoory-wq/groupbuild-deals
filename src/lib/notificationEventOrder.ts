/** UI ordering only. Hidden role-inappropriate preferences are preserved on save. */
export type NotificationEventId =
  | "lead" | "demand" | "offer" | "voucher" | "deal" | "deposit" | "approval" | "system";

export function notificationEventGroups(isSupplier: boolean): { title: string; ids: NotificationEventId[] }[] {
  return [
    {
      title: isSupplier ? "פעילות עסקית" : "פעילות ורכישות",
      ids: isSupplier ? ["lead", "demand", "deal", "deposit"] : ["offer", "voucher", "deal", "deposit"],
    },
    { title: "חשבון ומערכת", ids: ["approval", "system"] },
  ];
}
