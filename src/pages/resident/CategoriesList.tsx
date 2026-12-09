import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/ui/PullToRefreshIndicator";
import {
  Building2,
  Check,
  ChevronLeft,
  Home as HomeIcon,
  LayoutGrid,
  PaintRoller,
  Search,
  ShieldCheck,
  Tag,
  User,
  type LucideIcon,
} from "lucide-react";
import { EmptyState } from "@/components/ds";
import {
  PremiumCategoryTile,
  PremiumFloatingNav,
  PremiumIconWell,
  PremiumSearchField,
} from "@/components/premium";
import { DesktopSidebar } from "@/components/layout/DesktopSidebar";
import { stageMeta, STAGE_ORDER, type ProjectType } from "@/lib/stageCatalog";
import { iconForCategory, iconForStage } from "@/lib/categoryIcons";
import { Seo } from "@/components/seo/Seo";
import { useApp } from "@/store/AppStore";
import { PREMIUM } from "@/lib/premiumDesign";
import { IS_RESIDENTS_BUILD, IS_SUPPLIERS_BUILD } from "@/config/appMode";
import { localCatalogSearch, peekCatalogSearch, searchCatalog, type CatalogSearchHit } from "@/lib/searchCatalog";
import { invalidateCache } from "@/lib/clientCache";
import {
  CATEGORY_STAGES_KEY,
  loadCategoryProjectStages,
  peekCategoryProjectStages,
  type StageRow,
} from "@/lib/supplierCatalog";
import finishesImg from "@/assets/stages/stage-finishes.jpg";
import heroAtmosphereImg from "@/assets/categories-hero-living.jpg";
import projectNewBuildImg from "@/assets/project-new-build.jpg";
import projectRenoImg from "@/assets/project-renovation.jpg";
import projectBuildingImg from "@/assets/project-building.jpg";

const BRAND = PREMIUM.brand;
const HOME_PATH = IS_RESIDENTS_BUILD || IS_SUPPLIERS_BUILD ? "/" : "/home";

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
    title: "בניין משותף",
    subtitle: "ועד בית ואחזקה",
    img: projectBuildingImg,
    Icon: Building2,
  },
];

/* -------------------- Sub components -------------------- */

function ProjectTypeCircle({
  def,
  selected,
  onSelect,
}: {
  def: ProjectTypeDef;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = def.Icon;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="tap-target gb-premium-enter flex min-w-0 flex-1 flex-col items-center gap-2.5"
      style={{ transition: PREMIUM.motion.press }}
    >
      {/* Outer halo pad so the green glow can breathe like the mock */}
      <span className="relative mx-auto mb-5 block h-[116px] w-[116px]">
        {selected && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-[-10px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(94,212,176,0.55) 0%, rgba(52,168,142,0.28) 42%, transparent 70%)",
              filter: "blur(2px)",
              animation: "gb-premium-glow-pulse 1.8s ease-in-out infinite",
            }}
          />
        )}

        {/* Thick WHITE 3D beveled frame (exact mock) + green illumination when lit */}
        <span
          className={selected ? "gb-premium-glow-ring absolute inset-0 rounded-full" : "absolute inset-0 rounded-full"}
          style={{
            padding: 5,
            background: "linear-gradient(145deg, #FFFFFF 0%, #F4F7FA 42%, #DDE5EE 100%)",
            boxShadow: selected
              ? undefined
              : "10px 12px 22px rgba(163,177,198,0.4), -8px -8px 18px rgba(255,255,255,0.98), inset 0 1px 0 rgba(255,255,255,1)",
            border: selected ? "2px solid rgba(52,168,142,0.85)" : "1px solid rgba(255,255,255,0.95)",
          }}
        >
          <span
            className="block h-full w-full overflow-hidden rounded-full"
            style={{
              boxShadow: "inset 0 3px 10px rgba(15,23,42,0.28)",
              border: "3px solid #FFFFFF",
            }}
          >
            <img
              src={def.img}
              alt=""
              loading="lazy"
              decoding="async"
              fetchPriority="low"
              className="h-full w-full object-cover object-center"
            />
          </span>
        </span>

        {selected && (
          <span
            className="absolute z-20 grid h-[30px] w-[30px] place-items-center overflow-hidden rounded-full text-white"
            style={{
              top: -4,
              right: -4,
              background: PREMIUM.grad.iconOrb,
              boxShadow: `${PREMIUM.shadow.brandActive}, 0 0 14px 3px rgba(52,168,142,0.55)`,
            }}
          >
            <span className="pointer-events-none absolute inset-0" style={{ background: PREMIUM.grad.specular }} />
            <Check size={15} strokeWidth={3} fill="none" className="relative z-[1]" />
          </span>
        )}

        <span
          className="absolute left-1/2 z-20"
          style={{ bottom: -4, transform: "translate(-50%, 42%)" }}
        >
          <PremiumIconWell Icon={Icon} size="sm" />
        </span>
      </span>

      <span className="px-0.5 text-center">
        <span
          className="block text-[13px] font-extrabold leading-tight"
          style={{ color: selected ? BRAND : PREMIUM.ink }}
        >
          {def.title}
        </span>
        <span className="mt-0.5 block text-[10px] leading-tight line-clamp-2" style={{ color: PREMIUM.muted }}>
          {def.subtitle}
        </span>
      </span>
    </button>
  );
}

