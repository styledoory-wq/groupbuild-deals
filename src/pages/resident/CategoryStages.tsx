import "./nested-catalog.css";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Home as HomeIcon } from "lucide-react";
import { BottomNav } from "@/components/layout/BottomNav";
import { PremiumCategoryTile } from "@/components/premium";
import { useApp } from "@/store/AppStore";
import { supabase } from "@/integrations/supabase/client";
import { cachedQuery, getCachedValue } from "@/lib/clientCache";
import { PROJECT_TYPE_META, stageMeta, type ProjectType } from "@/lib/stageCatalog";
import { NEW_BUILD_ARTWORK } from "@/lib/catalogArtwork";
import { premiumCategoryImage, premiumStageImage } from "@/lib/premiumStageIcons";
import {
  loadCategoryProjectStages,
  peekCategoryProjectStages,
  type StageRow,
} from "@/lib/supplierCatalog";

interface SupplierLite { id: string; categories: string[] }
type SupplierRow = { id: string; categories: string[] | null };
type SupplierCategoryRow = { supplier_id: string; category_id: string };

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

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await loadCategoryProjectStages();
        if (cancelled) return;
        const { sk, ids } = resolveStageCats(rows, type, stageKeyParam);
        setResolvedStageKey(sk);
        setCatIds(ids);
      } catch {
        let sk = stageKeyParam;
        if (!sk) {
          const { data: first } = await supabase
            .from("category_project_stages")
            .select("stage_key,display_order")
            .eq("project_type", type)
            .order("display_order", { ascending: true })
            .limit(1);
          sk = first?.[0]?.stage_key ?? "";
        }
        if (cancelled) return;
        setResolvedStageKey(sk);
        if (!sk) { setCatIds([]); return; }
        const { data } = await supabase
          .from("category_project_stages")
          .select("category_id,display_order")
          .eq("project_type", type)
          .eq("stage_key", sk)
          .order("display_order", { ascending: true });
        if (cancelled) return;
        setCatIds((data ?? []).map((r: { category_id: string }) => r.category_id));
      }
    })();
    return () => { cancelled = true; };
  }, [type, stageKeyParam]);

  const cached = getCachedValue<SupplierLite[]>("categories:suppliers:v2", 5 * 60_000);
  const [suppliers, setSuppliers] = useState<SupplierLite[]>(() => cached ?? []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await cachedQuery<SupplierLite[]>("categories:suppliers:v2", async () => {
        const { data } = await supabase
          .from("suppliers")
          .select("id,categories")
          .eq("is_active", true).eq("is_deleted", false)
          .in("approval_status", ["approved", "active"]);
        const rows = ((data ?? []) as SupplierRow[]).map((s) => ({ id: s.id, categories: s.categories ?? [] }));
        const ids = rows.map((s) => s.id);
        const { data: joins } = ids.length
          ? await supabase.from("supplier_categories").select("supplier_id,category_id").in("supplier_id", ids)
          : { data: [] };
        const by: Record<string, string[]> = {};
        ((joins ?? []) as SupplierCategoryRow[]).forEach((r) => { (by[r.supplier_id] ||= []).push(r.category_id); });
        return rows.map((s) => ({ id: s.id, categories: by[s.id]?.length ? by[s.id] : s.categories }));
      }, 5 * 60_000);
      if (!cancelled) setSuppliers(data);
    })();
    return () => { cancelled = true; };
  }, []);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    suppliers.forEach((s) => (s.categories ?? []).forEach((c) => { map[c] = (map[c] ?? 0) + 1; }));
    return map;
  }, [suppliers]);

  const stageInfo = stageMeta(type, resolvedStageKey);
  const stageArtwork = type === "new" ? NEW_BUILD_ARTWORK[resolvedStageKey] : undefined;
  const stageIcon = stageArtwork ?? premiumStageImage(resolvedStageKey);

  const services = useMemo(() => {
    return catIds.flatMap((id) => {
      const c = categories.find((cc) => cc.id === id);
      if (!c) return [];
      return [{
        id,
        name: c.name,
        count: counts[id] ?? 0,
      }];
    });
  }, [catIds, categories, counts]);

  return (
    <div
      dir="rtl"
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
            aria-label="חזרה"
            className="gb-category-card !min-h-0 !w-11 !h-11 !p-0 !rounded-full"
          >
            <ChevronRight className="h-5 w-5" style={{ color: "var(--text-primary)" }} strokeWidth={2.5} />
          </button>
          <div className="text-center">
            <p className="text-[11px] font-bold leading-tight" style={{ color: "var(--text-secondary)" }}>
              {typeMeta.label}
            </p>
            <h1 className="text-[18px] font-extrabold leading-tight" style={{ color: "var(--text-primary)" }}>
              {stageInfo.title}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate("/resident")}
            aria-label="בית"
            className="w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition-transform"
            style={{ background: "rgba(49,89,75,0.10)", color: "var(--brand-primary)" }}
          >
            <HomeIcon className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        <div className="text-[11.5px] mb-4 flex items-center gap-1.5 flex-wrap" style={{ color: "var(--text-secondary)" }}>
          <button type="button" onClick={() => navigate("/resident/categories")} className="font-medium" style={{ color: "var(--brand-primary)" }}>
            {typeMeta.label}
          </button>
          <ChevronLeft className="h-3 w-3 shrink-0" />
          <span className="font-extrabold" style={{ color: "var(--text-primary)" }}>{stageInfo.title}</span>
        </div>

        <div className="gb-category-card gb-card--wide gb-nested-hero mb-5 !w-full !cursor-default" style={{ pointerEvents: "none" }}>
          {stageIcon ? (
            <img src={stageIcon} alt="" className={`gb-nested-art ${stageArtwork ? "" : "gb-nested-art--icon"}`} width={144} height={112} decoding="async" />
          ) : null}
          <span className="min-w-0 flex-1 text-right">
            <span className="gb-card-title !text-[16px] !leading-tight block">{stageInfo.title}</span>
            <span className="gb-card-subtitle block mt-0.5">בחר שירות ונציג לך את הספקים המומלצים</span>
          </span>
        </div>

        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[16px] font-extrabold m-0" style={{ color: "var(--text-primary)" }}>שירותים בתחום</h3>
          <span className="text-[12px] font-semibold" style={{ color: "var(--text-secondary)" }}>{services.length} קטגוריות</span>
        </div>

        {services.length === 0 ? (
          <div className="gb-category-card !h-auto !py-6 !cursor-default" style={{ pointerEvents: "none" }}>
            <span className="gb-card-subtitle">שירותים יתווספו בקרוב בשלב זה</span>
          </div>
        ) : (
          <div className="categories-grid gb-nested-grid">
            {services.map((c, i) => (
              <PremiumCategoryTile
                key={c.id}
                title={c.name}
                iconSrc={premiumCategoryImage(c.id, c.name)}
                count={c.count}
                countUnit="ספקים"
                eager={i < 6}
                onClick={() => navigate(`/resident/categories/${c.id}`)}
              />
            ))}
          </div>
        )}
      </div>

      <BottomNav role="resident" />
    </div>
  );
}
