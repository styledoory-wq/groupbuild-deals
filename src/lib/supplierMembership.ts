import { Capacitor } from "@capacitor/core";
import { APP_MODE, type AppMode } from "@/config/appMode";
import type { SupplierPlanId } from "@/lib/supplierPlans";

export function canShowSupplierPricing(mode: AppMode, native: boolean): boolean {
  return mode === "web" && !native;
}
// Conservative release policy for native builds. Not an indication of Apple approval.
export const SHOW_SUPPLIER_PRICING = canShowSupplierPricing(APP_MODE, Capacitor.isNativePlatform());

export type MembershipStatus =
  | { state: "prelaunch" | "unavailable"; plan: null }
  | { state: "free"; plan: "free" }
  | { state: "trial" | "active"; plan: Exclude<SupplierPlanId,"free">; source: "launch_trial" | "web" | "apple"; ends_at: string };

export function parseMembershipStatus(value: unknown): MembershipStatus {
  if (!value || typeof value !== "object") throw new Error("Invalid membership status");
  const v = value as Record<string, unknown>;
  if ((v.state === "prelaunch" || v.state === "unavailable") && v.plan === null) return {state:v.state,plan:null};
  if (v.state === "free" && v.plan === "free") return {state:"free",plan:"free"};
  if ((v.state === "trial" || v.state === "active") && (v.plan === "business" || v.plan === "premium")
    && (v.source === "launch_trial" || v.source === "web" || v.source === "apple")
    && (v.state === "trial" ? v.source === "launch_trial" && v.plan === "premium" : v.source !== "launch_trial")
    && typeof v.ends_at === "string" && Number.isFinite(Date.parse(v.ends_at))) {
    return {state:v.state,plan:v.plan,source:v.source,ends_at:v.ends_at};
  }
  throw new Error("Invalid membership status");
}
