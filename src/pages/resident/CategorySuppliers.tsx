import { useLocale } from "@/lib/i18n/LocaleProvider";
import { ContextGuideCard } from "@/components/resident/ContextGuideCard";
import { guideForCategory } from "@/lib/guides/guideCatalog";
import "./nested-catalog.css";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSmartBack } from "@/lib/backNavigation";
import { ArrowRight, ChevronDown, MapPin, UserPlus } from "lucide-react";
import { MobileShell } from "@/components/layout/MobileShell";
import { BottomNav } from "@/components/layout/BottomNav";
import { CategorySquareCard } from "@/components/categories/CategorySquareCard";
import { CatalogArtwork } from "@/components/premium/CatalogArtwork";
import { SupplierLogo } from "@/components/suppliers/SupplierLogo";
import { SupplierRatingBadge } from "@/components/reviews/SupplierRatingBadge";
import { useApp } from "@/store/AppStore";
import { useRegions } from "@/hooks/useRegions";
import { supabase } from "@/integrations/supabase/client";
import { premiumCategoryImage } from "@/lib/premiumStageIcons";
import {
  aliasCategoryId,
  loadFullSuppliersCached,
  loadSupplierAreasCached,
  peekFullSuppliers,
  peekSupplierAreas,
  type CatalogSupplier,
} from "@/lib/supplierCatalog";

type DbSupplier = CatalogSupplier;

const NATIONAL_AREA = "כל הארץ";