/**
 * Reference-exact hero: blurred interior photo + floating glass search pill.
 */
function CategoryHeroSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div
      className="relative -mx-4 mb-5 overflow-hidden gb-premium-enter"
      style={{
        minHeight: "calc(168px + env(safe-area-inset-top))",
        borderBottomLeftRadius: PREMIUM.radius.xl,
        borderBottomRightRadius: PREMIUM.radius.xl,
        boxShadow: PREMIUM.shadow.glass,
      }}
    >
      <div className="absolute inset-0">
        <img
          src={heroAtmosphereImg}
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          fetchPriority="low"
          className="h-full w-full object-cover scale-[1.06]"
          style={{
            objectPosition: "68% 42%",
            backgroundColor: BRAND,
            filter: "blur(1.5px) saturate(1.08) brightness(1.05)",
          }}
        />
      </div>

      <div
        className="absolute inset-0"
        style={{
          background: `
            linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(244,246,248,0.15) 40%, rgba(244,246,248,0.72) 100%),
            linear-gradient(105deg, rgba(14,107,90,0.22) 0%, transparent 55%)
          `,
        }}
      />

      <div
        className="relative flex min-h-[inherit] flex-col justify-end gap-3 px-4 pt-[calc(env(safe-area-inset-top)+18px)] pb-5"
      >
        <PremiumSearchField value={value} onChange={onChange} />
      </div>
    </div>
  );
}

/* -------------------- Main -------------------- */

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

