import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search as SearchIcon, Store, ChevronLeft } from "lucide-react";
import { BottomNav } from "@/components/layout/BottomNav";
import { BackHeader, SkeletonList, EmptyState } from "@/components/ds";
import { PremiumSearchField } from "@/components/premium";
import { supabase } from "@/integrations/supabase/client";
import { SupplierLogo } from "@/components/suppliers/SupplierLogo";
import { Seo } from "@/components/seo/Seo";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/ui/PullToRefreshIndicator";
import { premiumCategoryImage } from "@/lib/premiumStageIcons";
import { CatalogArtwork } from "@/components/premium/CatalogArtwork";
import { useApp } from "@/store/AppStore";
import { cachedQuery, getCachedValue } from "@/lib/clientCache";
import { localCatalogSearch, peekCatalogSearch, searchCatalog, type CatalogSearchHit } from "@/lib/searchCatalog";
import { isShowcase, SHOWCASE_SUPPLIERS_LIST, SHOWCASE_CATALOG, SHOWCASE_SEARCH_QUERY } from "@/lib/showcase";

type SupplierRow = {
  id: string;
  business_name: string;
  short_description: string | null;
  logo_url: string | null;
};

type CatalogHit = CatalogSearchHit;

const SUGGESTIONS = ["דלתות", "מזגן", "סולארי", "חשמלאי", "מטבחים", "ריצוף", "אדריכל", "פרגולה"];

function catalogHref(hit: CatalogHit) {
  // Levels 3-4 (subcategory / service) → supplier list for that node
  if (hit.level >= 3) return `/resident/categories/${hit.id}`;
  // Levels 1-2 (domain / category) → also open the node; CategorySuppliers handles empty state
  return `/resident/categories/${hit.id}`;
}

