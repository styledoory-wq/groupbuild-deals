import "@/styles/supplier-dashboard-focus.css";
import { SHOW_SUPPLIER_PRICING } from "@/lib/supplierMembership";
import { BrandMark } from "@/components/BrandLogo";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { withTimeout } from "@/lib/safeAsync";
import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Plus, Users, TrendingUp, Bell, Wallet, Eye,
  Heart, ChevronLeft, Tag, Store, PencilLine, ClipboardList, Megaphone,
  Headphones, User, MessageCircle, Clock, FileText, CheckCircle2, TicketCheck, type LucideIcon,
} from "lucide-react";
import { MobileShell } from "@/components/layout/MobileShell";
import { BottomNav } from "@/components/layout/BottomNav";
import { ErrorState } from "@/components/ds";
import { useApp } from "@/store/AppStore";
import { supabase } from "@/integrations/supabase/client";
import { isShowcase, SHOWCASE_SUPPLIER, SHOWCASE_SUPPLIER_DEALS, SHOWCASE_SUPPLIER_DEAL_COUNTS, SHOWCASE_WEEK_STATS } from "@/lib/showcase";
import { getFriendlyLoadError } from "@/lib/safeAsync";
import { supplierIdentityOptions, supplierCompletenessOptions, type WorkspaceSupplier } from "@/lib/supplierIdentityQuery";
import { HelpButton } from "@/components/OnboardingFlow";
import { SmartImg } from "@/components/ui/SmartImg";
import {
  SUPPLIER_PAGE_BG as BG,
  SupplierPendingWorkspace,
  } from "@/components/supplier/SupplierWorkspace";
import { SupplierMenu } from "@/components/supplier/SupplierUI";

type DbSupplier = WorkspaceSupplier;

type DbDeal = {
  id: string;
  title: string;
  status: string;
  original_price: number | null;
  discounted_price: number | null;
  discount_percentage: number | null;
  base_price: number | null;
  offer_type: string | null;
  target_participants: number | null;
  cover_image_url: string | null;
  gallery_images: unknown;
  ends_at?: string | null;
  description?: string | null;
};

type ActivityItem = {
  id: string;
  type: "lead" | "favorite" | "paid";
  title: string;
  subtitle: string;
  at: string;
};

function priceFor(d: DbDeal): number {
  if (d.offer_type === "price_comparison" && d.discounted_price != null) return Number(d.discounted_price);
  if (d.offer_type === "percentage" && d.original_price != null && d.discount_percentage != null) {
    return Number(d.original_price) * (1 - Number(d.discount_percentage) / 100);
  }
  return Number(d.base_price ?? d.original_price ?? 0);
}

function moneyILS(n: number): string {
  return `₪${Math.round(n).toLocaleString("he-IL")}`;
}

function shortILS(n: number): string {
  if (n >= 1_000_000) return `₪${Number((n / 1_000_000).toFixed(1))}M`;
  if (n >= 1_000) return `₪${Number((n / 1_000).toFixed(1))}K`;
  return moneyILS(n);
}

function timeAgo(iso: string, language: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - +new Date(iso)) / 60000));
  if (!Number.isFinite(minutes)) return "";
  const format = new Intl.RelativeTimeFormat(language, { numeric: "auto", style: "short" });
  if (minutes < 60) return format.format(-minutes, "minute");
  if (minutes < 1440) return format.format(-Math.floor(minutes / 60), "hour");
  return format.format(-Math.floor(minutes / 1440), "day");
}

const emptyDashboard = () => ({
  dbSupplier: null as DbSupplier | null, myDeals: [] as DbDeal[],
  counts: {} as Record<string, { interests: number; paid: number; favorites: number }>,
  pendingLeads: 0, unrespondedLeads: 0, pendingOffers: 0, endingSoonOffers: 0,
  activity: [] as ActivityItem[], weekStats: { leads: 0, favs: 0, paid: 0, revenue: 0 },
  customerSavings: 0, redirectToOnboarding: false,
});

