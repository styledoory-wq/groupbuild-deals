import { supabase } from "@/integrations/supabase/client";
import { cachedQuery, getCachedValue, peekCachedValue } from "@/lib/clientCache";

export type CatalogSearchHit = {
  id: string;
  name: string;
  icon: string | null;
  level: number;
  parent_id: string | null;
  path: string | null;
  supplier_count: number;
  score: number;
};

const TTL = 3 * 60_000;

function cacheKey(term: string) {
  return `search_catalog:${term.trim().toLowerCase()}`;
}

/** Instant hit from memory (fresh or stale) — used to paint while revalidating. */
export function peekCatalogSearch(term: string): CatalogSearchHit[] | null {
  const key = cacheKey(term);
  return getCachedValue<CatalogSearchHit[]>(key, TTL) ?? peekCachedValue<CatalogSearchHit[]>(key);
}

/** Cached catalog RPC — shared by Search + CategoriesList. */
export function searchCatalog(term: string): Promise<CatalogSearchHit[]> {
  const q = term.trim();
  if (!q) return Promise.resolve([]);
  return cachedQuery(cacheKey(q), async () => {
    const { data, error } = await supabase.rpc("search_catalog", { _q: q });
    if (error) throw error;
    return (data ?? []) as CatalogSearchHit[];
  }, TTL);
}