export default function SearchPage() {
  const { t: tr, dir: localeDir } = useLocale();
  const { categories } = useApp();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(() => params.get("q") ?? (isShowcase() ? SHOWCASE_SEARCH_QUERY : ""));
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [catalog, setCatalog] = useState<CatalogHit[]>([]);
  const [loading, setLoading] = useState(false);
  const term = q.trim();

  // Keep the URL in sync so the query survives refresh, share and back/forward.
  useEffect(() => {
    const current = params.get("q") ?? "";
    if (current === term) return;
    const next = new URLSearchParams(params);
    if (term) next.set("q", term); else next.delete("q");
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);
  const ptr = usePullToRefresh(async () => {
    setQ((s) => s); // re-trigger effect trivially
    await new Promise((r) => setTimeout(r, 300));
  });

  useEffect(() => {
    if (!term) { setSuppliers([]); setCatalog([]); setLoading(false); return; }
    if (isShowcase()) {
      setCatalog(
        SHOWCASE_CATALOG.map((c, i) => ({
          id: c.id, name: c.name, icon: null, level: 3, parent_id: null,
          path: c.parent_name, supplier_count: 12 - i * 2, score: 1,
        })) as CatalogHit[],
      );
      setSuppliers(SHOWCASE_SUPPLIERS_LIST as unknown as SupplierRow[]);
      setLoading(false);
      return;
    }

    // Instant paint: RPC cache, else local AppStore categories — never blank on first keystroke.
    const cachedHits = peekCatalogSearch(term);
    const localHits = cachedHits ?? localCatalogSearch(categories, term);
    if (localHits.length) {
      setCatalog(localHits);
      setLoading(false);
    } else {
      setLoading(true);
    }

    let cancelled = false;
    const t = setTimeout(async () => {
      const suppliersKey = `search_suppliers:${term.toLowerCase()}`;
      try {
        const [cat, sup] = await Promise.all([
          searchCatalog(term),
          cachedQuery(suppliersKey, async () => {
            const { data, error } = await supabase
              .from("suppliers")
              .select("id,business_name,short_description,logo_url,is_active,approval_status")
              .eq("is_active", true)
              .in("approval_status", ["approved", "active"])
              .or(`business_name.ilike.%${term}%,short_description.ilike.%${term}%`)
              .limit(20);
            if (error) throw error;
            return (data ?? []) as SupplierRow[];
          }, 3 * 60_000),
        ]);
        if (cancelled) return;
        setCatalog(cat.length ? cat : localHits);
        setSuppliers(sup);
      } catch {
        if (cancelled) return;
        if (!localHits.length) setCatalog([]);
        const staleSup = getCachedValue<SupplierRow[]>(suppliersKey, 3 * 60_000);
        if (staleSup) setSuppliers(staleSup);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 140);
    return () => { cancelled = true; clearTimeout(t); };
  }, [term, categories]);

  const hasResults = catalog.length + suppliers.length > 0;

  return (
    <div dir={localeDir} className="min-h-screen min-h-[100dvh] w-full overflow-x-hidden" style={{ background: "var(--page-bg)" }}>
      <PullToRefreshIndicator {...ptr} />
      <Seo
        title="חיפוש ספקים ובעלי מקצוע לפי שירות | GroupBuild"
        description="חפשו ספקים, בעלי מקצוע ושירותים לבית החדש — לפי שם, קטגוריה או שירות. ללא הרשמה."
        path="/search"
        noindex
      />
      <div
        className="mx-auto w-full max-w-[var(--app-max-w)] pt-[env(safe-area-inset-top)]"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + var(--dock-height) + 24px)" }}
      >
        <BackHeader title={tr("חיפוש")} subtitle="חפש שירותים, קטגוריות וספקים בכל עץ הקטגוריות" />
        <h1 className="sr-only">חיפוש ספקים ובעלי מקצוע ב־GroupBuild</h1>

        <div className="px-4 mt-2">
          <PremiumSearchField
            value={q}
            onChange={setQ}
            placeholder="חפש: דלתות, מזגן, סולארי, חשמלאי..."
            aria-label="חיפוש ספקים, קטגוריות ושירותים"
          />
        </div>

        {/* Content */}
        <div className="px-5 mt-5">
          {!term ? (
            <>
              <h2 className="text-[12px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-3">{tr("חיפושים פופולריים")}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={tr(s)}
                    onClick={() => setQ(s)}
                    className="min-h-24 overflow-hidden rounded-2xl gb-premium-surface text-[14px] font-bold text-[var(--text-primary)] active:scale-95 transition-transform text-right flex items-center gap-3 pe-3"
                  >
                    <CatalogArtwork src={premiumCategoryImage(null, s)} alt="" width={86} height={96} className="w-[44%] h-24 object-cover" sizes="100px" />
                    {tr(s)}
                  </button>
                ))}
              </div>
            </>
          ) : loading ? (
            <SkeletonList count={3} itemClassName="h-20" />
          ) : !hasResults ? (
            <EmptyState
              icon={<SearchIcon className="h-7 w-7 text-[#31594B]" />}
              title={tr("לא נמצאו תוצאות")}
              description={tr("נסה מילה אחרת או קרובה")}
            />
          ) : (
            <div className="space-y-6">
              {catalog.length > 0 && (
                <section>
                  <h2 className="text-[12px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-3">
                    בעץ הקטגוריות ({catalog.length})
                  </h2>
                  <div className="space-y-2.5">
                    {catalog.map((h) => {
                      const icon = premiumCategoryImage(h.id, h.name);
                      return (
                        <Link
                          key={h.id}
                          to={catalogHref(h)}
                          className="flex items-center gap-3 p-3 active:scale-[0.99] transition-transform"
                          style={{
                            borderRadius: "var(--card-radius)",
                            background: "var(--card-gradient)",
                            border: "1px solid #E4DACE",
                            boxShadow: "var(--surface-shadow)",
                            transitionDuration: "120ms",
                          }}
                        >
                          <span
                            className="h-20 w-20 rounded-xl flex items-center justify-center shrink-0 overflow-hidden"
                            style={{ background: "rgba(49,89,75,0.08)" }}
                          >
                            {icon ? (
                              <CatalogArtwork src={icon} alt="" width={80} height={80} className="h-full w-full object-cover" sizes="80px" />
                            ) : null}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-[15px] truncate tracking-tight" style={{ color: "var(--text-primary)" }}>{tr(h.name)}</p>
                            <p className="text-[11px] font-semibold mt-0.5" style={{ color: "var(--brand-primary)" }}>
                              {h.supplier_count > 0 ? `${h.supplier_count} ${tr("ספקים")}` : tr("בקרוב")}
                            </p>
                          </div>
                          <ChevronLeft className="h-4 w-4 shrink-0" style={{ color: "var(--text-secondary)" }} strokeWidth={2.2} />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}

              {suppliers.length > 0 && (
                <section>
                  <h2 className="text-[12px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-3">
                    ספקים ({suppliers.length})
                  </h2>
                  <div className="space-y-2.5">
                    {suppliers.map((s) => (
                      <Link
                        key={s.id}
                        to={`/suppliers/${s.id}`}
                        className="flex items-center gap-3 gb-premium-surface rounded-[20px] p-3 active:scale-[0.99] transition-transform"
                      >
                        <SupplierLogo logoUrl={s.logo_url} name={s.business_name} size="md" />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-[15px] text-[var(--text-primary)] truncate tracking-tight">{s.business_name}</p>
                          {s.short_description && (
                            <p className="text-[12px] text-[var(--text-secondary)] truncate mt-0.5">{s.short_description}</p>
                          )}
                        </div>
                        <span className="h-9 w-9 rounded-xl bg-[#31594B]/12 flex items-center justify-center">
                          <Store className="h-4 w-4 text-[#31594B]" strokeWidth={2.2} />
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
      <BottomNav role="resident" />
    </div>
  );
}