async function loadDashboard(supplierRow: DbSupplier | null) {
  const snapshot = emptyDashboard();
  if (!supplierRow || supplierRow.approval_status === "draft") {
    return { ...snapshot, redirectToOnboarding: true };
  }
  snapshot.dbSupplier = supplierRow;

  if (supplierRow?.id && (supplierRow.approval_status === "approved" || supplierRow.approval_status === "active")) {
    const directInquiryRequest = Promise.resolve(supabase.from("supplier_inquiries").select("id", { count: "exact", head: true }).eq("supplier_id", supplierRow.id).eq("is_deleted", false).in("status", ["new", "pending"]));
    const { data: dealRows, error: dealsErr } = await supabase
      .from("deals")
      .select("id,title,status,original_price,discounted_price,discount_percentage,base_price,offer_type,target_participants,cover_image_url,gallery_images,ends_at,description")
      .eq("supplier_id", supplierRow.id)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false });
    if (dealsErr) throw dealsErr;
    const list = (dealRows ?? []) as DbDeal[];
      snapshot.myDeals = list;

    const dealIds = list.map(d => d.id);

    const pendingRequest = dealIds.length ? Promise.resolve(supabase.from("deal_interests").select("id", { count: "exact", head: true }).in("deal_id", dealIds).eq("is_deleted", false).eq("is_demo", false).is("lead_status", null)) : null;
    const cMap: Record<string, { interests: number; paid: number; favorites: number }> = {};
    const countsRequest = Promise.all(list.filter(d => d.status === "active").map(async (d) => {
      const [{ count: interests }, { count: paid }, { count: favorites }] = await Promise.all([
        supabase.from("deal_interests").select("id", { count: "exact", head: true }).eq("deal_id", d.id).eq("is_deleted", false).eq("is_demo", false),
        supabase.from("deposits").select("id", { count: "exact", head: true }).eq("deal_id", d.id).eq("status", "paid").eq("is_deleted", false),
        supabase.from("favorites").select("id", { count: "exact", head: true }).eq("deal_id", d.id),
      ]);
      cMap[d.id] = { interests: interests ?? 0, paid: paid ?? 0, favorites: favorites ?? 0 };
    }));


    // Action center metrics
    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 86400000);
    const ending = list.filter((d) => {
      if (!d.ends_at) return false;
      const e = new Date(d.ends_at);
      return e > now && e <= sevenDaysFromNow;
    }).length;
    snapshot.endingSoonOffers = ending;
    snapshot.pendingOffers = list.filter((d) => d.status === "pending" || d.status === "draft").length;

    // Direct inquiries exist independently of published deals.
    if (dealIds.length > 0) {
      // Pending leads (new + unanswered)
      const pendingResult = pendingRequest!;


      // Week activity + stats
      const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
      const [{ data: leadRows7 }, { data: favRows7 }, { data: paidRows7 }] = await Promise.all([
        supabase.from("deal_interests")
          .select("id,deal_id,created_at,full_name")
          .in("deal_id", dealIds).eq("is_deleted", false).eq("is_demo", false)
          .gte("created_at", sevenDaysAgo.toISOString())
          .order("created_at", { ascending: false }),
        supabase.from("favorites")
          .select("id,deal_id,created_at")
          .in("deal_id", dealIds)
          .gte("created_at", sevenDaysAgo.toISOString())
          .order("created_at", { ascending: false }),
        supabase.from("deposits")
          .select("id,deal_id,created_at,amount")
          .in("deal_id", dealIds).eq("status", "paid").eq("is_deleted", false)
          .gte("created_at", sevenDaysAgo.toISOString())
          .order("created_at", { ascending: false }),
      ]);

      const { count: pending, error: pendingError } = await pendingResult;
      if (pendingError) throw pendingError;
      snapshot.pendingLeads = pending ?? 0;
      const leads = leadRows7 ?? [];
      const favs = favRows7 ?? [];
      const paids = paidRows7 ?? [];

      const titleMap = new Map(list.map(d => [d.id, d.title]));
      const items: ActivityItem[] = [];
      leads.slice(0, 4).forEach((r) => items.push({
        id: `l-${r.id}`, type: "lead",
        title: `ליד חדש: ${r.full_name ?? "דייר"}`,
        subtitle: titleMap.get(r.deal_id) ?? "הצעה",
        at: r.created_at as string,
      }));
      paids.slice(0, 3).forEach((r) => items.push({
        id: `p-${r.id}`, type: "paid",
        title: "מימוש חדש",
        subtitle: titleMap.get(r.deal_id) ?? "הצעה",
        at: r.created_at as string,
      }));
      favs.slice(0, 3).forEach((r) => items.push({
        id: `f-${r.id}`, type: "favorite",
        title: "הצעה נשמרה למועדפים",
        subtitle: titleMap.get(r.deal_id) ?? "הצעה",
        at: r.created_at as string,
      }));
      items.sort((a, b) => +new Date(b.at) - +new Date(a.at));
      snapshot.activity = items.slice(0, 6);

      // Week aggregates
      const weekRevenue = paids.reduce((s, r) => s + (Number(r.amount) || 0), 0);
      const weekFavs = favs.length;
      const weekLeads = leads.length;
      const weekPaid = paids.length;
      snapshot.weekStats = { leads: weekLeads, favs: weekFavs, paid: weekPaid, revenue: weekRevenue };

      // Customer savings (total discount across all paid deposits)
      const savings = paids.reduce((s, r) => {
        const d = list.find((x) => x.id === r.deal_id);
        if (!d) return s;
        const original = Number(d.original_price ?? 0);
        const final = priceFor(d);
        return s + Math.max(0, original - final);
      }, 0);
      snapshot.customerSavings = savings;
    }
    const [directResult] = await Promise.all([directInquiryRequest, countsRequest]);
    if (directResult.error) throw directResult.error;
    snapshot.unrespondedLeads = directResult.count ?? 0;
    snapshot.counts = cMap;
  }

  return snapshot;
}

