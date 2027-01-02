export type SupplierPlanId = "free" | "business" | "premium";

/** Proposed pricing only. Never use these values or user metadata for authorization or billing. */
export const SUPPLIER_PLANS = [
  { id: "free", name: "חינם", description: "מתחילים בלי התחייבות", monthly: 0, commission: 5, benefits: ["פרופיל עסקי וקבלת לידים", "הצעה פעילה אחת", "כלי שיווק ונתונים בסיסיים"] },
  { id: "business", name: "עסקי", description: "לעסקים שרוצים לגדול", monthly: 99, commission: 3, benefits: ["עד 5 הצעות פעילות", "כלי שיווק וחשיפה מורחבים", "התראות ביקושים ונתוני ביצועים"] },
  { id: "premium", name: "פרימיום", description: "לעסקים עם פעילות גבוהה", monthly: 249, commission: 1, benefits: ["הצעות ללא הגבלה בשימוש סביר", "קידום וחשיפה מוגברים", "כלי AI, נתונים מתקדמים ותמיכה מועדפת"] },
] as const;

export const PLAN_PREFERENCE_KEY = "groupbuild_supplier_plan_preference";

export function normalizeSupplierPlan(value: unknown): SupplierPlanId {
  return value === "business" || value === "premium" ? value : "free";
}

export function estimateSupplierPlans(volume: number) {
  const safe = Number.isFinite(volume) ? Math.min(Math.max(volume, 0), 1_000_000_000) : 0;
  return SUPPLIER_PLANS.map(plan => {
    const successFee = Math.round(safe * plan.commission) / 100;
    const cost = Math.round((plan.monthly + successFee) * 100) / 100;
    return { ...plan, successFee, cost, remaining: Math.round((safe - cost) * 100) / 100 };
  });
}
