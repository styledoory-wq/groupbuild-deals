import { useLocale } from "@/lib/i18n/LocaleProvider";
import "@/styles/resident-dashboard-focus.css";
import { ContextGuideCard } from "@/components/resident/ContextGuideCard";
import { guideForProject } from "@/lib/guides/guideCatalog";
import "@/styles/resident-refinement.css";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapPin, Sparkles, Users, Search,
  PencilRuler, Hammer, Plug, ShieldCheck, Palette, ChefHat, Trees, KeyRound, Calculator,
  TrendingUp, Check, ChevronLeft, Heart, Ticket, Building2, Plus, ClipboardList, HelpCircle, FileText,
} from "lucide-react";
import { BottomNav } from "@/components/layout/BottomNav";
import { SupportButton } from "@/components/SupportButton";
import { BrandMark } from "@/components/BrandLogo";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { useApp, formatILS } from "@/store/AppStore";
import { summarizeProject, type ProjectSummary } from "@/lib/projectStore";
import { useProjectData } from "@/lib/projectData";
import { isShowcase, SHOWCASE_PROJECT_INFO, SHOWCASE_BUDGET } from "@/lib/showcase";
import { supabase } from "@/integrations/supabase/client";
import { fetchDealJoinerCounts } from "@/lib/dealCounts";
import { type StageId } from "@/lib/designSystem";
import { getJourney, type JourneyId, VALID_JOURNEY_IDS } from "@/lib/journeys";
import { QuoteRequestSheet } from "@/components/committee/QuoteRequestSheet";
import { HelpButton } from "@/components/OnboardingFlow";
import { SmartImg } from "@/components/ui/SmartImg";
import { getStagesLite } from "@/lib/projectStagesLite";
import { premiumStageImage } from "@/lib/premiumStageIcons";
import { PROJECT_ARTWORK, approvedArtwork } from "@/lib/catalogArtwork";
import { InviteSupplierCard } from "@/components/resident/InviteSupplierCard";
import { InviteSupplierSheet } from "@/components/resident/InviteSupplierSheet";
import { getCreditSummary } from "@/lib/supplierReferral";
import { peekDealsList } from "@/lib/dealsListCache";

const STAGES: { id: StageId; title: string; description: string; icon: typeof PencilRuler; dbStage?: string }[] = [
  { id: "planning",     title: "תכנון ועיצוב",       description: "אדריכלות ועיצוב פנים",            icon: PencilRuler, dbStage: "planning" },
  { id: "structure",    title: "שלד ובנייה",          description: "קונסטרוקציה ואיטום",              icon: Hammer,      dbStage: "structure" },
  { id: "systems",      title: "מערכות הבית",         description: "חשמל, אינסטלציה, מיזוג",          icon: Plug,        dbStage: "systems" },
  { id: "openings",     title: "פתחים ובטחון",        description: "דלתות וחלונות",                    icon: ShieldCheck, dbStage: "openings" },
  { id: "finishes",     title: "גמרים",                description: "ריצוף וצבע",                        icon: Palette,     dbStage: "finishes" },
  { id: "kitchen-bath", title: "מטבחים ואמבטיות",     description: "מטבח וחדרי רחצה",                 icon: ChefHat,     dbStage: "kitchen-bath" },
  { id: "outdoor",      title: "חצר ופיתוח",          description: "גינון וגדרות",                     icon: Trees,       dbStage: "outdoor" },
  { id: "moving",       title: "כניסה לבית",          description: "הובלה וריהוט",                     icon: KeyRound,    dbStage: "moving" },
];

interface MiniDeal {
  id: string;
  title: string;
  cover_image_url: string | null;
  supplier_name: string | null;
  discount_percentage?: number | null;
  deposit_required?: boolean | null;
  deposit_amount?: number | null;
  created_at?: string;
  joiners?: number;
}

function seedAreaDeals(): MiniDeal[] {
  const cached = peekDealsList("all");
  if (!cached?.deals?.length) return [];
  return cached.deals
    .filter((d) => d.status === "active")
    .slice(0, 5)
    .map((d) => ({
      id: d.id,
      title: d.title,
      cover_image_url: d.cover_image_url,
      supplier_name: d.supplier_name,
      discount_percentage: d.discount_percentage,
      joiners: cached.counts[d.id] ?? 0,
    }));
}

type FeedItem =
  | { kind: "deal"; deal: MiniDeal }
  | { kind: "activity"; dealId: string; dealTitle: string; joiners: number };

