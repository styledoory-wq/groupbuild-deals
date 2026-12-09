import { supabase } from "@/integrations/supabase/client";
import { prefetchQuery } from "@/lib/clientCache";
import { prefetchDealsListTab } from "@/lib/dealsListCache";
import { prefetchSupplierCatalog, SUPPLIERS_LITE_KEY } from "@/lib/supplierCatalog";

type SupplierLite = {
  id: string;
  business_name: string;
  short_description: string | null;
  logo_url: string | null;
  categories: string[];
  service_areas: string[];
};

/** Warm caches for the most-used resident tabs so tab switches feel instant. */
export function prefetchResidentTabs() {
  // Shared supplier catalog (full + lite + areas) used by categories drill-down.
  prefetchSupplierCatalog();

  // Explicit lite key for CategoryStages / ProjectManagement counts.
  prefetchQuery<SupplierLite[]>(SUPPLIERS_LITE_KEY, async () => {
    const { data } = await supabase
      .from("suppliers")
      .select("id,business_name,short_description,logo_url,categories,service_areas")
      .eq("is_active", true)
      .eq("is_deleted", false)
      .in("approval_status", ["approved", "active"])
      .order("business_name");
    return (data as SupplierLite[]) ?? [];
  });

  // Deals tab — must match DealsList cache key + query shape exactly.
  prefetchDealsListTab();
}
