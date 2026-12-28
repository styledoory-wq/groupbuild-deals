import { translate } from "@/lib/i18n/LocaleProvider";
import { supabase } from "@/integrations/supabase/client";
import { cachedQuery, getCachedValue, peekCachedValue } from "@/lib/clientCache";
import type { Category } from "@/types";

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

/**
 * Instant local filter over already-loaded categories (AppStore).
 * Used to paint results before the RPC returns.
 */
export function localCatalogSearch(categories: Category[], term: string): CatalogSearchHit[] {
  const q = term.trim().toLowerCase();
  if (!q || !categories.length) return [];
  const byId = new Map(categories.map((c) => [c.id, c]));
  return categories
    .filter((c) => [c.name, translate("en", c.name), translate("ar", c.name)].some(name => name.toLowerCase().includes(q)))
    .map((c) => {
      const parent = c.parentId ? byId.get(c.parentId) : null;
      const starts = [c.name, translate("en", c.name), translate("ar", c.name)].some(name => name.toLowerCase().startsWith(q));
      return {
        id: c.id,
        name: c.name,
        icon: c.icon ?? null,
        level: c.level ?? 2,
        parent_id: c.parentId,
        path: parent?.name ?? null,
        supplier_count: 0,
        score: starts ? 2 : 1,
      } satisfies CatalogSearchHit;
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "he"))
    .slice(0, 24);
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