export default function SupplierDashboard() {
  const { t: tr, dir: localeDir, language } = useLocale();
  const navigate = useNavigate();
  const { user } = useApp();
  const qc = useQueryClient();
  const showcase = isShowcase();
  const identity = useQuery({
    ...supplierIdentityOptions(user?.id ?? "", user?.email ?? ""),
    enabled: !!user?.id && !showcase,
    refetchOnMount: true,
  });
  const details = useQuery({
    ...supplierCompletenessOptions(user?.id ?? ""),
    enabled: !!user?.id && !showcase && !!identity.data?.id && identity.data.approval_status !== "draft",
    refetchOnMount: true,
  });
  const completeness = details.data?.completeness ?? null;
  const result = useQuery({
    queryKey: ["supplier-workspace", user?.id, "dashboard"],
    queryFn: () => withTimeout(loadDashboard(identity.data ?? null), "טעינת סביבת הספק", 10000),
    enabled: !!user?.id && !showcase && identity.isSuccess,
    networkMode: "always",
    gcTime: 30 * 60_000, staleTime: query => query.state.data?.redirectToOnboarding ? 0 : 30000, refetchOnMount: true, retry: false,
  });
  const data = showcase ? { ...emptyDashboard(), dbSupplier: SHOWCASE_SUPPLIER as unknown as DbSupplier,
    myDeals: SHOWCASE_SUPPLIER_DEALS as unknown as DbDeal[], counts: SHOWCASE_SUPPLIER_DEAL_COUNTS,
    weekStats: { leads: SHOWCASE_WEEK_STATS.leads, favs: SHOWCASE_WEEK_STATS.views, paid: 18, revenue: 128400 },
    pendingLeads: 4, unrespondedLeads: 2, endingSoonOffers: 1, pendingOffers: 1,
  } : result.data;
  const { myDeals, counts, pendingLeads, unrespondedLeads, pendingOffers, endingSoonOffers,
    activity, weekStats, customerSavings } = data ?? emptyDashboard();
  const dbSupplier = showcase ? data?.dbSupplier : identity.isSuccess ? identity.data : data?.dbSupplier;
  const loading = !showcase && !data && !dbSupplier && !!user?.id && (identity.isPending || (identity.isSuccess && result.isPending));
  const error = !showcase && !dbSupplier && (identity.error || result.error || !user?.id)
    ? getFriendlyLoadError(identity.error ?? result.error ?? new Error("יש להתחבר כספק."), "שגיאה בטעינת פרופיל הספק") : null;
  const metricsPending = !showcase && !data && result.isPending;
  const metricsFailed = !showcase && !data && result.isError;
  const metricsUnavailable = metricsPending || metricsFailed;

  useEffect(() => {
    if (!showcase && ((identity.isSuccess && (!identity.data || identity.data.approval_status === "draft")) || (details.isSuccess && !details.isFetching && completeness?.complete === false))) navigate("/supplier/onboarding", { replace: true });
  }, [showcase, identity.isSuccess, identity.data, completeness?.complete, details.isSuccess, details.isFetching, navigate]);
  useEffect(() => {
    if (showcase || !user?.id || !dbSupplier || !["approved", "active"].includes(dbSupplier.approval_status)) return;
    let cancelled = false;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? "")) return;
    const timer = window.setTimeout(() => {
      // Warm one tab at a time, after the workspace identity has loaded.
      // Stop scheduling further requests when navigation or account changes.
      void (async () => {
        const uid = user.id, email = user.email ?? "";
        const { supplierLeadsOptions } = await import("./SupplierLeads");
        if (cancelled) return;
        await qc.prefetchQuery(supplierLeadsOptions(uid, email, qc));
        if (cancelled) return;
        const { supplierOffersOptions } = await import("./SupplierOffers");
        if (cancelled) return;
        await qc.prefetchQuery(supplierOffersOptions(uid, email, qc));
        if (cancelled) return;
        const { supplierRevenueOptions } = await import("./SupplierRevenue");
        if (!cancelled) await qc.prefetchQuery(supplierRevenueOptions(uid, email, qc));
      })().catch(() => {});
    }, 350);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [showcase, user?.id, user?.email, dbSupplier?.id, dbSupplier?.approval_status, qc]);

  const topDeal = useMemo(() => {
    const active = myDeals.filter(d => d.status === "active");
    if (!active.length) return null;
    return active.sort((a, b) => {
      const ca = counts[a.id] ?? { interests: 0, favorites: 0, paid: 0 };
      const cb = counts[b.id] ?? { interests: 0, favorites: 0, paid: 0 };
      return (cb.interests + cb.paid * 3) - (ca.interests + ca.paid * 3);
    })[0];
  }, [myDeals, counts]);

  const actionTotal = pendingLeads + pendingOffers + endingSoonOffers + unrespondedLeads;
  const primaryAction = (() => {
    if (pendingLeads > 0) return { label: "טפל בלידים", to: "/supplier/leads" };
    if (unrespondedLeads > 0) return { label: "ענה לפניות", to: "/supplier/leads" };
    if (endingSoonOffers > 0) return { label: "בדוק הצעות מסתיימות", to: "/supplier/offers" };
    if (pendingOffers > 0) return { label: "פרסם הצעות", to: "/supplier/offers" };
    return { label: "צור הצעה חדשה", to: "/supplier/offers/new" };
  })();

  const isPending = dbSupplier?.approval_status === "pending";
  const isRejected = dbSupplier?.approval_status === "rejected";
  const businessName = dbSupplier?.business_name || user?.name || tr("החשבון שלי");
  const firstName = businessName.split(/[ ,]/)[0];
  const topBar = (
    <header className="gb-sh-topbar" dir={localeDir}>
      <SupplierMenu />
      <span className="gb-sh-brand" dir="ltr" aria-label="GroupBuild"><BrandMark className="gb-sh-mark"/>GroupBuild</span>
      <div className="gb-sh-header-actions">
        <button type="button" onClick={() => navigate("/settings/notifications")} aria-label={tr("התראות")}>
          <Bell size={23} aria-hidden="true"/>{pendingLeads + unrespondedLeads > 0 && <span className="gb-sh-notification-dot"/>}
        </button>
        <button type="button" onClick={() => navigate("/support")} aria-label={tr("תמיכה")}><Headphones size={23} aria-hidden="true"/></button>
        <button type="button" className="gb-sh-account" onClick={() => navigate("/supplier/account")} aria-label={tr("חשבון")}><User size={21} aria-hidden="true"/></button>
      </div>
    </header>
  );

  if (loading || error) {
    return (
      <MobileShell>
        <div dir={localeDir} className="gb-supplier-home min-h-[100dvh]">
          {topBar}
          <div className="gb-sh-content">
            <div className="gb-sh-greeting"><div><h1>{tr("שלום,")} <bdi>{firstName}</bdi></h1></div></div>
            {error ? (
              <ErrorState title={tr("שגיאה בטעינה")} description={tr(error)}
                onRetry={() => { void identity.refetch(); }} />
            ) : (
              <div role="status" aria-busy="true" aria-label={tr("טוען את המסך שלך...")} className="space-y-4">
                <div className="gb-sh-action min-h-[150px] p-5 motion-safe:animate-pulse">
                  <div className="h-6 w-40 rounded bg-white/20 mb-5" />
                  <div className="h-12 rounded-xl bg-white/10" />
                </div>
                <div className="h-12 rounded-xl bg-[#164536]/20 motion-safe:animate-pulse" />
                <div className="gb-sh-card min-h-[130px] p-4 motion-safe:animate-pulse space-y-3">
                  <div className="h-5 w-32 rounded bg-[#31594B]/15" />
                  <div className="h-12 rounded-xl bg-[#31594B]/10" />
                </div>
                <p className="text-sm text-center text-muted-foreground">{tr("טוען את המסך שלך...")}</p>
              </div>
            )}
          </div>
        </div>
        <BottomNav role="supplier" />
      </MobileShell>
    );
  }

  if (!dbSupplier || isPending || isRejected) {
    return (
      <MobileShell>
        <div className="min-h-screen" style={{ background: BG }}>
          {topBar}
          <div className="mt-4">
            <SupplierPendingWorkspace
              businessName={businessName}
              firstName={firstName}
              status={dbSupplier?.approval_status}
              completeness={completeness}
            />
          </div>
          <BottomNav role="supplier" />
        </div>
      </MobileShell>
    );
  }

  const galleryArr = topDeal && Array.isArray(topDeal.gallery_images) ? (topDeal.gallery_images as string[]) : [];
  const topImage = topDeal ? (topDeal.cover_image_url || galleryArr[0] || null) : null;
  const topCounts = topDeal ? (counts[topDeal.id] ?? { interests: 0, favorites: 0, paid: 0 }) : null;
  const topGoal = topDeal ? Math.max(1, Number(topDeal.target_participants ?? 0) || 10) : 1;
  const topProgress = topCounts ? Math.min(100, Math.round((topCounts.interests / topGoal) * 100)) : 0;
  const topRevenue = topDeal && topCounts ? topCounts.interests * priceFor(topDeal) : 0;

  const actionItems = [
    { label: "לידים חדשים", count: pendingLeads, icon: Users, path: "/supplier/leads" },
    { label: "לקוחות ללא מענה", count: unrespondedLeads, icon: MessageCircle, path: "/supplier/leads" },
    { label: "הצעות לקראת סיום", count: endingSoonOffers, icon: Clock, path: "/supplier/offers" },
    { label: "הצעות בטיוטה", count: pendingOffers, icon: FileText, path: "/supplier/offers" },
  ].filter(item => item.count > 0);
  const businessActions = [
    { label: "עריכת דף העסק", icon: PencilLine, path: "/supplier/profile/edit" },
    ...(dbSupplier.is_active && ["active", "approved"].includes(dbSupplier.approval_status)
      ? [{ label: "דף ציבורי", icon: Store, path: "/suppliers/" + dbSupplier.id }] : []),
    { label: "פניות מלקוחות", icon: Users, path: "/supplier/leads" },
    { label: "ביקושים פתוחים", icon: ClipboardList, path: "/supplier/demand-inbox" },
    { label: "הצעות ופרסום", icon: Megaphone, path: "/supplier/offers" },
    { label: "פיקדונות", icon: Wallet, path: "/supplier/deposits" },
  ];

  return (
    <MobileShell>
      <div dir={localeDir} className="gb-supplier-home min-h-[100dvh]">
        {topBar}
        <div className="gb-sh-content">
          <div className="gb-sh-greeting">
            <div className="min-w-0">
              <h1>{tr("שלום,")} <bdi>{firstName}</bdi></h1>
              <p dir="auto">{businessName}</p>
            </div>
            {dbSupplier.is_active && ["active", "approved"].includes(dbSupplier.approval_status) && (
              <span className="gb-sh-active">{tr("עסק פעיל")}</span>
            )}
          </div>

          {result.isError && data && !showcase && <p role="status" className="text-sm text-muted-foreground">{tr("לא הצלחנו לעדכן את הנתונים")} · <button className="underline" onClick={() => void result.refetch()}>{tr("נסו שוב")}</button></p>}
          <div className="gb-sh-layout">
            <div className="gb-sh-main">
              {metricsUnavailable ? (
                <section className="gb-sh-action gb-sh-action-empty" role="status">
                  <ClipboardList size={28} aria-hidden="true"/>
                  <div><h2>{language === "en" ? "Actions" : language === "ar" ? "الإجراءات" : "מרכז פעולות"}</h2><p>{tr(metricsFailed ? "שגיאה בטעינה" : "טוען…")}</p>
                    {metricsFailed && <button type="button" className="underline" onClick={() => void result.refetch()}>{tr("נסו שוב")}</button>}
                  </div>
                </section>
              ) : actionTotal > 0 ? (
                <section className="gb-sh-action" aria-labelledby="supplier-action-title">
                  <div className="gb-sh-action-heading">
                    <div className="gb-sh-action-title">
                      <ClipboardList aria-hidden="true" size={26} />
                      <div><h2 id="supplier-action-title">{tr("ממתין לטיפול")}</h2><p>{tr("הפעולות החשובות שלך")}</p></div>
                    </div>
                    <strong className="gb-sh-count" aria-label={tr("ממתין לטיפול")}>{actionTotal}</strong>
                  </div>
                  <div className="gb-sh-action-grid">
                    {actionItems.map(({ label, count, icon: Icon, path }) => (
                      <button type="button" key={label} onClick={() => navigate(path)} className="gb-sh-action-tile">
                        <Icon aria-hidden="true" size={18}/><span>{tr(label)}</span><strong>{count}</strong>
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => navigate(primaryAction.to)} className="gb-sh-action-next">
                    {tr(primaryAction.label)}<ChevronLeft className="gb-sh-chevron" aria-hidden="true" size={21}/>
                  </button>
                </section>
              ) : (
                <section className="gb-sh-action gb-sh-action-empty" role="status">
                  <CheckCircle2 size={28} aria-hidden="true"/>
                  <div><h2>{tr("הכול מעודכן")}</h2><p>{tr("אין פעולות לטיפול כרגע")}</p></div>
                </section>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => navigate("/supplier/offers/new")} className="sp-btn sp-btn--primary">
                  <Plus aria-hidden="true"/>{tr("יצירת הצעה חדשה")}
                </button>
                <button type="button" onClick={() => navigate("/supplier/leads")} className="sp-btn sp-btn--secondary">
                  <Users aria-hidden="true"/>{tr("לידים ופניות")}
                </button>
              </div>

              {!metricsUnavailable && myDeals.length === 0 && (
                <section aria-labelledby="supplier-next-title">
                  <div className="gb-sh-section-heading"><h2 id="supplier-next-title">{tr("הצעדים הבאים")}</h2></div>
                  <div className="sp-card sp-divided overflow-hidden">
                    {[
                      { title: "פרסמו את ההצעה הראשונה", text: "כדי שלקוחות יוכלו לפנות ולהצטרף", icon: Tag, path: "/supplier/offers/new" },
                      { title: "עדכנו את דף העסק", text: "תמונות, תחומים ואזורי שירות", icon: PencilLine, path: "/supplier/profile/edit" },
                      { title: "בדקו ביקושים פתוחים", text: "בקשות מדיירים באזור שלכם", icon: ClipboardList, path: "/supplier/demand-inbox" },
                    ].map(({ title, text, icon: Icon, path }) => (
                      <button type="button" key={path} onClick={() => navigate(path)} className="sp-row">
                        <Icon size={20} aria-hidden="true"/>
                        <span className="sp-row__body"><strong>{tr(title)}</strong><span>{tr(text)}</span></span>
                        <ChevronLeft className="sp-row__chevron" size={18} aria-hidden="true"/>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <section aria-labelledby="supplier-management-title">
                <div className="gb-sh-section-heading"><h2 id="supplier-management-title">{tr("ניהול העסק")}</h2></div>
                <div className="gb-sh-card gb-sh-tools">
                  {businessActions.map(({ label, icon: Icon, path }) => (
                    <button type="button" key={path} onClick={() => navigate(path)}><Icon size={23} aria-hidden="true"/><span>{tr(label)}</span></button>
                  ))}
                </div>
              </section>

              <section aria-labelledby="supplier-week-title">
                <div className="gb-sh-section-heading">
                  <h2 id="supplier-week-title">{tr("ביצועי השבוע")}</h2>
                  <button type="button" onClick={() => navigate("/supplier/analytics")}>{tr("לנתונים המלאים")}<ChevronLeft className="gb-sh-chevron" size={16} aria-hidden="true"/></button>
                </div>
                <div className="gb-sh-card gb-sh-stats">
                  <WeekStat icon={Users} value={metricsUnavailable ? "—" : weekStats.leads.toLocaleString()} label={tr("לידים")} />
                  <WeekStat icon={Heart} value={metricsUnavailable ? "—" : weekStats.paid.toLocaleString()} label={tr("הצטרפויות")} />
                  <WeekStat icon={Eye} value={metricsUnavailable ? "—" : weekStats.favs.toLocaleString()} label={tr("שמירות")} />
                  <WeekStat icon={Wallet} value={metricsUnavailable ? "—" : shortILS(weekStats.revenue)} label={tr("פיקדונות")} fullValue={metricsUnavailable ? undefined : moneyILS(weekStats.revenue)} />
                </div>
              </section>
            </div>

            <div className="gb-sh-secondary">
              {topDeal && topCounts && (
                <section aria-labelledby="supplier-top-title">
                  <div className="gb-sh-section-heading">
                    <h2 id="supplier-top-title">{tr("ההצעה המובילה")}</h2>
                    <button type="button" onClick={() => navigate("/supplier/offers")}>{tr("כל ההצעות")}<ChevronLeft className="gb-sh-chevron" size={16} aria-hidden="true"/></button>
                  </div>
                  <div className="gb-sh-card gb-sh-offer">
                    <div className="gb-sh-offer-image">
                      {topImage ? <SmartImg src={topImage} size="detail" sizes="(max-width: 1023px) 96vw, 520px" alt={topDeal.title} className="w-full h-full object-cover" /> : <Tag size={36} aria-hidden="true"/>}
                      <span className="gb-sh-offer-active">{tr("פעילה")}</span>
                    </div>
                    <div className="gb-sh-offer-info">
                      <h3 dir="auto">{topDeal.title}</h3>
                      <div className="gb-sh-price"><strong><bdi dir="ltr">{moneyILS(priceFor(topDeal))}</bdi></strong><span>{tr("מחיר נוכחי")}</span></div>
                    </div>
                    <div className="gb-sh-progress-label">
                      <span>{tr("מתעניינים")} <bdi dir="ltr">{topCounts.interests} / {topGoal}</bdi></span>
                      <strong><bdi dir="ltr">{topProgress}%</bdi></strong>
                    </div>
                    <div className="gb-sh-progress" role="progressbar" aria-label={tr("מתעניינים")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={topProgress}><div style={{ width: `${topProgress}%` }}/></div>
                    <div className="gb-sh-offer-footer">
                      <div><span>{tr("שווי פוטנציאלי לפי מתעניינים")}</span><strong><bdi dir="ltr">{moneyILS(topRevenue)}</bdi></strong></div>
                      <button type="button" onClick={() => navigate(`/supplier/offers/${topDeal.id}/edit`)}>{tr("ניהול הצעה")}</button>
                    </div>
                  </div>
                </section>
              )}

              {activity.length > 0 && (
                <section aria-labelledby="supplier-activity-title">
                  <div className="gb-sh-section-heading">
                    <h2 id="supplier-activity-title">{tr("פעילות אחרונה")}</h2>
                    <button type="button" onClick={() => navigate("/supplier/leads")}>{tr("הכל")}<ChevronLeft className="gb-sh-chevron" size={16} aria-hidden="true"/></button>
                  </div>
                  <div className="gb-sh-card gb-sh-activity">
                    {activity.map(a => {
                      const Icon = a.type === "lead" ? Users : a.type === "paid" ? Wallet : Heart;
                      return <div key={a.id} className="gb-sh-activity-row">
                        <Icon size={20} aria-hidden="true"/>
                        <div className="min-w-0 flex-1"><strong dir="auto">{a.type === "lead" ? tr("ליד חדש:") + " " + (a.title.split(": ").slice(1).join(": ") || tr("דייר")) : tr(a.title)}</strong><p dir="auto">{a.subtitle}</p></div>
                        <time dateTime={a.at}>{timeAgo(a.at, language)}</time>
                      </div>;
                    })}
                  </div>
                </section>
              )}

              {customerSavings > 0 && (
                <section className="gb-sh-card gb-sh-savings">
                  <TrendingUp size={24} aria-hidden="true"/>
                  <div><span>{tr("חסכת ללקוחות שלך")}</span><strong><bdi dir="ltr">{moneyILS(customerSavings)}</bdi></strong></div>
                </section>
              )}
            </div>
          </div>
          <button type="button" onClick={() => navigate("/supplier/plans")} className="sp-card sp-card--pad flex w-full items-center gap-3 text-start mb-3"><TrendingUp size={22} className="shrink-0 text-[#0E6B5A]" aria-hidden="true"/><span className="flex-1 min-w-0"><strong className="block">{tr(SHOW_SUPPLIER_PRICING ? "מסלולים ותמחור" : "מצב המנוי")}</strong><span className="text-xs text-muted-foreground">{SHOW_SUPPLIER_PRICING ? "בדקו כמה תוכלו לחסוך בעמלות" : "פרטי המנוי בחשבון"}</span></span><ChevronLeft size={17} aria-hidden="true"/></button>
          <div className="gb-sh-help gap-4 flex-wrap"><button type="button" data-tour="supplier-scan" onClick={() => navigate("/supplier/scan")} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#31594B]"><TicketCheck size={18}/>{language === "en" ? "Redeem voucher" : language === "ar" ? "استرداد القسيمة" : "מימוש שובר"}</button><HelpButton role="supplier" inline inlineLabel={tr("מדריך שימוש")} /></div>
        </div>
      </div>
      <BottomNav role="supplier" />
    </MobileShell>
  );
}

function WeekStat({ icon: Icon, value, label, fullValue }: { icon: LucideIcon; value: string; label: string; fullValue?: string }) {
  return <div className="gb-sh-stat">
    <Icon size={22} aria-hidden="true"/>
    <strong title={fullValue}><bdi dir="ltr">{value}</bdi></strong>
    <span>{label}</span>
  </div>;
}