export default function CategorySuppliers({ initialCategoryId }: { initialCategoryId?: string } = {}) {
  const { t: tr, dir: localeDir } = useLocale();
  const { categoryId: routeCategoryId } = useParams();
  const categoryId = initialCategoryId ?? routeCategoryId;
  const navigate = useNavigate();
  const smartBack = useSmartBack();
  const { categories } = useApp();
  const { regions, cities } = useRegions();

  const activeCategoryId = aliasCategoryId(categoryId ?? "") || categoryId || "all";

  const cachedSuppliers = peekFullSuppliers();
  const cachedAreas = peekSupplierAreas();
  const [suppliers, setSuppliers] = useState<DbSupplier[]>(() => cachedSuppliers ?? []);
  const [loading, setLoading] = useState(() => !cachedSuppliers);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [regionId, setRegionId] = useState<string>("all");
  const [cityId, setCityId] = useState<string>("all");
  
  const [showAreaPicker, setShowAreaPicker] = useState(false);

  const [supplierRegionIds, setSupplierRegionIds] = useState<Record<string, string[]>>(() => cachedAreas?.regions ?? {});
  const [supplierCityIds, setSupplierCityIds] = useState<Record<string, string[]>>(() => cachedAreas?.cities ?? {});
  const [supplierCouncilIds, setSupplierCouncilIds] = useState<Record<string, string[]>>(() => cachedAreas?.councils ?? {});

  const activeCategory = categories.find((c) => c.id === activeCategoryId);
  const childCategories = useMemo(
    () => categories.filter((c) => c.parentId === activeCategoryId),
    [categories, activeCategoryId],
  );
  const relevantCategoryIds = useMemo(() => {
    if (activeCategoryId === "all") return [];
    // Include the selected category and ONLY its descendants — never the parent or siblings.
    // Previously we also added the parent (and then expanded ALL its children), which caused
    // clicking a sub-category to show every supplier under the parent tree.
    const ids = new Set<string>([activeCategoryId]);
    let changed = true;
    while (changed) {
      changed = false;
      categories.forEach((c) => {
        if (c.parentId && ids.has(c.parentId) && !ids.has(c.id)) {
          ids.add(c.id);
          changed = true;
        }
      });
    }
    return Array.from(ids);
  }, [activeCategoryId, categories]);

  const { user } = useApp();
  const [profileArea, setProfileArea] = useState<{ region: string | null; city: string | null } | null>(null);
  const [areaChosen, setAreaChosen] = useState(false);
  useEffect(() => {
    let active = true;
    setProfileArea(null);
    if (!user?.id) return;
    void supabase.from("profiles").select("city,region").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (active && data) setProfileArea(data);
    });
    return () => { active = false; };
  }, [user?.id]);
  useEffect(() => {
    if (!profileArea || areaChosen || !regions.length || !cities.length) return;
    const region = regions.find(x => x.slug === profileArea.region);
    const city = cities.find(x => x.name_he === profileArea.city);
    if (region) setRegionId(region.id);
    if (city) setCityId(city.id);
  }, [profileArea, areaChosen, regions, cities]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!cachedSuppliers) setLoading(true);
      setLoadError(null);

      try {
        const [list, areas] = await Promise.all([
          loadFullSuppliersCached(),
          loadSupplierAreasCached(),
        ]);
        if (cancelled) return;
        setSuppliers(list);
        setSupplierRegionIds(areas.regions);
        setSupplierCityIds(areas.cities);
        setSupplierCouncilIds(areas.councils);
      } catch (err) {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "שגיאה בטעינה");
        if (!cachedSuppliers) setSuppliers([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Intentionally once on mount — cache handles freshness.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredCities = useMemo(
    () => (regionId === "all" ? cities : cities.filter((c) => c.region_id === regionId)),
    [cities, regionId],
  );

  const isNationalSupplier = (s: DbSupplier) => {
    const regionCount = supplierRegionIds[s.id]?.length ?? 0;
    const cityCount = supplierCityIds[s.id]?.length ?? 0;
    const councilCount = supplierCouncilIds[s.id]?.length ?? 0;
    return s.serves_all_country || s.service_areas.includes(NATIONAL_AREA) || (regionCount === 0 && cityCount === 0 && councilCount === 0 && s.service_areas.length === 0);
  };

  const matchesArea = (s: DbSupplier) => {
    if (regionId === "all" && cityId === "all") return true;
    if (isNationalSupplier(s)) return true;

    const selectedRegion = regions.find((r) => r.id === regionId) ?? null;
    const selectedCity = cities.find((c) => c.id === cityId) ?? null;
    const selectedCityRegion = selectedCity ? regions.find((r) => r.id === selectedCity.region_id) ?? null : null;
    const selectedCityCouncilId = selectedCity?.council_id ?? null;
    const serviceAreas = new Set(s.service_areas ?? []);
    const sRegionIds = supplierRegionIds[s.id] ?? [];
    const sCityIds = supplierCityIds[s.id] ?? [];
    const sCouncilIds = supplierCouncilIds[s.id] ?? [];

    if (cityId !== "all" && selectedCity) {
      if (sCityIds.includes(selectedCity.id) || serviceAreas.has(selectedCity.name_he)) return true;
      if (selectedCityCouncilId && sCouncilIds.includes(selectedCityCouncilId)) return true;
      if (sRegionIds.includes(selectedCity.region_id) || (selectedCityRegion && serviceAreas.has(selectedCityRegion.name_he))) return true;
      return false;
    }

    if (regionId !== "all" && selectedRegion) {
      if (sRegionIds.includes(selectedRegion.id) || serviceAreas.has(selectedRegion.name_he)) return true;
    }

    return false;
  };

  const filteredSuppliers = useMemo(() => {
    const byCategory = activeCategoryId === "all"
      ? suppliers
      : suppliers.filter((s) => (s.categories ?? []).some((id) => relevantCategoryIds.includes(id)));

    const byArea = byCategory.filter(matchesArea);
    if (byArea.length > 0 || (regionId === "all" && cityId === "all")) return byArea;
    return byCategory.filter(isNationalSupplier);
  }, [suppliers, activeCategoryId, relevantCategoryIds, regionId, cityId, supplierRegionIds, supplierCityIds, supplierCouncilIds, regions, cities]);

  const areaLabel =
    cityId !== "all"
      ? cities.find((c) => c.id === cityId)?.name_he
      : regionId !== "all"
        ? regions.find((r) => r.id === regionId)?.name_he
        : "כל הארץ";

  const headerIcon = premiumCategoryImage(activeCategoryId, activeCategory?.name);

  return (
    <MobileShell>
      <div
        className="gb-nested-catalog min-h-screen pb-24"
        dir={localeDir}
        style={{ background: "var(--page-bg)", fontFamily: "var(--font-family)", color: "var(--text-primary)" }}
      >
        <div
          className="mx-auto w-full max-w-[var(--app-max-w)]"
          style={{
            paddingInline: "var(--page-padding)",
            paddingTop: "calc(env(safe-area-inset-top) + 12px)",
          }}
        >
          {/* Sticky header — solid wash, no heavy backdrop-filter while scrolling */}
          <header
            className="relative z-20 pb-3 pt-2 -mx-[var(--page-padding)] px-[var(--page-padding)]"
            style={{ top: "env(safe-area-inset-top)", background: "rgba(var(--page-rgb),0.96)" }}
          >
            <button
              type="button"
              onClick={() => smartBack()}
              className="inline-flex items-center gap-1 text-[11px] mb-2 active:opacity-70"
              style={{ color: "var(--text-secondary)" }}
            >
              <ArrowRight className="h-3.5 w-3.5" />
              {tr("חזרה לתחומים")}
            </button>

            <div className="gb-category-cover">
              <CatalogArtwork src={headerIcon} alt="" width={640} height={210} sizes="(min-width: 1024px) 400px, 240px" eager />
              <div className="gb-category-cover__copy">
                <h1>
                  {activeCategory?.name ? tr(activeCategory.name) : tr("ספקים")}
                </h1>
                <p>
                  {childCategories.length > 0
                    ? `${childCategories.length} ${tr("תחומי משנה")}`
                    : loading ? tr("טוען ספקים…") : loadError ? tr("הספקים אינם זמינים כרגע") : `${filteredSuppliers.length} ${tr("ספקים")} · ${tr(areaLabel)}`}
                </p>
              </div>
            </div>

            {childCategories.length > 0 && (
              <div className="categories-grid gb-nested-grid mb-4">
                {childCategories.map((c, i) => {
                  const childIds = (() => {
                    const ids = new Set<string>([c.id]);
                    let changed = true;
                    while (changed) {
                      changed = false;
                      categories.forEach((x) => {
                        if (x.parentId && ids.has(x.parentId) && !ids.has(x.id)) {
                          ids.add(x.id);
                          changed = true;
                        }
                      });
                    }
                    return ids;
                  })();
                  const count = suppliers.filter((s) =>
                    (s.categories ?? []).some((id) => childIds.has(id)),
                  ).length;
                  return (
                    <Link key={c.id} to={`/resident/categories/${c.id}`} className="block">
                      <CategorySquareCard
                        title={c.name}
                        iconSrc={premiumCategoryImage(c.id, c.name)}
                        count={loading || loadError ? undefined : count}
                        subtitle={loading ? tr("טוען…") : loadError ? tr("לא זמין כרגע") : undefined}
                        as="div"
                        eager={i < 6}
                      />
                    </Link>
                  );
                })}
              </div>
            )}

            <div className="mb-4"><ContextGuideCard guide={activeCategory ? guideForCategory(activeCategoryId) : null} heading="מדריך בתחום" /></div>
            <div className="flex gap-1.5 pb-1">
              <button
                type="button"
                onClick={() => setShowAreaPicker((v) => !v)}
                className="whitespace-nowrap px-3.5 py-1.5 rounded-[14px] text-[12px] font-bold inline-flex items-center gap-1.5 border"
                style={
                  regionId !== "all" || cityId !== "all"
                    ? {
                        background: "var(--active-gradient)",
                        color: "#fff",
                        borderColor: "rgba(110,255,186,0.45)",
                      }
                    : {
                        background: "var(--card-gradient)",
                        color: "var(--text-secondary)",
                        borderColor: "rgba(255,255,255,0.85)",
                      }
                }
              >
                <MapPin className="h-3 w-3" />
                {tr(areaLabel)}
                <ChevronDown className={`h-3 w-3 transition-transform duration-180 ${showAreaPicker ? "rotate-180" : ""}`} />
              </button>
            </div>

            {showAreaPicker && (
              <div
                className="mt-3 p-3 grid grid-cols-2 gap-2"
                style={{
                  borderRadius: "var(--card-radius)",
                  background: "var(--card-gradient)",
                  border: "1px solid #E4DACE",
                  boxShadow: "var(--surface-shadow)",
                }}
              >
                <select
                  value={regionId}
                  onChange={(e) => {
                    setAreaChosen(true);
                    setRegionId(e.target.value);
                    setCityId("all");
                  }}
                  className="min-w-0 h-11 rounded-xl px-3 text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)]"
                  style={{ background: "var(--page-bg)", color: "var(--text-primary)", border: "1px solid rgba(101,114,120,0.2)" }}
                >
                  <option value="all">כל האזורים</option>
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>{r.name_he}</option>
                  ))}
                </select>
                <select
                  value={cityId}
                  onChange={(e) => { setAreaChosen(true); setCityId(e.target.value); }}
                  className="min-w-0 h-11 rounded-xl px-3 text-[13px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)] disabled:opacity-50"
                  style={{ background: "var(--page-bg)", color: "var(--text-primary)", border: "1px solid rgba(101,114,120,0.2)" }}
                  disabled={regionId === "all" && filteredCities.length === 0}
                >
                  <option value="all">כל הערים</option>
                  {filteredCities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name_he}</option>
                  ))}
                </select>
              </div>
            )}
          </header>

          <main className="mt-4 space-y-3">
            {childCategories.length > 0 ? (
              <div className="gb-card !h-auto !py-6 !cursor-default" style={{ pointerEvents: "none" }}>
                <p className="gb-card-title !text-[14px]">בחרו תחום משנה</p>
                <p className="gb-card-subtitle mt-1.5 max-w-[260px]">
                  הספקים יוצגו רק לאחר בחירת קטגוריה ספציפית.
                </p>
              </div>
            ) : loading ? (
              <div className="gb-card !h-auto !py-10 !cursor-default" style={{ pointerEvents: "none" }}>
                <div
                  className="h-8 w-8 rounded-full border-2 mx-auto mb-3 animate-spin"
                  style={{ borderColor: "rgba(49,89,75,0.2)", borderTopColor: "var(--brand-primary)" }}
                />
                <p className="gb-card-subtitle">טוען ספקים...</p>
              </div>
            ) : loadError ? (
              <div className="gb-card !h-auto !py-8 !cursor-default" style={{ pointerEvents: "none" }}>
                <p className="gb-card-title !text-[14px]">{tr("שגיאה בטעינה")}</p>
                <p className="gb-card-subtitle mt-1.5">נסו לרענן את המסך בעוד רגע.</p>
              </div>
            ) : filteredSuppliers.length === 0 ? (
              <div className="gb-card !h-auto !py-8 !cursor-default flex flex-col items-center">
                <div
                  className="h-14 w-14 rounded-full flex items-center justify-center mb-3"
                  style={{ background: "rgba(49,89,75,0.08)", color: "var(--brand-primary)" }}
                >
                  <UserPlus className="h-6 w-6" />
                </div>
                <p className="gb-card-title !text-[14px]">לא נמצאו ספקים</p>
                <p className="gb-card-subtitle mt-1.5 max-w-[260px]">
                  שנה אזור או הזמן ספקים להצטרף כדי לפתוח עוד אפשרויות לדיירים.
                </p>
                <button
                  type="button"
                  onClick={() => { setAreaChosen(true); setRegionId("all"); setCityId("all"); }}
                  className="mt-4 h-10 px-4 rounded-[14px] text-white text-xs font-bold active:scale-[0.97] transition-transform duration-120"
                  style={{ background: "var(--active-gradient)" }}
                >
                  שנה אזור
                </button>
              </div>
            ) : (
              filteredSuppliers.map((s) => {
                const isNational = isNationalSupplier(s);
                const areaText = isNational
                  ? "כל הארץ"
                  : (s.service_areas?.slice(0, 2).join(" · ") || "אזור ייעודי");

                return (
                  <article
                    key={s.id}
                    className="overflow-hidden"
                    style={{
                      borderRadius: "var(--card-radius)",
                      background: "var(--card-gradient)",
                      border: "1px solid #E4DACE",
                      boxShadow: "var(--surface-shadow)",
                    }}
                  >
                    <Link
                      to={`/suppliers/${s.id}`}
                      className="block p-4 active:scale-[0.99] transition-transform"
                      style={{ transitionDuration: "120ms" }}
                    >
                      <div className="flex gap-3.5 items-start">
                        <div className="flex-1 min-w-0 text-right">
                          <h3 className="text-[16px] font-extrabold leading-snug line-clamp-1" style={{ color: "var(--text-primary)" }}>
                            {s.business_name}
                          </h3>
                          {s.short_description && (
                            <p className="mt-1 text-[12.5px] leading-relaxed line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                              {s.short_description}
                            </p>
                          )}
                          <div className="mt-2">
                            <SupplierRatingBadge supplierId={s.id} variant="stars" showEmpty />
                          </div>
                          <div className="mt-2 inline-flex items-center gap-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                            <MapPin className="h-3.5 w-3.5" />
                            {areaText}
                          </div>
                        </div>
                        <div className="shrink-0 pt-0.5">
                          <SupplierLogo name={s.business_name} logoUrl={s.logo_url} size="lg" />
                        </div>
                      </div>
                    </Link>

                    <div className="px-3 pb-3 grid grid-cols-2 gap-2">
                      <div
                        className="h-11 rounded-[14px] inline-flex items-center justify-center gap-1.5 text-[12px] font-bold"
                        style={{ background: "var(--page-bg)", color: "var(--text-primary)", border: "1px solid rgba(101,114,120,0.12)" }}
                      >
                        <span className="inline-flex rounded-full h-2 w-2" style={{ background: "var(--brand-primary)" }} />
                        זמין לעבודות
                      </div>
                      <Link
                        to={`/suppliers/${s.id}`}
                        className="h-11 rounded-[14px] text-white text-[12px] font-extrabold inline-flex items-center justify-center active:scale-[0.97] transition-transform"
                        style={{ background: "var(--active-gradient)", transitionDuration: "120ms" }}
                      >
                        הצעת מחיר
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </main>
        </div>
      </div>

      <BottomNav role="resident" />
    </MobileShell>
  );
}
