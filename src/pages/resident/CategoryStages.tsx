import { useLocale } from "@/lib/i18n/LocaleProvider";
import { ContextGuideCard } from "@/components/resident/ContextGuideCard";
import { guideForStage } from "@/lib/guides/guideCatalog";
import "./nested-catalog.css";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Home as HomeIcon } from "lucide-react";
import { BottomNav } from "@/components/layout/BottomNav";
import { PremiumCategoryTile } from "@/components/premium";
import { CatalogArtwork } from "@/components/premium/CatalogArtwork";
import { useApp } from "@/store/AppStore";
import { getCachedValue } from "@/lib/clientCache";
import { PROJECT_TYPE_META, stageMeta, type ProjectType } from "@/lib/stageCatalog";
import { premiumCategoryImage, premiumStageImage } from "@/lib/premiumStageIcons";
import {
  loadCategoryProjectStages,
  loadFullSuppliersCached,
  peekCategoryProjectStages,
  type StageRow,
} from "@/lib/supplierCatalog";

interface SupplierLite { id: string; categories: string[] }

function resolveStageCats(rows: StageRow[], type: ProjectType, stageKeyParam: string) {
  const forType = rows
    .filter((r) => r.project_type === type)
    .sort((a, b) => a.display_order - b.display_order);
  const sk = stageKeyParam || forType[0]?.stage_key || "";
  const ids = sk
    ? forType.filter((r) => r.stage_key === sk).map((r) => r.category_id)
    : [];
  return { sk, ids };
}