export default function ResidentDashboard() {
  const { t: tr, dir: localeDir } = useLocale();
  const navigate = useNavigate();
  const { user, authReady } = useApp();

  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [projectName, setProjectName] = useState("");
  const [currentStage, setCurrentStage] = useState<StageId>("planning");
  const [journey, setJourney] = useState<JourneyId>("new_build");
  const [areaDeals, setAreaDeals] = useState<MiniDeal[]>(() => seedAreaDeals());
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [dataReady, setDataReady] = useState(false);
  const [feedLoading, setFeedLoading] = useState(() => seedAreaDeals().length === 0);
  const [areaSuppliersCount, setAreaSuppliersCount] = useState(0);
  const [joinedCount, setJoinedCount] = useState(0);
  const [estimatedSavings, setEstimatedSavings] = useState(0);
  const [isCommittee, setIsCommittee] = useState(false);
  const [committeeStats, setCommitteeStats] = useState<{ active_deals: number; joiners: number; savings: number } | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [requestHelpOpen, setRequestHelpOpen] = useState(false);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [suppliers, setSuppliers] = useState<{ id: string; business_name: string; categories?: string[] | null }[]>([]);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [showInviteCard, setShowInviteCard] = useState(false);
  const [inviteRewardAmount, setInviteRewardAmount] = useState(0);

  useEffect(() => {
    if (!authReady || !user?.id) return;
    let cancelled = false;
    // A stalled secondary query must not leave the entire home in a perpetual loading state.
    const timeout = window.setTimeout(() => {
      if (!cancelled) { cancelled = true; setLoadError(true); setFeedLoading(false); }
    }, 20000);
    (async () => {
      try {
        setLoadError(false);
        setDataReady(false);
        if (areaDeals.length === 0) setFeedLoading(true);
        const uid = user.id;
        const { data: prof, error: profileError } = await supabase
          .from("profiles")
          .select("full_name,city,project_id,city_id,region_id,current_stage,journey")
          .eq("id", uid).maybeSingle();

        if (profileError) throw profileError;
        const jrRaw = (prof as { journey?: string | null } | null)?.journey ?? "new_build";
        const jr = (VALID_JOURNEY_IDS.includes(jrRaw as JourneyId) ? jrRaw : "new_build") as JourneyId;

        const fname = prof?.full_name ?? user.name ?? "דייר";
        const cityName = prof?.city ?? "";
        if (cancelled) return;
        setFullName(fname); setCity(cityName); setJourney(jr);
        let regionId: string | null = (prof?.region_id as string | null) ?? null;

        const [cityResult, projectResult] = await Promise.all([
          prof?.city_id
            ? supabase.from("cities").select("council_id,region_id").eq("id", prof.city_id).maybeSingle()
            : Promise.resolve({ data: null }),
          prof?.project_id
            ? supabase.from("projects").select("current_stage").eq("id", prof.project_id).maybeSingle()
            : Promise.resolve({ data: null }),
        ]);

        const cityRow = cityResult.data;
        const councilId: string | null = (cityRow?.council_id as string | null) ?? null;
        if (cityRow?.region_id) regionId = (cityRow.region_id as string | null) ?? regionId;

        const journeyMeta = getJourney(jr);
        const journeyStageIds = journeyMeta.stages as string[];
        const validIds = STAGES.map((s) => s.id) as string[];
        const profStage = (prof?.current_stage as string | undefined) ?? "";
        const projStage = (projectResult.data?.current_stage as string | undefined) ?? "";
        // Pick a stage that's valid for this journey. Single-purchase has no stages -> no filter.
        const allowed = journeyStageIds.length ? journeyStageIds : validIds;
        const chosen = (allowed.includes(profStage) ? profStage : allowed.includes(projStage) ? projStage : (allowed[0] ?? "planning")) as StageId;
        const stage: StageId = chosen;
        // NOTE: intentionally do NOT pass _stage_filter — categories.stage is not
        // always populated, and strict stage matching hides valid deals. We surface
        // all matching-by-location deals and let the user browse.
        void stage;

        const { resolveMyProjectId } = await import("@/lib/projectClient");
        const sharedPid = await resolveMyProjectId(uid);
        const paidDepositsQ = supabase.from("deposits").select("deal_id").eq("status", "paid").eq("is_deleted", false);
        const freeInterestsQ = supabase.from("deal_interests").select("deal_id").eq("is_deleted", false).in("status", ["interested", "approved", "committed", "joined"]);

        const [matchesResult, directCityDealsResult, citySupResult, councilSupResult, regionSupResult, nationwideResult, paidDepositsResult, freeInterestsResult] = await Promise.all([
          supabase.rpc("get_matching_deals_for_user", { _limit: 12 }),
          // Deal-level coverage is the strongest signal. This also supports older
          // resident profiles that have a city name but no normalized city_id.
          cityName
            ? supabase
                .from("deals")
                .select("id")
                .eq("status", "active")
                .eq("is_deleted", false)
                .overlaps("service_areas", [cityName])
                .order("created_at", { ascending: false })
                .limit(12)
            : Promise.resolve({ data: [] }),
          prof?.city_id ? supabase.from("supplier_cities").select("supplier_id").eq("city_id", prof.city_id) : Promise.resolve({ data: [] }),
          councilId ? supabase.from("supplier_councils").select("supplier_id").eq("council_id", councilId) : Promise.resolve({ data: [] }),
          regionId ? supabase.from("supplier_regions").select("supplier_id").eq("region_id", regionId) : Promise.resolve({ data: [] }),
          supabase.from("suppliers").select("id").eq("serves_all_country", true).eq("is_active", true).eq("is_deleted", false).in("approval_status", ["approved", "active"]),
          sharedPid ? paidDepositsQ.eq("project_id", sharedPid) : paidDepositsQ.eq("user_id", uid),
          sharedPid ? freeInterestsQ.eq("project_id", sharedPid) : freeInterestsQ.eq("user_id", uid),
        ]);


        for (const result of [cityResult, projectResult, matchesResult, directCityDealsResult, citySupResult, councilSupResult, regionSupResult, nationwideResult, paidDepositsResult, freeInterestsResult]) {
          if ("error" in result && result.error) throw result.error;
        }
        const directCityDealIds = ((directCityDealsResult.data ?? []) as { id: string }[]).map((d) => d.id);
        const rpcDealIds = ((matchesResult.data ?? []) as { deal_id: string }[]).map((m) => m.deal_id);
        // Exact deal-area matches come first, followed by broader supplier/location matches.
        const dealIds = Array.from(new Set([...directCityDealIds, ...rpcDealIds]));
        console.log("[Dashboard/ForYou] user location", { cityId: prof?.city_id, councilId, regionId, cityName });
        console.log("[Dashboard/ForYou] matched deals:", { directCity: directCityDealIds.length, total: dealIds.length, rpcError: matchesResult.error ?? "" });

        // Fallback: if location match returns nothing, surface latest active deals so the card
        // is never empty when active deals exist in the system.
        let usedFallback = false;
        let effectiveDealIds = dealIds;
        if (effectiveDealIds.length === 0) {
          const { data: fbDeals, error: fbErr } = await supabase
            .from("deals")
            .select("id")
            .eq("status", "active")
            .eq("is_deleted", false)
            .order("created_at", { ascending: false })
            .limit(8);
          if (fbErr) throw fbErr;
          effectiveDealIds = ((fbDeals ?? []) as { id: string }[]).map((d) => d.id);
          usedFallback = effectiveDealIds.length > 0;
          console.log("[Dashboard/ForYou] fallback active deals:", effectiveDealIds.length);
        }
        const supplierIds = new Set<string>();
        (citySupResult.data ?? []).forEach((r: { supplier_id: string }) => supplierIds.add(r.supplier_id));
        (councilSupResult.data ?? []).forEach((r: { supplier_id: string }) => supplierIds.add(r.supplier_id));
        (regionSupResult.data ?? []).forEach((r: { supplier_id: string }) => supplierIds.add(r.supplier_id));
        (nationwideResult.data ?? []).forEach((r: { id: string }) => supplierIds.add(r.id));
        const paidDealIds = ((paidDepositsResult.data ?? []) as { deal_id: string }[]).map((i) => i.deal_id);
        const candidateFreeDealIds = Array.from(new Set(((freeInterestsResult.data ?? []) as { deal_id: string }[]).map((i) => i.deal_id)));
        let freeDealIds: string[] = [];
        if (candidateFreeDealIds.length) {
          const { data: freeDeals, error: freeDealsError } = await supabase
            .from("deals")
            .select("id,deposit_required,deposit_amount")
            .in("id", candidateFreeDealIds)
            .eq("is_deleted", false);
          if (freeDealsError) throw freeDealsError;
          freeDealIds = ((freeDeals ?? []) as { id: string; deposit_required: boolean | null; deposit_amount: number | null }[])
            .filter((d) => !d.deposit_required || Number(d.deposit_amount ?? 0) <= 0)
            .map((d) => d.id);
        }
        const joinedIds = Array.from(new Set([...paidDealIds, ...freeDealIds]));
        const joined = joinedIds.length;

        const [supCountRes, dealsRes, vouchersRes] = await Promise.all([
          supplierIds.size
            ? supabase.from("suppliers").select("id", { count: "exact", head: true })
                .in("id", Array.from(supplierIds)).eq("is_active", true).eq("is_deleted", false).in("approval_status", ["approved", "active"])
            : Promise.resolve({ count: 0 }),
          effectiveDealIds.length ? supabase.from("deals").select("id,title,supplier_id,cover_image_url,discount_percentage,deposit_required,deposit_amount,created_at,original_price,discounted_price").in("id", effectiveDealIds).eq("is_deleted", false).eq("status", "active") : Promise.resolve({ data: [] }),
          (sharedPid
            ? supabase.from("vouchers").select("deal_id").eq("project_id", sharedPid).in("status", ["issued", "active", "redeemed"])
            : supabase.from("vouchers").select("deal_id").eq("user_id", uid).in("status", ["issued", "active", "redeemed"])
          ),
        ]);

        for (const result of [supCountRes, dealsRes, vouchersRes]) {
          if ("error" in result && result.error) throw result.error;
        }
        // Savings count only deals that actually closed (voucher was issued to the resident).
        const voucherDealIds = Array.from(new Set(((vouchersRes.data ?? []) as { deal_id: string }[]).map((v) => v.deal_id)));
        let savings = 0;
        if (voucherDealIds.length) {
          const { data: completedDeals, error: completedDealsError } = await supabase
            .from("deals")
            .select("original_price,discounted_price")
            .in("id", voucherDealIds);
          if (completedDealsError) throw completedDealsError;
          savings = ((completedDeals ?? []) as { discounted_price: number | null; original_price: number | null }[])
            .reduce((sum, d) => {
              const before = Number(d.original_price ?? 0);
              const after = Number(d.discounted_price ?? 0);
              const diff = before > after ? before - after : 0;
              return sum + diff;
            }, 0);
        }

        const deals = (dealsRes.data ?? []) as { id: string; title: string; supplier_id: string; cover_image_url: string | null; discount_percentage: number | null; deposit_required: boolean | null; deposit_amount: number | null; created_at: string }[];
        let nextDeals: MiniDeal[] = [];
        if (deals.length) {
          const supIds = Array.from(new Set(deals.map((d) => d.supplier_id)));
          const [sups, joinerCounts] = await Promise.all([
            supabase.from("suppliers").select("id,business_name").in("id", supIds),
            fetchDealJoinerCounts(deals.map((d) => d.id)),
          ]);
          if (sups.error) throw sups.error;
          const sMap = new Map(((sups.data ?? []) as { id: string; business_name: string }[]).map((s) => [s.id, s.business_name]));
          nextDeals = deals.map((d) => ({
            id: d.id,
            title: d.title,
            cover_image_url: d.cover_image_url,
            supplier_name: sMap.get(d.supplier_id) ?? null,
            discount_percentage: d.discount_percentage,
            deposit_required: d.deposit_required,
            deposit_amount: d.deposit_amount,
            created_at: d.created_at,
            joiners: joinerCounts[d.id] ?? 0,
          }));
        }
        console.log("[Dashboard/ForYou] final deals shown:", nextDeals.length, usedFallback ? "(fallback: latest active)" : "(location-matched)");

        const pid = (prof?.project_id as string | null) ?? null;
        if (pid) {
          const { data: proj } = await supabase.from("projects").select("name").eq("id", pid).maybeSingle();
          if (!cancelled) setProjectName((proj as { name?: string } | null)?.name ?? "");
        }
        if (cancelled) return;
        setFullName(fname); setCity(cityName); setProjectId(pid);
        setCurrentStage(stage);
        setJourney(jr);
        setAreaDeals(nextDeals); setAreaSuppliersCount(supCountRes.count ?? 0); setJoinedCount(joined);
        setEstimatedSavings(savings);
        setDataReady(true);
        setFeedLoading(false);
      } catch (e) {
        console.error("[ResidentDashboard] load error", e);
        if (!cancelled) { setFeedLoading(false); setLoadError(true); }
      } finally { window.clearTimeout(timeout); }
    })();
    return () => { cancelled = true; window.clearTimeout(timeout); };
    // areaDeals seed is only for first paint — omit from deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.id, user?.name, retryCount]);

  // Detect committee role + load building stats
  useEffect(() => {
    if (!authReady || !user?.id) return;
    let cancelled = false;
    (async () => {
      const { data: roles } = await supabase
        .from("user_roles").select("role").eq("user_id", user.id);
      const isC = (roles ?? []).some((r) => (r as { role: string }).role === "committee");
      if (cancelled) return;
      setIsCommittee(isC);
      if (!isC) return;
      const { data: s } = await supabase.rpc("get_committee_dashboard" as never, {} as never);
      if (!cancelled && s) setCommitteeStats(s as unknown as { active_deals: number; joiners: number; savings: number });
    })();
    return () => { cancelled = true; };
  }, [authReady, user?.id]);

  // Referral program: only advertise a verified enabled, positive reward.
  useEffect(() => {
    if (!authReady || !user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const summary = await getCreditSummary();
        if (cancelled) return;
        const amount = Number(summary.reward_amount);
        setInviteRewardAmount(Number.isFinite(amount) && amount > 0 ? amount : 0);
        setShowInviteCard(summary.program_enabled === true && Number.isFinite(amount) && amount > 0);
      } catch {
        if (!cancelled) setShowInviteCard(false);
      }
    })();
    return () => { cancelled = true; };
  }, [authReady, user?.id]);

  // Load categories & suppliers when quote sheet opens
  useEffect(() => {
    if (!quoteOpen) return;
    let cancelled = false;
    (async () => {
      const [{ data: cats }, { data: sups }] = await Promise.all([
        supabase.from("categories").select("id,name").eq("is_active", true).order("name"),
        supabase.from("suppliers").select("id,business_name,categories").eq("is_active", true).eq("is_deleted", false).in("approval_status", ["approved", "active"]).order("business_name"),
      ]);
      if (cancelled) return;
      setCategories((cats ?? []) as { id: string; name: string }[]);
      setSuppliers((sups ?? []) as { id: string; business_name: string }[]);
    })();
    return () => { cancelled = true; };
  }, [quoteOpen]);

  const journeyMeta = useMemo(() => getJourney(journey), [journey]);
  const journeyStages = useMemo(
    () => STAGES.filter((s) => journeyMeta.stages.includes(s.id)),
    [journeyMeta]
  );
  const currentIdx = useMemo(() => Math.max(0, journeyStages.findIndex((s) => s.id === currentStage)), [currentStage, journeyStages]);
  const demo = isShowcase();
  const cloudProject = useProjectData(demo ? undefined : user?.id);
  const projectSummary = summarizeProject(demo ? { info: SHOWCASE_PROJECT_INFO, budget: SHOWCASE_BUDGET, budget_total: 320000, progress: {} } : cloudProject.isError ? null : cloudProject.row);
  const completionPct = projectSummary.tasksTotal > 0
    ? projectSummary.progressPct
    : (journeyStages.length ? Math.round(((currentIdx + 1) / journeyStages.length) * 100) : 0);

  const feedItems = useMemo<FeedItem[]>(() => {
    // Keep the home feed as a quick taste — up to 5 deals only, no interleaved activity rows.
    return areaDeals.slice(0, 5).map((d) => ({ kind: "deal", deal: d }) as FeedItem);
  }, [areaDeals]);

  return (
    <div dir={localeDir} className="gb-resident-dashboard min-h-screen min-h-[100dvh] w-full bg-[var(--page-bg)]">
      <div
        className="mx-auto w-full max-w-[var(--app-max-w)] pt-[env(safe-area-inset-top)]"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + var(--dock-height) + 24px)" }}
      >
        <header className="px-4 pt-4 pb-2 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <div dir="ltr" className="flex items-center gap-1.5 text-[#153e30] text-lg font-bold tracking-tight">
              <BrandMark className="h-8 w-8" /> GroupBuild
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => navigate("/resident/notifications")} className="h-11 w-11 rounded-full border border-[#ddd9ca] bg-[#fffdf8] flex items-center justify-center text-[#153e30]" aria-label={tr("התראות")}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
              </button>
              <SupportButton />
              <ProfileAvatar fallbackName={fullName || user?.name} />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-[13px] text-[var(--text-secondary)]">{tr("שלום,")}</p>
            <h1 className="text-[22px] font-semibold leading-tight text-[#153e30] break-words">{fullName || user?.name || tr("דייר")}</h1>
            {city && <button onClick={() => navigate("/resident/profile/edit")} className="mt-1 inline-flex items-center gap-1 text-sm text-[#31594B]"><MapPin className="h-3.5 w-3.5" /> {city}</button>}
          </div>
        </header>

        {loadError && (
          <div role="alert" className="mx-4 mt-3 rounded-xl border border-amber-300 p-3 text-sm">
            לא ניתן לעדכן את נתוני לוח הבקרה כרגע.
            <button type="button" className="mr-2 font-bold underline" onClick={() => setRetryCount(n => n + 1)}>{tr("נסה שוב")}</button>
          </div>
        )}
        <MyProjectCard p={projectSummary}
          state={demo ? "ready" : cloudProject.isError ? "error" : cloudProject.isPending ? "loading" : "ready"}
          onRetry={() => void cloudProject.refetch()}
          onOpen={() => navigate("/resident/project-management")} />

        <section className="px-4 mt-3" aria-label={tr("פתיחת בקשה")}>
          <div className="flex gap-2">
            <button type="button" onClick={() => navigate("/resident/demand/new")} className="gb-premium-cta flex-1 min-h-12 rounded-xl text-white font-bold text-[15px] inline-flex items-center justify-center gap-2">
              <Plus className="h-5 w-5" aria-hidden="true" /> {tr("בקשת הצעת מחיר חדשה")}
            </button>
            <button type="button" onClick={() => setRequestHelpOpen(v => !v)} aria-expanded={requestHelpOpen} aria-controls="request-help" aria-label={tr("מה זו בקשה חדשה?")} className="gb-project-card rounded-xl w-12 h-12 shrink-0 inline-flex items-center justify-center text-[var(--brand-primary)]">
              <HelpCircle className="h-6 w-6" />
            </button>
          </div>
          {requestHelpOpen && <p id="request-help" className="gb-premium-surface rounded-2xl p-4 mt-2 text-sm leading-relaxed text-[var(--text-primary)]">ספרו מה אתם צריכים, כדי שספקים רלוונטיים יוכלו להציע לכם מחיר. אפשר לצרף שכנים וחברים לבקשה כדי לרכז ביקוש ולהגדיל את כוח הקנייה.</p>}
        </section>

        <section className="px-4 mt-3 grid grid-cols-3 gap-2" aria-label={tr("פעולות מהירות")}>
          <QuickAction icon={ClipboardList} label={tr("הבקשות שלי")} onClick={() => navigate("/resident/demands")} />
          <QuickAction icon={Ticket} label={tr("ההצעות שלי")} onClick={() => navigate("/resident/my-offers")} />
          <QuickAction icon={FileText} label={tr("המסמכים שלי")} onClick={() => navigate("/resident/documents")} />
        </section>

        <section className="gb-home-savings mx-4 mt-3 rounded-2xl border border-[#e0dccf] bg-[#fffdf8] p-3" aria-label={tr("חיסכון ופעילות")}>
          <button onClick={() => navigate("/resident/my-offers")} className="w-full flex justify-between items-center gap-2 text-right">
            <span className="flex items-center gap-2 font-semibold text-[#31594B]"><TrendingUp size={19} aria-hidden="true"/>{tr("חיסכון מצטבר")}</span>
            <span className="flex items-center gap-1"><strong dir={dataReady ? "ltr" : "rtl"} className="text-[#153e30] text-base tabular-nums">{dataReady ? formatILS(estimatedSavings) : loadError ? tr("לא זמין") : tr("טוען…")}</strong><ChevronLeft size={16} /></span>
          </button>
          <div className="mt-2 pt-2 border-t border-[#e5dfd3] grid grid-cols-3 gap-2 text-center">
            <Kpi label={tr("הצטרפויות לעסקאות")} value={dataReady ? joinedCount.toString() : loadError ? "לא זמין" : "טוען…"} />
            <Kpi label={tr("עסקאות בשבילך")} value={dataReady ? areaDeals.length.toString() : loadError ? "לא זמין" : "טוען…"} accent />
            <Kpi label={tr("ספקים")} value={dataReady ? areaSuppliersCount.toString() : loadError ? "לא זמין" : "טוען…"} />
          </div>
        </section>

        <SectionHeader title={tr("מתקדמים וחוסכים")} />
        <section className="px-4 mt-3 grid grid-cols-2 gap-2.5">
          <DiscoveryLink title={tr("מציאת בעלי מקצוע")} subtitle={tr("חיפוש לפי תחום ושירות")} art={premiumStageImage("planning")} onClick={() => navigate("/resident/categories")} />
          <DiscoveryLink title={tr("עסקאות והטבות")} subtitle={tr("מבצעים ורכישות קבוצתיות")} art={approvedArtwork("savings-floating")} onClick={() => navigate("/resident/deals")} />
        </section>
        <section className="px-4 mt-3 flex gap-2 flex-wrap" aria-label={tr("קיצורי דרך נוספים")}>
          <button className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#31594B]" onClick={() => navigate("/resident/search")}><Search size={17} /> {tr("חיפוש")}</button>
          <button className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#31594B]" onClick={() => navigate("/resident/favorites")}><Heart size={17} /> {tr("מועדפים")}</button>
          <button className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#31594B]" onClick={() => navigate("/resident/my-vouchers")}><Ticket size={17} /> שוברים</button>
          <HelpButton role="resident" inline />
        </section>


        {/* === Committee management — only for approved committee reps === */}
        {isCommittee && (
          <section className="px-5 mt-5">
            <div
              className="rounded-3xl p-5 border border-[#31594B]/20 shadow-sm relative overflow-hidden"
              style={{ background: "var(--card-gradient)" }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="h-9 w-9 rounded-2xl bg-[#31594B] flex items-center justify-center">
                    <Building2 className="h-4 w-4 text-white" strokeWidth={2.4} />
                  </div>
                  <div className="text-right">
                    <div className="text-[15px] font-bold text-[var(--text-primary)] tracking-tight leading-tight">ועד הבית שלי</div>
                    <div className="text-[11px] text-[#31594B] font-semibold mt-0.5">נציג מאושר</div>
                  </div>
                </div>
                <button
                  onClick={() => navigate("/committee")}
                  className="text-[12px] font-semibold text-[#31594B] inline-flex items-center gap-0.5"
                >
                  ניהול <ChevronLeft className="h-3 w-3" strokeWidth={2.4} />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3">
                <MiniStat label={tr("עסקאות")} value={(committeeStats?.active_deals ?? 0).toString()} />
                <MiniStat label={tr("הצטרפו")} value={(committeeStats?.joiners ?? 0).toString()} />
                <MiniStat label={tr("חיסכון")} value={formatILS(committeeStats?.savings ?? 0)} small />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setQuoteOpen(true)}
                  className="bg-[#31594B] text-white rounded-2xl py-3 px-3 text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.6} /> יזום עסקה
                </button>
                <button
                  onClick={() => navigate("/committee")}
                  className="gb-premium-surface border border-[#31594B]/20 text-[#31594B] rounded-2xl py-3 px-3 text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
                >
                  <ClipboardList className="h-3.5 w-3.5" strokeWidth={2.6} /> משימות וניהול
                </button>
              </div>
            </div>
          </section>
        )}



        {/* Project stages carousel moved to Project Management screen — dashboard shows summary only via MyProjectCard */}

        {/* === Single-purchase callout === */}
        {journey === "single_purchase" && (
          <div className="px-4 mt-5">
            <button
              onClick={() => navigate("/resident/categories")}
              className="w-full text-right gb-premium-surface rounded-3xl shadow-sm p-5 active:scale-[0.99] transition-transform"
            >
              <div className="text-[12px] text-[#31594B] font-semibold mb-1">חיפוש לפי קטגוריה</div>
              <div className="text-[17px] font-bold text-[var(--text-primary)] tracking-tight leading-tight">
                מה אתה צריך עכשיו?
              </div>
              <div className="text-[12px] text-[var(--text-secondary)] mt-1">דפדוף בכל הקטגוריות והעסקאות הזמינות</div>
            </button>
          </div>
        )}

        {/* === FEED === */}
        <SectionHeader
          title={tr("בשבילך עכשיו")}
          subtitle={tr("הצעות חמות באזורך")}
          action={<button onClick={() => navigate("/resident/deals")} className="text-[14px] font-medium text-[#31594B]">{tr("הצג הכל")}</button>}
        />
        <div className="mt-3">
          {feedLoading && feedItems.length === 0 ? (
            <div
              className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-5 px-5 pb-2 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              dir={localeDir}
              aria-busy
              aria-label={tr("טוען הצעות")}
            >
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="snap-start shrink-0 w-[200px] rounded-3xl border border-[#E5E5EA] gb-premium-surface overflow-hidden animate-pulse"
                  style={{ minHeight: 200 }}
                >
                  <div className="h-28 bg-[var(--card-bottom)]" />
                  <div className="p-3 space-y-2">
                    <div className="h-3 w-3/4 rounded bg-[var(--card-bottom)]" />
                    <div className="h-3 w-1/2 rounded bg-[var(--card-bottom)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : feedItems.length === 0 ? (
            <div className="mx-5 gb-premium-surface rounded-3xl shadow-sm p-7 text-center">
              <div className="h-12 w-12 mx-auto rounded-2xl gb-premium-icon-well flex items-center justify-center mb-3">
                <Sparkles className="h-5 w-5 text-[var(--text-secondary)]" />
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] font-medium">כרגע אין הצעות פעילות. נעדכן ברגע שיפורסמו הצעות חדשות.</p>
            </div>
          ) : (
            <div
              className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-5 px-5 pb-2 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              dir={localeDir}
            >
              {feedItems.map((item, idx) =>
                item.kind === "deal" ? (
                  <DealFeedCard
                    key={`d-${item.deal.id}-${idx}`}
                    deal={item.deal}
                    onClick={() => navigate(`/resident/deals/${item.deal.id}`)}
                  />
                ) : null,
              )}
              <button
                onClick={() => navigate("/resident/deals")}
                className="snap-start shrink-0 w-[120px] rounded-3xl border border-dashed border-[#31594B]/40 gb-premium-surface flex flex-col items-center justify-center gap-2 text-[#31594B] active:scale-[0.98] transition"
                style={{ minHeight: 200 }}
              >
                <div className="h-10 w-10 rounded-full bg-[#31594B]/10 flex items-center justify-center">
                  <TrendingUp className="h-4 w-4" strokeWidth={2.4} />
                </div>
                <span className="text-[12px] font-semibold">{tr("הצג הכל")}</span>
              </button>
            </div>
          )}
        </div>
        {showInviteCard && <InviteSupplierCard rewardAmount={inviteRewardAmount} onInvite={() => setInviteOpen(true)} />}
        <div className="mx-4 mt-5"><ContextGuideCard guide={guideForProject(projectSummary)} /></div>
      </div>
      <BottomNav role="resident" />
      

      {isCommittee && quoteOpen && (
        <QuoteRequestSheet
          projectName={projectName}
          projectId={projectId}
          categories={categories}
          suppliers={suppliers}
          onClose={() => setQuoteOpen(false)}
        />
      )}

      <InviteSupplierSheet open={inviteOpen} onOpenChange={setInviteOpen} />
    </div>
  );
}