/** Instant stage list from the static catalog — no network wait for first paint. */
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
  const navigate = useNavigate();
  const { categories: appCategories, user, authReady } = useApp();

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

  // Start with static stages so the grid never flashes empty/skeleton.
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

  const handleProjectChange = (id: UiProjectType) => {
    setSelectedProject(id);
  };

  const openStage = (stageKey: string) => {
    navigate(`/resident/categories/stages?type=${selectedProject}&stage=${stageKey}`);
  };

  const signedInResident = authReady && !!user && user.role === "resident";
  const navItems = signedInResident
    ? [
        { to: "/resident", label: "בית", icon: HomeIcon },
        { to: "/resident/deals", label: "עסקאות", icon: Tag },
        { to: "/resident/categories", label: "קטגוריות", icon: LayoutGrid },
        { to: "/resident/search", label: "חיפוש", icon: Search },
        { to: "/resident/profile", label: "פרופיל", icon: User },
      ]
    : [
        { to: HOME_PATH, label: "בית", icon: HomeIcon, match: (p: string) => p === "/" || p === "/home" },
        { to: "/deals", label: "עסקאות", icon: Tag, match: (p: string) => p.startsWith("/deals") || p.startsWith("/resident/deals") },
        { to: "/categories", label: "קטגוריות", icon: LayoutGrid, match: (p: string) => p.startsWith("/categories") || p.startsWith("/resident/categories") },
        { to: "/search", label: "חיפוש", icon: Search, match: (p: string) => p.startsWith("/search") || p.startsWith("/resident/search") },
        { to: "/auth", label: "פרופיל", icon: User, match: (p: string) => p.startsWith("/auth") || p.startsWith("/resident/profile") },
      ];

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
        className="gb-premium-page min-h-screen min-h-[100dvh] w-full"
        style={{ fontFamily: "'Heebo', system-ui, sans-serif", color: PREMIUM.ink }}
      >
        <div
          className="mx-auto w-full max-w-[var(--app-max-w)] px-4"
          style={{
            paddingBottom: "calc(env(safe-area-inset-bottom) + var(--nav-h) + 36px)",
          }}
        >
          <div className="relative">
            <CategoryHeroSearch value={query} onChange={setQuery} />
          </div>

          {query.trim() ? (
            <div
              className="gb-premium-enter overflow-hidden"
              style={{
                borderRadius: PREMIUM.radius.lg,
                background: PREMIUM.grad.card,
                boxShadow: PREMIUM.shadow.glass,
                border: "1px solid rgba(255,255,255,0.65)",
              }}
            >
              {searching ? (
                <div className="p-6 text-center text-[13px] font-medium" style={{ color: PREMIUM.muted }}>
                  מחפש…
                </div>
              ) : catalogHits.length === 0 ? (
                <div className="p-6 text-center text-[13px] font-medium" style={{ color: PREMIUM.muted }}>
                  לא נמצאו תוצאות
                </div>
              ) : (
                <ul className="py-1.5">
                  {catalogHits.slice(0, 8).map((h) => {
                    const HitIcon = iconForCategory(h.id, h.name);
                    return (
                      <li key={h.id}>
                        <Link
                          to={`/resident/categories/${h.id}`}
                          className="flex items-center gap-3 px-3.5 py-3 active:scale-[0.99] transition-transform"
                        >
                          <PremiumIconWell Icon={HitIcon} size="sm" />
                          <span className="min-w-0 flex-1 text-right">
                            <span
                              className="block truncate text-[15px] font-extrabold leading-6"
                              style={{ color: PREMIUM.ink }}
                            >
                              {h.name}
                            </span>
                            {h.path && (
                              <span className="block truncate text-[11px] font-medium" style={{ color: PREMIUM.muted }}>
                                {h.path}
                              </span>
                            )}
                          </span>
                          <ChevronLeft className="h-4 w-4 shrink-0" style={{ color: PREMIUM.muted }} strokeWidth={2.2} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <>
              <div className="mb-7 flex items-start justify-between gap-1.5 px-0.5 gb-premium-enter gb-premium-enter-delay-1">
                {PROJECT_TYPES.map((def) => (
                  <ProjectTypeCircle
                    key={def.id}
                    def={def}
                    selected={def.id === selectedProject}
                    onSelect={() => handleProjectChange(def.id)}
                  />
                ))}
              </div>

              <section className="gb-premium-enter gb-premium-enter-delay-2">
                <div className="mb-3.5 flex items-center justify-between">
                  <h2 className="m-0 text-[17px] font-extrabold tracking-tight" style={{ color: PREMIUM.ink }}>
                    קטגוריות מובילות
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      const first = filtered[0];
                      if (first) openStage(first.key);
                    }}
                    className="gb-premium-btn-lit inline-flex items-center gap-0.5 rounded-full px-3 py-1.5 text-[12.5px] font-extrabold active:scale-95 transition-transform"
                    style={{
                      color: BRAND,
                      background: PREMIUM.grad.brandSoft,
                      boxShadow: PREMIUM.shadow.neuOut,
                      transition: PREMIUM.motion.press,
                    }}
                  >
                    הצג הכל
                    <ChevronLeft size={14} strokeWidth={2.5} />
                  </button>
                </div>

                {errorMsg && (
                  <div
                    className="mb-3 flex items-center justify-between gap-3 px-3 py-2.5 text-[11px] font-medium"
                    style={{
                      borderRadius: PREMIUM.radius.sm,
                      background: "linear-gradient(180deg,#FFF9E8,#FFF3D1)",
                      color: "#7A5A12",
                      boxShadow: PREMIUM.shadow.neuOut,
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
                  <div className="grid grid-cols-3 gap-3.5">
                    {filtered.map((s, i) => {
                      const wide = s.key === "turnkey";
                      return (
                        <div
                          key={s.key}
                          className={cnEnter(i)}
                          style={wide ? { gridColumn: "span 2" } : undefined}
                        >
                          <PremiumCategoryTile
                            title={s.title}
                            Icon={iconForStage(s.key)}
                            count={countsReady ? s.serviceCount : undefined}
                            countUnit="קטגוריות"
                            onClick={() => openStage(s.key)}
                            wide={wide}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {!errorMsg && filtered.length > 0 && (
                <aside
                  className="mt-7 flex items-stretch overflow-hidden gb-premium-enter gb-premium-enter-delay-3"
                  style={{
                    borderRadius: PREMIUM.radius.lg,
                    background: PREMIUM.grad.card,
                    boxShadow: PREMIUM.shadow.neuOut,
                    border: "1px solid rgba(255,255,255,0.9)",
                  }}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3 p-4 text-right">
                    <PremiumIconWell Icon={ShieldCheck} size="md" />
                    <div className="min-w-0">
                      <strong className="mb-0.5 block text-[15px] leading-snug" style={{ color: BRAND }}>
                        ספקים מאומתים
                      </strong>
                      <span className="block text-[12.5px] leading-snug" style={{ color: PREMIUM.muted }}>
                        שקט נפשי לכל שלב בפרויקט
                      </span>
                    </div>
                  </div>
                  <div
                    className="relative w-[124px] shrink-0 overflow-hidden"
                    style={{ boxShadow: "inset 10px 0 18px -12px rgba(15,23,42,0.22)" }}
                  >
                    <img
                      src={finishesImg}
                      alt=""
                      className="h-full min-h-[104px] w-full object-cover object-center"
                    />
                    <span
                      className="pointer-events-none absolute inset-0"
                      style={{ background: PREMIUM.grad.specular, opacity: 0.4 }}
                      aria-hidden
                    />
                  </div>
                </aside>
              )}
            </>
          )}
        </div>

        {signedInResident && <DesktopSidebar role="resident" />}
        <PremiumFloatingNav items={navItems} />
      </div>
    </>
  );
}

function cnEnter(index: number) {
  if (index < 3) return "gb-premium-enter";
  if (index < 6) return "gb-premium-enter gb-premium-enter-delay-1";
  return "gb-premium-enter gb-premium-enter-delay-2";
}