export default function CategoryStages() {
  const { t: tr, dir: localeDir } = useLocale();
  const { categories } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const type = ((params.get("type") as ProjectType) || "new") as ProjectType;
  const stageKeyParam = params.get("stage") || "";
  const typeMeta = PROJECT_TYPE_META[type] ?? PROJECT_TYPE_META.new;

  const seeded = (() => {
    const rows = peekCategoryProjectStages();
    return rows ? resolveStageCats(rows, type, stageKeyParam) : null;
  })();
  const [catIds, setCatIds] = useState<string[]>(() => seeded?.ids ?? []);
  const [resolvedStageKey, setResolvedStageKey] = useState<string>(seeded?.sk || stageKeyParam);

  const [stageLoading, setStageLoading] = useState(!seeded);
  const [stageError, setStageError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const cached = peekCategoryProjectStages();
    if (cached) {
      const { sk, ids } = resolveStageCats(cached, type, stageKeyParam);
      setResolvedStageKey(sk); setCatIds(ids);
    } else { setStageLoading(true); setCatIds([]); setResolvedStageKey(stageKeyParam); }
    setStageError(false);
    loadCategoryProjectStages().then(rows => {
      if (cancelled) return;
      const { sk, ids } = resolveStageCats(rows, type, stageKeyParam);
      setResolvedStageKey(sk); setCatIds(ids);
    }).catch(() => { if (!cancelled) setStageError(true); })
      .finally(() => { if (!cancelled) setStageLoading(false); });
    return () => { cancelled = true; };
  }, [type, stageKeyParam, retry]);

  const cached = getCachedValue<SupplierLite[]>("categories:suppliers:v2", 5 * 60_000);
  const [suppliers, setSuppliers] = useState<SupplierLite[]>(() => cached ?? []);
  const [countsReady, setCountsReady] = useState(!!cached);
  useEffect(() => {
    let cancelled = false;
    loadFullSuppliersCached().then(rows => {
      if (!cancelled) { setSuppliers(rows.map(r => ({ id: r.id, categories: r.categories || [] }))); setCountsReady(true); }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    suppliers.forEach((s) => (s.categories ?? []).forEach((c) => { map[c] = (map[c] ?? 0) + 1; }));
    return map;
  }, [suppliers]);

  const stageInfo = stageMeta(type, resolvedStageKey);
  const stageIcon = premiumStageImage(resolvedStageKey);

  const services = useMemo(() => {
    return catIds.flatMap((id) => {
      const c = categories.find((cc) => cc.id === id);
      if (!c) return [];
      return [{
        id,
        name: c.name,
        count: countsReady ? counts[id] ?? 0 : undefined,
      }];
    });
  }, [catIds, categories, counts, countsReady]);

  return (
    <div
      dir={localeDir}
      className="gb-nested-catalog min-h-screen min-h-[100dvh] w-full"
      style={{ fontFamily: "var(--font-family)", color: "var(--text-primary)", background: "var(--page-bg)" }}
    >
      <div
        className="mx-auto w-full max-w-[var(--app-max-w)]"
        style={{
          paddingInline: "var(--page-padding)",
          paddingTop: "calc(env(safe-area-inset-top) + 16px)",
          paddingBottom: "calc(env(safe-area-inset-bottom) + var(--dock-height) + 24px)",
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => navigate("/resident/categories")}
            aria-label={tr("חזרה")}
            className="gb-category-card !min-h-0 !w-11 !h-11 !p-0 !rounded-full"
          >
            <ChevronRight className="h-5 w-5" style={{ color: "var(--text-primary)" }} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            onClick={() => navigate("/resident")}
            aria-label={tr("בית")}
            className="w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition-transform"
            style={{ background: "rgba(49,89,75,0.10)", color: "var(--brand-primary)" }}
          >
            <HomeIcon className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        <div className="text-[11.5px] mb-4 flex items-center gap-1.5 flex-wrap" style={{ color: "var(--text-secondary)" }}>
          <button type="button" onClick={() => navigate("/resident/categories")} className="font-medium" style={{ color: "var(--brand-primary)" }}>
            {tr(typeMeta.label)}
          </button>
          <ChevronLeft className="h-3 w-3 shrink-0" />
          <span className="font-extrabold" style={{ color: "var(--text-primary)" }}>{tr(stageInfo.title)}</span>
        </div>

        <div className="gb-category-card gb-card--wide gb-nested-hero mb-5 !w-full !cursor-default" style={{ pointerEvents: "none" }}>
          {stageIcon ? (
            <CatalogArtwork src={stageIcon} alt="" className="gb-nested-art" width={240} height={174} sizes="(min-width: 1024px) 360px, 240px" eager />
          ) : null}
          <span className="min-w-0 flex-1 text-right">
            <h1 className="gb-card-title !text-[22px] !leading-tight block">{tr(stageInfo.title)}</h1>
            <span className="gb-card-subtitle block mt-0.5">{tr("בחר שירות ונציג לך את הספקים המומלצים")}</span>
          </span>
        </div>

        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[16px] font-extrabold m-0" style={{ color: "var(--text-primary)" }}>{tr("שירותים בתחום")}</h3>
          <span className="text-[12px] font-semibold" style={{ color: "var(--text-secondary)" }}>{stageLoading ? tr("טוען…") : services.length + " " + tr("קטגוריות")}</span>
        </div>

        {stageLoading ? <p className="p-6 text-center text-sm">{tr("טוען שירותים…")}</p> : stageError ? <div className="p-5 text-center"><p>{tr("לא ניתן לטעון את התחום כרגע.")}</p><button className="underline mt-2" onClick={() => setRetry(n => n+1)}>{tr("נסה שוב")}</button></div> : services.length === 0 ? (
          <div className="gb-category-card !h-auto !py-6 !cursor-default" style={{ pointerEvents: "none" }}>
            <span className="gb-card-subtitle">{tr("שירותים יתווספו בקרוב בשלב זה")}</span>
          </div>
        ) : (
          <div className="categories-grid gb-nested-grid">
            {services.map((c, i) => (
              <PremiumCategoryTile
                key={c.id}
                title={c.name}
                iconSrc={premiumCategoryImage(c.id, c.name)}
                count={c.count}
                countUnit={tr("ספקים")}
                eager={i < 6}
                onClick={() => navigate(`/resident/categories/${c.id}`)}
              />
            ))}
          </div>
        )}
        <div className="mt-6"><ContextGuideCard guide={guideForStage(resolvedStageKey)} /></div>
      </div>

      <BottomNav role="resident" />
    </div>
  );
}
