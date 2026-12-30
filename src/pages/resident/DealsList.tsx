import { useLocale } from "@/lib/i18n/LocaleProvider";
import "@/styles/resident-refinement.css";
import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Tag, Search as SearchIcon, Heart } from "lucide-react";
import { BackHeader, ErrorState, EmptyState } from "@/components/ds";
import { BottomNav } from "@/components/layout/BottomNav";
import { useApp } from "@/store/AppStore";
import { RealDealCard, type RealDealCardData } from "@/components/deals/RealDealCard";
import { DealCardSkeletonList } from "@/components/deals/DealCardSkeleton";
import { listFavoriteIds } from "@/lib/favorites";
import { invalidateCache } from "@/lib/clientCache";
import { loadDealsListCached, peekDealsList } from "@/lib/dealsListCache";
import { Seo } from "@/components/seo/Seo";
import { isShowcase, showcaseDealCards, SHOWCASE_DEAL_COUNTS } from "@/lib/showcase";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/ui/PullToRefreshIndicator";
import { WorkspaceHero } from "@/components/premium/WorkspaceHero";

type DealWithSupplier = RealDealCardData;
type TabKey = "active" | "favorites" | "archive";

const STAGE_CATEGORY_IDS: Record<string, string[]> = {
  planning: ["sc-arch", "sc-interior", "sc-consultants", "architect", "interior-designer", "consultant"],
  structure: ["sc-contractors", "sc-skeleton", "sc-gypsum", "contractor", "skeleton", "gypsum"],
  systems: ["sc-elec", "sc-plumb", "sc-climate", "sc-smart", "electric", "plumbing", "ac", "smart-home"],
  finishes: ["sc-windows", "sc-doors", "s-door-security", "sc-floor", "sc-cladding", "sc-paint", "sc-kitchen", "sc-bath", "s-bath-showers", "s-bath-sanitary", "sc-carpentry", "sc-closets", "sc-lighting", "windows", "doors", "security-door", "flooring", "cladding", "painting", "kitchen", "bath", "showers", "sanitary", "carpentry", "closets", "lighting"],
  outdoor: ["sc-garden", "s-hard-pergola", "sc-cleaning", "garden", "pergola", "cleaning"],
};
const STAGE_TITLES: Record<string, string> = {
  planning: "תכנון ועיצוב", structure: "שלד ובנייה", systems: "מערכות הבית", finishes: "גמרים", outdoor: "חוץ ופיתוח",
};

