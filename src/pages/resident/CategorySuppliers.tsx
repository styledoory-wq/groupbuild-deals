import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSmartBack } from "@/lib/backNavigation";
import { ArrowRight, ChevronDown, MapPin, UserPlus } from "lucide-react";
import { MobileShell } from "@/components/layout/MobileShell";
import { BottomNav } from "@/components/layout/BottomNav";
import { CategorySquareCard } from "@/components/categories/CategorySquareCard";
import { SupplierLogo } from "@/components/suppliers/SupplierLogo";
import { SupplierRatingBadge } from "@/components/reviews/SupplierRatingBadge";
import { useApp } from "@/store/AppStore";
import { useRegions } from "@/hooks/useRegions";
import { supabase } from "@/integrations/supabase/client";
import { iconForCategory } from "@/lib/categoryIcons";
import {
  aliasCategoryId,
  loadFullSuppliersCached,
  loadSupplierAreasCached,
  peekFullSuppliers,
  peekSupplierAreas,
  type CatalogSupplier,
} from "@/lib/supplierCatalog";

const BRAND = "#0E6B5A";

type DbSupplier = CatalogSupplier;

const NATIONAL_AREA = "כל הארץ";

export default function CategorySuppliers({ initialCategoryId }: { initialCategoryId?: string } = {}) {
  const { categoryId: routeCategoryId } = useParams();
  const categoryId = initialCategoryId ?? routeCategoryId;
  const navigate = useNavigate();
  const smartBack = useSmartBack();
  const { categories } = useApp();
  const { regions, cities } = useRegions();

  const [activeCategoryId, setActiveCategoryId] = useState<string>(aliasCategoryId(categoryId ?? "") || categoryId || "all");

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

  useEffect(() => {
    setActiveCategoryId(aliasCategoryId(categoryId ?? "") || categoryId || "all");
  }, [categoryId]);

  useEffect(() => {
    (async () => {
      const { data: session } = await supabase.auth.getSession();
      const uid = session.session?.user?.id;
      if (!uid) return;
      const { data: prof } = await supabase
        .from("profiles")
        .select("city,region")
        .eq("id", uid)
        .maybeSingle();
      if (prof?.region) {
        const r = regions.find((x) => x.slug === prof.region);
        if (r) setRegionId(r.id);
      }
      if (prof?.city) {
        const c = cities.find((x) => x.name_he === prof.city);
        if (c) setCityId(c.id);
      }
    })();
  }, [regions, cities]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!cachedSuppliers) setLoading(true);
      setLoadError(null);
      const safety = window.setTimeout(() => {
        if (!cancelled) setLoading(false);
      }, 8000);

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
        window.clearTimeout(safety);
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

  const HeaderIcon = iconForCategory(activeCategoryId, activeCategory?.name);

  return (
    <MobileShell>
      <div className="min-h-screen bg-[var(--page-bg)] pb-24" dir="rtl">
        <div className="px-4 max-w-2xl mx-auto" style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)" }}>
          {/* Sticky Header — offset for iPhone Dynamic Island / status bar */}
          <header className="sticky z-20 bg-slate-50/92 backdrop-blur-md pb-3 pt-2 -mx-4 px-4" style={{ top: "env(safe-area-inset-top)" }}>
            <button
              onClick={() => smartBack()}
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#0E6B5A] transition mb-2"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              חזרה לתחומים
            </button>

            <div className="flex items-center gap-3 min-w-0 mb-4">
              <div
                className="h-12 w-12 rounded-full grid place-items-center shrink-0 text-white shadow-sm"
                style={{ background: BRAND }}
              >
                <HeaderIcon size={22} strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <h1 className="text-[22px] leading-tight font-extrabold text-slate-900 truncate">
                  {activeCategory?.name ?? "ספקים"}
                </h1>
                <p className="text-[13px] text-slate-500 mt-0.5 truncate">
                  {childCategories.length > 0
                    ? `${childCategories.length} תחומי משנה`
                    : `${filteredSuppliers.length} ספקים זמינים · ${areaLabel}`}
                </p>
              </div>
            </div>

            {/* Child categories — compact squares with counts (mock Style A) */}
            {childCategories.length > 0 && (
              <div className="grid grid-cols-3 gap-3 mb-4">
                {childCategories.map((c) => {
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
                        Icon={iconForCategory(c.id, c.name)}
                        count={count}
                        as="div"
                      />
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Area filter */}
            <div className="flex gap-1.5 pb-1">
              <button
                type="button"
                onClick={() => setShowAreaPicker((v) => !v)}
                className={
                  "whitespace-nowrap px-3.5 py-1.5 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 transition-all border " +
                  (regionId !== "all" || cityId !== "all"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200")
                }
              >
                <MapPin className="h-3 w-3" />
                {areaLabel}
                <ChevronDown className={`h-3 w-3 transition-transform ${showAreaPicker ? "rotate-180" : ""}`} />
              </button>
            </div>

            {showAreaPicker && (
              <div className="mt-3 bg-white border border-slate-200 rounded-2xl p-3 shadow-sm grid grid-cols-2 gap-2 animate-fade-in">
                <select
                  value={regionId}
                  onChange={(e) => {
                    setRegionId(e.target.value);
                    setCityId("all");
                  }}
                  className="h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-[13px] text-slate-700 focus:border-[#0E6B5A] focus:outline-none"
                >
                  <option value="all">כל האזורים</option>
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>{r.name_he}</option>
                  ))}
                </select>
                <select
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                  className="h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 text-[13px] text-slate-700 focus:border-[#0E6B5A] focus:outline-none disabled:opacity-50"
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

          {/* Suppliers list — only at leaf categories (no children) */}
          <main className="mt-4 space-y-3">
            {childCategories.length > 0 ? (
              <div className="rounded-2xl border border-gray-100 bg-white shadow-sm p-6 text-center">
                <p className="text-sm font-bold text-slate-900">בחרו תחום משנה</p>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed max-w-[260px] mx-auto">
                  הספקים יוצגו רק לאחר בחירת קטגוריה ספציפית.
                </p>
              </div>
            ) : loading ? (
              <div className="rounded-2xl border border-gray-100 bg-white shadow-sm p-10 text-center">
                <div
                  className="h-8 w-8 rounded-full border-2 border-[rgba(14,107,90,0.2)] border-t-[#0E6B5A] animate-spin mx-auto mb-3"
                />
                <p className="text-slate-500 text-sm">טוען ספקים...</p>
              </div>
            ) : loadError ? (
              <div className="rounded-2xl border border-gray-100 bg-white shadow-sm p-8 text-center">
                <p className="text-sm font-bold text-slate-900">שגיאה בטעינה</p>
                <p className="text-xs text-slate-500 mt-1.5">נסו לרענן את המסך בעוד רגע.</p>
              </div>
            ) : filteredSuppliers.length === 0 ? (
              <div className="rounded-2xl border border-gray-100 bg-white shadow-sm p-8 text-center">
                <div
                  className="h-14 w-14 rounded-full flex items-center justify-center mx-auto mb-3"
                  style={{ background: "rgba(14,107,90,0.08)", color: BRAND }}
                >
                  <UserPlus className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-slate-900">לא נמצאו ספקים</p>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed max-w-[260px] mx-auto">
                  שנה אזור או הזמן ספקים להצטרף כדי לפתוח עוד אפשרויות לדיירים.
                </p>
                <button
                  type="button"
                  onClick={() => { setRegionId("all"); setCityId("all"); }}
                  className="mt-4 h-10 px-4 rounded-xl text-white text-xs font-bold shadow-sm active:scale-[0.97] transition-transform"
                  style={{ background: BRAND }}
                >
                  שנה אזור
                </button>
              </div>
            ) : (
              filteredSuppliers.map((s, idx) => {
                const isNational = isNationalSupplier(s);
                const areaText = isNational
                  ? "כל הארץ"
                  : (s.service_areas?.slice(0, 2).join(" · ") || "אזור ייעודי");

                return (
                  <article
                    key={s.id}
                    className="rounded-2xl border border-gray-100 bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] overflow-hidden animate-fade-up"
                    style={{ animationDelay: `${Math.min(idx, 8) * 40}ms` }}
                  >
                    <Link to={`/suppliers/${s.id}`} className="block p-4 active:scale-[0.99] transition-transform">
                      <div className="flex gap-3.5 items-start">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-[16px] font-extrabold text-slate-900 leading-snug line-clamp-1">
                            {s.business_name}
                          </h3>
                          {s.short_description && (
                            <p className="mt-1 text-[12.5px] text-slate-500 leading-relaxed line-clamp-2">
                              {s.short_description}
                            </p>
                          )}
                          <div className="mt-2">
                            <SupplierRatingBadge supplierId={s.id} variant="stars" showEmpty />
                          </div>
                          <div className="mt-2 inline-flex items-center gap-1 text-[12px] text-slate-500">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {areaText}
                          </div>
                        </div>
                        <div className="shrink-0 pt-0.5">
                          <SupplierLogo name={s.business_name} logoUrl={s.logo_url} size="lg" />
                        </div>
                      </div>
                    </Link>

                    <div className="px-3 pb-3 grid grid-cols-2 gap-2">
                      <div className="h-11 rounded-xl bg-slate-50 border border-gray-100 inline-flex items-center justify-center gap-1.5 text-[12px] font-bold text-slate-700">
                        <span className="relative flex h-2 w-2">
                          <span
                            className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-70"
                            style={{ background: BRAND }}
                          />
                          <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: BRAND }} />
                        </span>
                        זמין לעבודות
                      </div>
                      <Link
                        to={`/suppliers/${s.id}`}
                        className="h-11 rounded-xl text-white text-[12px] font-extrabold inline-flex items-center justify-center shadow-sm active:scale-[0.97] transition-transform"
                        style={{ background: BRAND }}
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
