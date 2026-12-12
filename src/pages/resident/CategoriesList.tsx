import "./catalog-reference.css";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/ui/PullToRefreshIndicator";
import {
  Building2,
  Check,
  ChevronLeft,
  Home as HomeIcon,
  PaintRoller,
  Search,
  type LucideIcon,
} from "lucide-react";
import { EmptyState } from "@/components/ds";
import { Button } from "@/components/ui/button";
import {
  PremiumCategoryTile,
  PremiumSearchField,
} from "@/components/premium";
import { BottomNav } from "@/components/layout/BottomNav";
import { stageMeta, STAGE_ORDER, type ProjectType } from "@/lib/stageCatalog";
import { premiumCategoryImage, premiumStageImage } from "@/lib/premiumStageIcons";
import { Seo } from "@/components/seo/Seo";
import { useApp } from "@/store/AppStore";
import { localCatalogSearch, peekCatalogSearch, searchCatalog, type CatalogSearchHit } from "@/lib/searchCatalog";
import { invalidateCache } from "@/lib/clientCache";
import {
  CATEGORY_STAGES_KEY,
  loadCategoryProjectStages,
  peekCategoryProjectStages,
  type StageRow,
} from "@/lib/supplierCatalog";
import prePlanArtwork from "@/assets/catalog-3d/pre-plan.webp.asset.json";
import planningArtwork from "@/assets/catalog-3d/planning.webp.asset.json";
import sitePrepArtwork from "@/assets/catalog-3d/site-prep.webp.asset.json";
import foundationArtwork from "@/assets/catalog-3d/foundation.webp.asset.json";
import envelopeArtwork from "@/assets/catalog-3d/envelope.webp.asset.json";
import systemsArtwork from "@/assets/catalog-3d/systems.webp.asset.json";
import finishesArtwork from "@/assets/catalog-3d/finishes.webp.asset.json";
import outdoorArtwork from "@/assets/catalog-3d/outdoor.webp.asset.json";
import handoverArtwork from "@/assets/catalog-3d/handover.webp.asset.json";
import turnkeyArtwork from "@/assets/catalog-3d/turnkey.webp.asset.json";
import projectNewBuildImg from "@/assets/project-new-build.jpg";
import projectRenoImg from "@/assets/project-renovation.jpg";
import projectBuildingImg from "@/assets/project-building.jpg";

// Route-local artwork only; all other project types retain their original art.
const NEW_BUILD_ARTWORK: Readonly<Record<string, string>> = {
  "pre-plan": prePlanArtwork.url,
  planning: planningArtwork.url,
  "site-prep": sitePrepArtwork.url,
  foundation: foundationArtwork.url,
  envelope: envelopeArtwork.url,
  systems: systemsArtwork.url,
  finishes: finishesArtwork.url,
  outdoor: outdoorArtwork.url,
  handover: handoverArtwork.url,
  turnkey: turnkeyArtwork.url,
};

const STORAGE_KEY = "gb:projectType";

type UiProjectType = Extract<ProjectType, "new" | "reno" | "building">;

type ProjectTypeDef = {
  id: UiProjectType;
  title: string;
  subtitle: string;
  img: string;
  Icon: LucideIcon;
};

const PROJECT_TYPES: ProjectTypeDef[] = [
  {
    id: "new",
    title: "בנייה חדשה",
    subtitle: "הכל לבניית בית חדש",
    img: projectNewBuildImg,
    Icon: HomeIcon,
  },
  {
    id: "reno",
    title: "שיפוץ",
    subtitle: "שדרוג ושיפוץ הבית",
    img: projectRenoImg,
    Icon: PaintRoller,
  },
  {
    id: "building",
    title: "בנייה משותפת",
    subtitle: "ועד בית ואחזקה",
    img: projectBuildingImg,
    Icon: Building2,
  },
];

function ProjectTypeCircle({
  def,
  selected,
  onSelect,
}: {
  def: ProjectTypeDef;
  selected: boolean;
  onSelect: () => void;
}) {
  const BadgeIcon = def.Icon;
  return (
    <Button
      variant="ghost"
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="gb-catalog-project-button tap-target flex min-w-0 flex-1 flex-col items-center gap-1"
    >
      <span className={`gb-project-wrap mx-auto mb-3 block ${selected ? "is-selected" : ""}`}>
        <span className="gb-project-circle block">
          <img src={def.img} alt="" loading="lazy" decoding="async" />
        </span>

        <span className="gb-project-check" aria-hidden={!selected}>
          <Check size={15} strokeWidth={2.5} />
        </span>

        <span className="gb-project-badge" aria-hidden>
          <BadgeIcon size={14} strokeWidth={2}  />
        </span>
      </span>

      <span className="px-0.5 text-center">
        <span
          className="block text-[14px] font-extrabold leading-[19px]"

        >
          {def.title}
        </span>
        <span className="mt-0.5 block text-[11px] font-normal leading-[15px]">
          {def.subtitle}
        </span>
      </span>
    </Button>
  );
}

function CategoryHeroSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="gb-catalog-search">

      <PremiumSearchField value={value} onChange={onChange} />
    </div>
  );
}

type StageItem = { key: string; title: string; emoji: string; serviceCount: number };
type CatalogHit = CatalogSearchHit;

function stagesFromRows(rows: StageRow[]): Record<string, StageItem[]> {
  const acc: Record<string, Record<string, { count: number; minOrder: number }>> = {};
  rows.forEach((r) => {
    const t = r.project_type;
    const s = r.stage_key;
    if (!acc[t]) acc[t] = {};
    if (!acc[t][s]) acc[t][s] = { count: 0, minOrder: r.display_order };
    acc[t][s].count += 1;
    if (r.display_order < acc[t][s].minOrder) acc[t][s].minOrder = r.display_order;
  });
  const out: Record<string, StageItem[]> = {};
  (Object.keys(STAGE_ORDER) as ProjectType[]).forEach((t) => {
    const counts = acc[t] ?? {};
    out[t] = STAGE_ORDER[t].map((key) => {
      const m = stageMeta(t, key);
      return { key, title: m.title, emoji: m.emoji, serviceCount: counts[key]?.count ?? 0 };
    });
  });
  return out;
}

function stagesFromCatalog(type: ProjectType): StageItem[] {
  return STAGE_ORDER[type].map((key) => {
    const m = stageMeta(type, key);
    return { key, title: m.title, emoji: m.emoji, serviceCount: 0 };
  });
}

function emptyStagesByType(): Record<string, StageItem[]> {
  const out: Record<string, StageItem[]> = {};
  (Object.keys(STAGE_ORDER) as ProjectType[]).forEach((t) => {
    out[t] = stagesFromCatalog(t);
  });
  return out;
}

