import { supabase } from "@/integrations/supabase/client";
import { withTimeout } from "@/lib/safeAsync";
import { normalizeSupplierPlan, PLAN_PREFERENCE_KEY, type SupplierPlanId } from "./supplierPlans";

/** User-editable interest only; never an active subscription or entitlement. */
export async function saveSupplierPlanPreference(userId: string, plan: SupplierPlanId) {
  const { data, error } = await withTimeout(supabase.auth.getSession(), "בדיקת התחברות");
  if (error || data.session?.user.id !== userId) throw new Error("החיבור פג");
  if (normalizeSupplierPlan(data.session.user.user_metadata?.[PLAN_PREFERENCE_KEY]) === plan) return;
  const result = await withTimeout(supabase.auth.updateUser({ data: { [PLAN_PREFERENCE_KEY]: plan } }), "שמירת העדפת מסלול");
  if (result.error || result.data.user?.id !== userId) throw result.error ?? new Error("לא התקבל אישור שמירה");
}
