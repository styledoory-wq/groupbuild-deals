import { prefetchDealsListTab } from "@/lib/dealsListCache";
import { loadCategoryProjectStages, prefetchSupplierCatalog } from "@/lib/supplierCatalog";

/** Warm shared caches once, after the initial screen has rendered. */
export function prefetchResidentTabs() {
  prefetchSupplierCatalog();
  void loadCategoryProjectStages().catch(() => {});
  prefetchDealsListTab();
}