export default function CategoriesList() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    const elements = [html, document.body, document.getElementById("root")].filter((el): el is HTMLElement => el !== null);
    const saved = elements.map(el => ({el, background: el.style.backgroundColor}));
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const status = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-status-bar-style"]');
    const previousTheme = theme?.content;
    const previousStatus = status?.content;
    html.classList.add("gb-catalog-immersive");
    const emerald = getComputedStyle(html).getPropertyValue("--catalog-emerald").trim();
    elements.forEach(el => { el.style.backgroundColor = emerald; });
    if (theme) theme.content = emerald;
    if (status) status.content = "black-translucent";
    return () => {
      html.classList.remove("gb-catalog-immersive");
      saved.forEach(({el, background}) => { el.style.backgroundColor = background; });
      if (theme && previousTheme != null) theme.content = previousTheme;
      if (status && previousStatus != null) status.content = previousStatus;
    };
  }, []);
  const navigate = useNavigate();
  const { categories: appCategories } = useApp();

  const [selectedProject, setSelectedProject] = useState<UiProjectType>(() => {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v === "new" || v === "reno" || v === "building") return v;
    } catch {
      /* noop */
    }
    return "new";
  });
  const [query, setQuery] = useState("");
  const [catalogHits, setCatalogHits] = useState<CatalogHit[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, selectedProject);
    } catch {
      /* noop */
    }
  }, [selectedProject]);

  useEffect(() => {
    const term = query.trim();
    if (!term) {
      setCatalogHits([]);
      setSearching(false);
      return;
    }
    const cached = peekCatalogSearch(term);
    const local = cached ?? localCatalogSearch(appCategories, term);
    if (local.length) {
      setCatalogHits(local);
      setSearching(false);
    } else {
      setSearching(true);
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const data = await searchCatalog(term);
        if (cancelled) return;
        setCatalogHits(data.length ? data : local);
      } catch {
        if (!cancelled && !local.length) setCatalogHits([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 140);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, appCategories]);

  const [stagesByType, setStagesByType] = useState<Record<string, StageItem[]>>(() => {
    const cached = peekCategoryProjectStages();
    return cached ? stagesFromRows(cached) : emptyStagesByType();
  });
  const [countsReady, setCountsReady] = useState(() => peekCategoryProjectStages() != null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const ptr = usePullToRefresh(async () => {
    invalidateCache(CATEGORY_STAGES_KEY);
    setRefreshTick((n) => n + 1);
    await new Promise((r) => setTimeout(r, 400));
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setErrorMsg(null);
      try {
        const data = await loadCategoryProjectStages();
        if (cancelled) return;
        setStagesByType(stagesFromRows(data));
        setCountsReady(true);
      } catch {
        if (cancelled) return;
        setErrorMsg("שגיאה בטעינת הקטגוריות. נסה שוב.");
        setCountsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const stages = stagesByType[selectedProject] ?? stagesFromCatalog(selectedProject);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stages;
    return stages.filter((s) => s.title.toLowerCase().includes(q));
  }, [stages, query]);

  const openStage = (stageKey: string) => {
    navigate(`/resident/categories/stages?type=${selectedProject}&stage=${stageKey}`);
  };

  return (
    <>
      <PullToRefreshIndicator {...ptr} />
      <Seo
        title="קטגוריות שירות לבית חדש — ספקים ובעלי מקצוע | GroupBuild"
        description="מצאו ספקים מומלצים לפי תחום ושלב בפרויקט: תכנון, שלד, מערכות, גמרים, חוץ ופיתוח. ללא הרשמה."
        path="/categories"
      />
      <div
        dir="rtl"
        className="gb-catalog-page min-h-screen min-h-[100dvh] w-full"

      >
        <div
          className="gb-catalog-content mx-auto w-full max-w-[var(--app-max-w)]"

        >
          <div className="gb-catalog-photo" aria-hidden />
          <CategoryHeroSearch value={query} onChange={setQuery} />

          {query.trim() ? (
            <div className="gb-catalog-results overflow-hidden">
              {searching ? (
                <div className="p-6 text-center text-[13px]">
                  מחפש…
                </div>
              ) : catalogHits.length === 0 ? (
                <div className="p-6 text-center text-[13px]">
                  לא נמצאו תוצאות
                </div>
              ) : (
                <ul className="py-1.5">
                  {catalogHits.slice(0, 8).map((h) => {
                    const icon = premiumCategoryImage(h.id, h.name);
                    return (
                      <li key={h.id}>
                        <Link
                          to={`/resident/categories/${h.id}`}
                          className="flex items-center gap-3 px-3.5 py-3 active:scale-[0.99] transition-transform"
                          style={{ transitionDuration: "120ms" }}
                        >
                          {icon ? (
                            <img src={icon} alt="" className="gb-card-icon !mb-0" width={36} height={36} loading="lazy" decoding="async" />
                          ) : null}
                          <span className="min-w-0 flex-1 text-right">
                            <span className="gb-card-title block truncate !text-[15px] !text-right">{h.name}</span>
                            {h.path && <span className="gb-card-subtitle block truncate">{h.path}</span>}
                          </span>
                          <ChevronLeft className="h-4 w-4 shrink-0" style={{ color: "var(--text-secondary)" }} strokeWidth={2.2} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <>
              <div className="gb-catalog-projects relative z-[1] flex items-start justify-between gap-1.5 px-0.5 lg:max-w-xl lg:mx-auto">
                {PROJECT_TYPES.map((def) => (
                  <ProjectTypeCircle
                    key={def.id}
                    def={def}
                    selected={def.id === selectedProject}
                    onSelect={() => setSelectedProject(def.id)}
                  />
                ))}
              </div>

              <div className="gb-catalog-wave" aria-hidden />
              <section className="gb-catalog-section">
                <div className="gb-catalog-heading mb-3 flex items-center justify-between">
                  <h2
                    className="gb-section-heading m-0 font-black"

                  >
                    קטגוריות מובילות
                  </h2>
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => {
                      const first = filtered[0];
                      if (first) openStage(first.key);
                    }}
                    className="gb-catalog-view-all inline-flex items-center gap-0.5 p-0 text-[13px] font-bold leading-[18px] active:opacity-70"
                  >
                    הצג הכל
                    <ChevronLeft size={14} strokeWidth={2.5} />
                  </Button>
                </div>

                {errorMsg && (
                  <div className="gb-catalog-count-warning mb-3 flex items-center justify-between gap-3 px-3 py-2.5 text-[11px]">
                    <span>הספירות לא התעדכנו. הקטגוריות עדיין זמינות.</span>
                    <Button
                      variant="ghost"
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setRefreshTick((n) => n + 1);
                      }}
                      className="gb-catalog-retry shrink-0 font-extrabold underline"
                    >
                      נסה שוב
                    </Button>
                  </div>
                )}

                {filtered.length === 0 ? (
                  <EmptyState
                    icon={<Search size={26} className="text-muted-foreground" />}
                    title={query.trim() ? "לא נמצאו קטגוריות" : "אין עדיין קטגוריות במסלול זה"}
                    description={
                      query.trim()
                        ? "נסו לחפש במילים אחרות או לנקות את החיפוש."
                        : "אנחנו מוסיפים קטגוריות חדשות כל הזמן — חזרו לבדוק בקרוב."
                    }
                  />
                ) : (
                  <div className="categories-grid">
                    {filtered.map((s, i) => {
                      const wide = s.key === "turnkey";
                      return (
                        <div key={s.key} className={`gb-catalog-stage${wide ? " gb-catalog-turnkey" : ""}${selectedProject === "new" ? " gb-catalog-stage--realistic" : ""}`}>
                          <PremiumCategoryTile
                            title={s.title}
                            iconSrc={(selectedProject === "new" ? NEW_BUILD_ARTWORK[s.key] : undefined) ?? premiumStageImage(s.key)}
                            count={countsReady ? s.serviceCount : undefined}
                            subtitle={wide ? (countsReady && s.serviceCount === 0 ? "בקרוב · מענה כולל לפרויקט שלך" : "מענה כולל לפרויקט שלך") : undefined}
                            countUnit="קטגוריות"
                            onClick={() => openStage(s.key)}
                            wide={wide}
                            eager={i < 6}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        <BottomNav role="resident" />
      </div>
    </>
  );
}