export default function DealsList() {
  const { t: tr, dir } = useLocale();
  const { categoryId } = useParams();
  const [searchParams] = useSearchParams();
  const stageId = searchParams.get("stage") || "";
  const stageCategoryIds = stageId ? STAGE_CATEGORY_IDS[stageId] ?? [] : [];
  const { categories } = useApp();

  const scopeKey = categoryId ?? (stageId ? `stage-${stageId}` : "all");
  const cached = peekDealsList(scopeKey);
  const [deals, setDeals] = useState<DealWithSupplier[]>(() => cached?.deals ?? []);
  const [counts, setCounts] = useState<Record<string, number>>(() => cached?.counts ?? {});
  const [loading, setLoading] = useState(() => !cached);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("active");
  const [q, setQ] = useState("");
  const [favIds, setFavIds] = useState<Set<string>>(new Set());
  const [refreshTick, setRefreshTick] = useState(0);
  const ptr = usePullToRefresh(async () => {
    invalidateCache(`deals-list:v2:${scopeKey}`);
    setRefreshTick((n) => n + 1);
    await new Promise((r) => setTimeout(r, 400));
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (isShowcase()) {
        setDeals(showcaseDealCards() as unknown as DealWithSupplier[]);
        setCounts(SHOWCASE_DEAL_COUNTS);
        setLoading(false);
        return;
      }
      if (!cached) setLoading(true);
      setError(null);
      try {
        const result = await loadDealsListCached(scopeKey, {
          categoryId,
          stageCategoryIds: stageId ? stageCategoryIds : undefined,
        });
        if (!cancelled) {
          setDeals(result.deals);
          setCounts(result.counts);
        }
      } catch (e) {
        console.error("[DealsList] load error", e);
        if (!cancelled) setError(e instanceof Error ? e.message : "שגיאה בטעינה");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, stageId, scopeKey, refreshTick]);

  useEffect(() => {
    let cancelled = false;
    listFavoriteIds().then((s) => { if (!cancelled) setFavIds(s); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const cat = categories.find((c) => c.id === categoryId);
  const stageTitle = stageId ? STAGE_TITLES[stageId] : "";

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return deals.filter((d) => {
      let statusMatch = false;
      if (tab === "active") statusMatch = d.status === "active" && !d.auto_closed_at;
      else if (tab === "archive") statusMatch = d.status === "closed" || !!d.auto_closed_at;
      else if (tab === "favorites") statusMatch = favIds.has(d.id);
      if (!statusMatch) return false;
      if (!term) return true;
      return (
        d.title.toLowerCase().includes(term) ||
        (d.supplier_name ?? "").toLowerCase().includes(term)
      );
    });
  }, [deals, tab, q, favIds]);

  return (
    <div dir={dir} className="gb-resident-deals min-h-screen min-h-[100dvh] w-full" style={{ background: "var(--page-bg)" }}>
      <PullToRefreshIndicator {...ptr} />
      <Seo
        title={tr("הצעות פעילות מספקים לדיירים חדשים — מבצעים ורכישה קבוצתית | GroupBuild")}
        description={tr("עשרות הצעות פעילות מספקים מובילים לפרויקטים חדשים. הצטרפו לרכישה קבוצתית וחסכו אלפי שקלים.")}
        path="/deals"
      />
      <div
        className="mx-auto w-full max-w-[var(--app-max-w)] pt-[env(safe-area-inset-top)]"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + var(--dock-height) + 24px)" }}
      >
        <BackHeader
          title={cat ? `${cat.icon} ${tr(cat.name)}` : stageTitle ? tr(stageTitle) : tr("כל ההצעות")}
          subtitle={loading ? tr("טוען...") : tr(tab === "active" ? (filtered.length === 1 ? "הצעה אחת פעילה" : "{count} הצעות פעילות") : tab === "favorites" ? "{count} הצעות במועדפים" : "{count} הצעות בארכיון").replace("{count}", String(filtered.length))}
        />
        <h1 className="sr-only">
          {cat ? `הצעות בקטגוריית ${cat.name}` : stageTitle ? `הצעות בשלב ${stageTitle}` : tr("כל ההצעות הפעילות לדיירים חדשים")}
        </h1>

        <WorkspaceHero className="gb-deals-hero" title={tr("מוצאים את העסקה הבאה")} subtitle={tr("מבצעים ורכישות קבוצתיות לבית ולפרויקט.")} image="/assets/catalog-realistic/kitchen.webp" />

        {/* Tabs — segmented control (gold accent) */}
        <div className="px-5 mt-3">
          <div className="gb-premium-surface rounded-full p-1 flex items-center">
            {([
              { key: "active", label: "פעילות", icon: false },
              { key: "favorites", label: "מועדפים", icon: true },
              { key: "archive", label: "ארכיון", icon: false },
            ] as const).map((t) => {
              const isActive = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setTab(t.key)}
                  className={`min-w-0 flex-1 min-h-11 rounded-full px-1 text-[13px] font-bold transition-transform inline-flex items-center justify-center gap-1.5 ${
                    isActive
                      ? "gb-premium-cta text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {t.icon && <Heart className={`h-3.5 w-3.5 ${isActive ? "fill-white" : ""}`} strokeWidth={2.2} />}
                  {tr(t.label)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search */}
        <div className="px-5 mt-3">
          <div className="relative">
            <SearchIcon className="absolute start-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-muted-foreground" strokeWidth={2} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              type="search"
              aria-label={tr("חיפוש הצעה לפי שם")}
              placeholder={tr("חפש הצעה לפי שם...")}
              className="w-full h-12 rounded-[18px] gb-premium-surface ps-11 pe-4 text-[14px] font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-[#31594B] focus:ring-[3px] focus:ring-[#31594B]/15 transition"
              dir={dir}
            />
          </div>
        </div>

        <div className="px-5 md:px-8 lg:px-10 mt-5">
          <div className={`grid grid-cols-1 gap-3 md:gap-5 ${!loading && filtered.length === 1 ? "gb-deals-single" : "min-[360px]:grid-cols-2 md:grid-cols-3"}`}>
            {loading && <DealCardSkeletonList count={4} />}

            {!loading && error && (
              <div className="col-span-full">
                <ErrorState title={tr("שגיאה בטעינה")} description={tr(error)} />
              </div>
            )}

            {!loading && !error && filtered.length === 0 && (
              <div className="col-span-full">
                <EmptyState
                  icon={tab === "favorites" ? <Heart className="h-7 w-7 text-[#31594B]" strokeWidth={2} /> : <Tag className="h-7 w-7 text-[#9CA3AF]" />}
                  title={tab === "active" ? tr("אין עדיין הצעות פעילות") : tab === "favorites" ? tr("עדיין אין הצעות במועדפים") : tr("אין הצעות בארכיון")}
                  description={
                    tab === "favorites"
                      ? tr("לחצו על הלב בכל הצעה כדי לשמור אותה כאן.")
                      : cat ? tr("בקטגוריה {category} עוד אין הצעות זמינות.").replace("{category}", tr(cat.name)) : tr("חזרו בקרוב לבדוק הצעות חדשות.")
                  }
                />
              </div>
            )}

            {!loading && !error && filtered.map((d) => (
              <RealDealCard
                key={d.id}
                deal={d}
                featured={filtered.length === 1}
                joinersCount={counts[d.id] ?? 0}
                isFavorite={favIds.has(d.id)}
                onFavoriteChange={(isFavorite) => {
                  setFavIds((current) => {
                    const next = new Set(current);
                    if (isFavorite) next.add(d.id);
                    else next.delete(d.id);
                    return next;
                  });
                }}
              />
            ))}
          </div>
        </div>
      </div>
      <BottomNav role="resident" />
    </div>
  );
}
