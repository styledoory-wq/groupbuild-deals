import { loadCategoryProjectStages } from "@/lib/supplierCatalog";
import { prefetchDealsListTab } from "@/lib/dealsListCache";

/** Warm only the two shared, commonly visited lists. Supplier details and
 * geography are loaded on demand, rather than competing with first paint. */
export async function prefetchResidentTabs(cancelled: () => boolean = () => false) {
  if (cancelled()) return;
  try { await loadCategoryProjectStages(); } catch { /* the foreground screen can retry */ }
  if (cancelled()) return;
  prefetchDealsListTab();
}