/* ============ Sub-components ============ */

export function MyProjectCard({ p, onOpen, onRetry, state = "ready" }: { p: ProjectSummary; onOpen: () => void; onRetry: () => void; state?: "ready" | "loading" | "error" }) {
  const { t: tr, dir: localeDir } = useLocale();
  const navigate = useNavigate();
  if (state !== "ready" || !p.hasProject) return (
    <section className="px-4 mt-3 grid gap-3 lg:grid-cols-2" aria-label={tr("סיכום הפרויקט והתקציב")}>
      <div className="gb-project-card rounded-3xl p-4">
        <h2 className="gb-project-title">{tr("הפרויקט שלי")}</h2>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,.68fr)] gap-2 items-center mt-3">
          <div>
            <h3 className="font-semibold text-[17px] leading-snug">{state === "loading" ? tr("טוען את הפרויקט…") : state === "error" ? tr("לא הצלחנו לטעון את הפרויקט") : tr("מתחילים את הפרויקט שלך")}</h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">{state === "loading" ? tr("מביא את הנתונים מהחשבון שלך") : state === "error" ? tr("אפשר לנסות שוב בלי לאבד נתונים.") : tr("הגדרת הפרויקט תאפשר לעקוב אחר השלבים, המשימות והמסמכים.")}</p>
          </div>
          <img src={PROJECT_ARTWORK.new} alt="" width="144" height="144" className="w-full max-h-32 object-contain" />
        </div>
        {state !== "loading" && <button type="button" onClick={state === "error" ? onRetry : onOpen} className="mt-3 min-h-11 rounded-xl px-4 bg-[#e7ede5] text-[#153e30] font-semibold text-sm">{state === "error" ? tr("נסה שוב") : tr("הגדרת הפרויקט")} <span aria-hidden="true">←</span></button>}
      </div>
      <div className="gb-project-budget rounded-3xl p-4 text-white">
        <h2 className="text-lg font-semibold">{tr("התקציב שלי")}</h2>
        <p className="text-sm text-white/90 mt-3 leading-relaxed">{state === "loading" ? tr("טוען את נתוני התקציב…") : state === "error" ? tr("נתוני התקציב אינם זמינים כרגע.") : tr("לאחר הגדרת הפרויקט אפשר לתכנן את התקציב ולעקוב אחר ההוצאות.")}</p>
        {state === "ready" && <button type="button" onClick={onOpen} className="mt-3 min-h-11 rounded-xl bg-white/15 px-4 text-sm font-medium">{tr("הגדרת תקציב")}</button>}
      </div>
    </section>
  );
  const title = p.info.name || "הפרויקט שלי";
  const stageLabel = p.currentStageTitle || (p.info.projectType ? "פרויקט פעיל" : "בהגדרה");
  const stageNumber = p.stagesCount > 0 ? Math.min(p.stagesCount, Math.max(1, p.stageIdx + 1)) : null;
  const finished = p.tasksTotal > 0 && p.tasksDone >= p.tasksTotal;
  const target = p.info.targetDate
    ? (() => {
        const [y, m, d] = p.info.targetDate!.split("-");
        return y && m && d ? `${d}.${m}.${y}` : p.info.targetDate!;
      })()
    : tr("לא הוגדר");
  const hasBudget = p.budgetTotal > 0;
  const budgetPct = hasBudget ? Math.max(0, Math.round(p.budgetUsed / p.budgetTotal * 100)) : 0;
  const progress = Math.max(0, Math.min(100, p.progressPct));
  const balance = p.budgetTotal - p.budgetUsed;
  const stages = getStagesLite(p.info.projectType);
  const key = stages[Math.min(Math.max(0, p.stageIdx), Math.max(0, stages.length - 1))]?.key;
  const stageArt: Record<string, string> = {
    planning: "planning", structure: "foundation", envelope: "envelope", systems: "systems",
    finishes: "finishes", outdoor: "outdoor", qa: "handover", done: "turnkey",
    "reno-plan": "reno-design", "reno-demo": "reno-demo", "reno-systems": "systems",
    "reno-kitchen-bath": "kitchen-bath", "reno-floor-paint": "flooring", "reno-handoff": "handover",
    "ext-plan": "planning", "ext-structure": "foundation", "ext-envelope": "envelope",
    "ext-systems": "systems", "ext-handoff": "handover",
    "mamad-plan": "planning", "mamad-structure": "foundation", "mamad-door": "entrance", "mamad-finish": "finishes",
    "com-needs": "management", "com-quotes": "planning", "com-select": "management", "com-exec": "foundation", "com-handoff": "handover",
    "ps-request": "planning", "ps-quotes": "planning", "ps-exec": "systems", "ps-review": "handover",
  };
  const art = key && stageArt[key] ? premiumStageImage(stageArt[key]) : PROJECT_ARTWORK.new;
  const openBudget = () => navigate("/resident/project-management", { state: { openBudget: true } });
  return (
    <section className="px-4 mt-3 grid gap-3 lg:grid-cols-2" aria-label={tr("סיכום הפרויקט והתקציב")}>
      <div className="gb-project-card gb-home-project rounded-2xl p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h2 className="gb-project-title">{tr("הפרויקט שלי")}</h2>
          {stageNumber !== null && <span className="gb-home-stage-label">{tr("שלב נוכחי")} <bdi>{stageNumber}/{p.stagesCount}</bdi></span>}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,.52fr)] items-center gap-3">
          <div className="min-w-0">
            <h3 className="text-[16px] font-semibold leading-snug break-words">{title}</h3>
            {stageNumber === null && <p className="text-xs text-[var(--text-secondary)] mt-1">{tr("שלב נוכחי")}</p>}
            <p className="text-[15px] font-bold text-[var(--brand-primary)] leading-snug">{tr(stageLabel)}</p>
          </div>
          <img src={art} alt="" className="gb-home-project-art w-full h-[78px] object-contain" width={144} height={112} decoding="async" />
        </div>
        <div className="flex items-center justify-between mt-2 mb-1 text-xs">
          <span className="text-[var(--text-secondary)]">{tr("התקדמות הפרויקט")}</span>
          <strong dir="ltr" className="text-[var(--brand-primary)] tabular-nums text-base">{progress}%</strong>
        </div>
        <div role="progressbar" aria-label={tr("התקדמות הפרויקט")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-1.5 bg-[#e3e4db] rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-[var(--brand-primary)]" style={{ width: `${progress}%` }} />
        </div>
        <div className="gb-home-project-meta grid grid-cols-2 gap-3 mt-2.5 pt-2 border-t border-[#e2dace]">
          <div><p className="text-xs text-[var(--text-secondary)]">{tr("תאריך יעד")}</p><b className="text-sm tabular-nums" dir="auto">{target}</b></div>
          <div><p className="text-xs text-[var(--text-secondary)]">{tr("משימות שהושלמו")}</p><b className="text-sm tabular-nums" dir="ltr">{p.tasksDone} / {p.tasksTotal}</b></div>
        </div>
        <button type="button" onClick={onOpen} className="gb-home-project-next"><ClipboardList size={19} aria-hidden="true"/><span>{finished ? tr("ניהול פרויקט") : tr("המשך למשימות הפרויקט")}</span><ChevronLeft size={17} className="gb-home-next-chevron" aria-hidden="true"/></button>
      </div>
      <div className="gb-project-budget gb-home-budget rounded-2xl p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-1">
          <h2 className="text-[17px] font-semibold flex items-center gap-1.5"><Calculator size={19} aria-hidden="true"/>{tr("התקציב שלי")}</h2>
          <button type="button" onClick={openBudget} className="min-h-11 text-sm font-medium">{tr("ניהול תקציב")}</button>
        </div>
        {hasBudget ? <>
          <p className="text-xs gb-home-budget-muted">{balance < 0 ? tr("חריגה מהתקציב") : tr("יתרה בתקציב")}</p>
          <strong dir="ltr" className="gb-home-budget-amount font-bold tabular-nums block leading-tight mt-1 text-start">{formatILS(Math.abs(balance))}</strong>
          <div className="flex items-center justify-between mt-2 mb-1 text-xs">
            <span>{tr("ניצול התקציב")}</span><strong dir="ltr" className="tabular-nums">{budgetPct}%</strong>
          </div>
          <div role="progressbar" aria-label={tr("ניצול התקציב")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,budgetPct)} aria-valuetext={`${budgetPct}%`} className="h-1.5 bg-[#dce5d9] rounded-full overflow-hidden">
            <div className="h-full rounded-full bg-[#31594b]" style={{ width: `${Math.min(100,budgetPct)}%` }} />
          </div>
          <div className="grid grid-cols-2 gap-3 mt-2 pt-2 border-t border-[#dce5d9]">
            <div><p className="text-xs gb-home-budget-muted">{tr("הוצאות")}</p><b dir="ltr" className="tabular-nums text-base">{formatILS(p.budgetUsed)}</b></div>
            <div><p className="text-xs gb-home-budget-muted">{tr("תקציב כולל")}</p><b dir="ltr" className="tabular-nums text-base">{formatILS(p.budgetTotal)}</b></div>
          </div>
        </> : <><p className="text-sm leading-relaxed gb-home-budget-muted">{tr("עדיין לא הוגדר תקציב לפרויקט.")}</p><button type="button" onClick={openBudget} className="min-h-11 mt-4 rounded-xl bg-[#e0e9de] px-4 font-bold">{tr("הגדרת תקציב")}</button></>}
        {p.groupSavings > 0 && <p className="text-sm mt-3 pt-3 border-t border-[#dce5d9]">חיסכון קבוצתי בפרויקט: <b dir="ltr">{formatILS(p.groupSavings)}</b></p>}
      </div>
    </section>
  );
}


