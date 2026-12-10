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
import heroAtmosphereImg from "@/assets/categories-hero-living.jpg";
import projectNewBuildImg from "@/assets/project-new-build.jpg";
import projectRenoImg from "@/assets/project-renovation.jpg";
import projectBuildingImg from "@/assets/project-building.jpg";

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
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="tap-target flex min-w-0 flex-1 flex-col items-center gap-1"
    >
      <span className={`gb-project-wrap mx-auto mb-3 block ${selected ? "is-selected" : ""}`}>
        <span className="gb-project-circle block">
          <img src={def.img} alt="" loading="lazy" decoding="async" />
        </span>

        <span className="gb-project-check" aria-hidden={!selected}>
          <Check size={15} strokeWidth={2.5} />
        </span>

        <span className="gb-project-badge" aria-hidden>
          <BadgeIcon size={14} strokeWidth={2} color="var(--brand-primary)" />
        </span>
      </span>

      <span className="px-0.5 text-center">
        <span
          className="block text-[14px] font-extrabold leading-[19px]"
          style={{ color: selected ? "var(--text-selected)" : "var(--text-primary)" }}
        >
          {def.title}
        </span>
        <span className="mt-0.5 block text-[11px] font-normal leading-[15px]" style={{ color: "var(--text-secondary)" }}>
          {def.subtitle}
        </span>
      </span>
    </button>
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
    elements.forEach(el => { el.style.backgroundColor = "#263f34"; });
    if (theme) theme.content = "#263f34";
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
        style={{
          fontFamily: "var(--font-family)",
          color: "var(--text-primary)",
          background: "var(--page-gradient)",
        }}
      >
        <div
          className="gb-catalog-content mx-auto w-full max-w-[var(--app-max-w)]"
          style={{
            paddingInline: "var(--page-padding)",
            paddingBottom: "calc(env(safe-area-inset-bottom) + var(--dock-height) + 16px)",
          }}
        >
          <div className="gb-catalog-photo" style={{backgroundImage: `url(${heroAtmosphereImg})`}} aria-hidden />
          <CategoryHeroSearch value={query} onChange={setQuery} />

          {query.trim() ? (
            <div
              className="overflow-hidden"
              style={{
                borderRadius: "var(--card-radius)",
                background: "var(--card-gradient)",
                boxShadow:
                  "0 7px 10px -4px rgba(38,75,66,.24), 0 3px 5px rgba(31,56,49,.10), inset 0 2px 3px rgba(255,255,255,.98)",
                border: "1.5px solid rgba(255,255,255,.85)",
              }}
            >
              {searching ? (
                <div className="p-6 text-center text-[13px]" style={{ color: "var(--text-secondary)" }}>
                  מחפש…
                </div>
              ) : catalogHits.length === 0 ? (
                <div className="p-6 text-center text-[13px]" style={{ color: "var(--text-secondary)" }}>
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

              <div className="gb-catalog-wave" aria-hidden><svg viewBox="0 0 400 32" preserveAspectRatio="none"><defs><linearGradient id="catalog-gold"><stop stopColor="#bd9650"/><stop offset=".24" stopColor="#f2d58b"/><stop offset=".48" stopColor="#fff4ce"/><stop offset=".66" stopColor="#d5af62"/><stop offset="1" stopColor="#e8ca83"/></linearGradient></defs><path d="M-5 3 Q80 38 210 25 T405 3" fill="none" stroke="url(#catalog-gold)" strokeWidth="4"/><path d="M-5 2 Q80 37 210 24 T405 2" fill="none" stroke="#fff3c9" strokeOpacity=".62" strokeWidth=".8"/></svg></div>
              <section className="gb-catalog-section">
                <div className="gb-catalog-heading mb-3 flex items-center justify-between">
                  <h2
                    className="gb-section-heading m-0 font-black"
                    style={{ fontSize: "var(--font-heading)", lineHeight: "25px", color: "var(--text-primary)" }}
                  >
                    קטגוריות מובילות
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      const first = filtered[0];
                      if (first) openStage(first.key);
                    }}
                    className="inline-flex items-center gap-0.5 bg-transparent p-0 text-[13px] font-bold leading-[18px] active:opacity-70"
                    style={{ color: "var(--brand-primary)" }}
                  >
                    הצג הכל
                    <ChevronLeft size={14} strokeWidth={2.5} />
                  </button>
                </div>

                {errorMsg && (
                  <div
                    className="mb-3 flex items-center justify-between gap-3 px-3 py-2.5 text-[11px]"
                    style={{
                      borderRadius: 12,
                      background: "linear-gradient(180deg,#FFF9E8,#FFF3D1)",
                      color: "#7A5A12",
                    }}
                  >
                    <span>הספירות לא התעדכנו. הקטגוריות עדיין זמינות.</span>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setRefreshTick((n) => n + 1);
                      }}
                      className="shrink-0 font-extrabold underline"
                    >
                      נסה שוב
                    </button>
                  </div>
                )}

                {filtered.length === 0 ? (
                  <EmptyState
                    icon={<Search size={26} className="text-[#9CA3AF]" />}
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
                        <div key={s.key} className={wide ? "gb-catalog-turnkey" : undefined} style={wide ? { gridColumn: "1 / -1" } : undefined}>
                          <PremiumCategoryTile
                            title={s.title}
                            iconSrc={premiumStageImage(s.key)}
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