function Kpi({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="min-w-0 px-1 py-1">
      <div className="text-[11px] font-medium text-[var(--text-secondary)] mb-1">{label}</div>
      <div className={`text-[15px] font-semibold leading-normal tabular-nums truncate ${accent ? "text-[#31594B]" : "text-[var(--text-primary)]"}`}>{value}</div>
    </div>
  );
}

function MiniStat({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="gb-premium-surface rounded-xl p-2.5 text-center">
      <div className={`font-bold text-[var(--text-primary)] tabular-nums leading-none truncate ${small ? "text-[12px]" : "text-[16px]"}`}>{value}</div>
      <div className="text-[10px] text-[#6B6B6B] mt-1 font-medium">{label}</div>
    </div>
  );
}

function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="px-4 mt-6 flex items-end justify-between gap-3">
      <div className="text-right">
        <h2 className="text-[20px] font-semibold text-[#153e30] leading-tight">{title}</h2>
        {subtitle && <div className="text-[13px] text-[var(--text-secondary)] mt-0.5">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

function QuickAction({ icon: Icon, label, onClick }: { icon: typeof Calculator; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="tap-target gb-project-card rounded-2xl p-2.5 min-h-[70px] flex flex-col items-center justify-center gap-1.5 active:scale-95 transition"
    >
      <div className="h-8 w-8 rounded-xl bg-[#e7ede5] flex items-center justify-center">
        <Icon className="h-[20px] w-[20px] text-[var(--brand-primary)]" strokeWidth={2} />
      </div>
      <span className="text-[12px] font-medium text-[#153e30] leading-tight text-center">{label}</span>
    </button>
  );
}

function DiscoveryLink({ title, subtitle, art, onClick }: { title: string; subtitle: string; art: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="gb-project-card rounded-2xl p-3 text-right flex flex-col items-start gap-1 active:scale-[.99]">
    <img src={art} alt="" loading="lazy" width="144" height="96" className="w-full h-20 object-contain" />
    <strong className="text-sm font-semibold text-[#153e30] leading-snug">{title}</strong>
    <span className="text-xs leading-relaxed text-[var(--text-secondary)]">{subtitle}</span>
  </button>;
}

function DealFeedCard({ deal, onClick }: { deal: MiniDeal; onClick: () => void }) {
  const { t: tr, dir: localeDir } = useLocale();
  const discount = deal.discount_percentage ?? 0;
  return (
    <button
      onClick={onClick}
      className="snap-start shrink-0 basis-[78%] max-w-[300px] text-right gb-premium-surface rounded-2xl overflow-hidden shadow-sm active:scale-[0.99] transition-transform flex flex-col"
      style={{ minHeight: 200,  }}
    >
      <div className="relative aspect-[16/10] w-full bg-[var(--page-bg)] overflow-hidden shrink-0">
        {deal.cover_image_url ? (
          <SmartImg src={deal.cover_image_url} size="card" alt={deal.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Sparkles className="h-7 w-7 text-[#D1D1D6]" />
          </div>
        )}
        {discount > 0 && (
          <div className="absolute top-2 right-2 bg-[var(--brand-deep)] text-white text-[10px] font-semibold px-2 py-0.5 rounded-full tabular-nums">
            {discount}%-
          </div>
        )}
      </div>
      <div className="p-3 flex-1 flex flex-col">
        {deal.supplier_name && (
          <div className="text-[10px] text-[var(--text-secondary)] font-medium mb-0.5 truncate">{deal.supplier_name}</div>
        )}
        <div className="text-[13px] font-semibold text-[var(--text-primary)] tracking-tight leading-tight line-clamp-2">
          {deal.title}
        </div>
        <div className="mt-auto pt-2 flex items-center justify-between">
          {discount > 0 ? (
            <span className="inline-flex items-center gap-1 text-[10px] text-[#31594B] font-semibold bg-[#31594B]/10 px-1.5 py-0.5 rounded-full">
              <TrendingUp className="h-2.5 w-2.5" strokeWidth={2.4} /> {tr("חיסכון")} {discount}%
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] text-[#31594B] font-semibold">
              <TrendingUp className="h-2.5 w-2.5" strokeWidth={2.4} /> פעיל
            </span>
          )}
          <span className="text-[11px] font-semibold text-[#31594B]">לפרטים ←</span>
        </div>
      </div>
    </button>
  );
}

function ActivityFeedCard({ title, joiners, onClick }: { title: string; joiners: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-right gb-premium-surface rounded-3xl p-4 flex items-center gap-3 shadow-sm active:scale-[0.99] transition-transform"
    >
      <div className="relative shrink-0 flex">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-9 w-9 rounded-full border-2 border-white flex items-center justify-center text-white text-[11px] font-semibold"
            style={{
              background: ["#31594B", "#789386", "#1F4D45"][i],
              marginRight: i === 0 ? 0 : -12,
              zIndex: 3 - i,
            }}
          >
            {["א", "ר", "מ"][i]}
          </div>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[12px] text-[#31594B] font-semibold mb-0.5 inline-flex items-center gap-1">
          <Users className="h-3 w-3" strokeWidth={2.4} />
          {joiners} שכנים הצטרפו
        </div>
        <div className="text-[13px] font-semibold text-[var(--text-primary)] tracking-tight leading-tight line-clamp-1">
          {title}
        </div>
      </div>
      <div className="shrink-0 text-[11px] font-semibold text-white bg-[#1C1C1E] px-3 py-1.5 rounded-full">
        הצטרף
      </div>
    </button>
  );
}

