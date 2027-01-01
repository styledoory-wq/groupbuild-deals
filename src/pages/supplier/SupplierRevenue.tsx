import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Wallet, ChevronLeft, Plus, Briefcase } from "lucide-react";
import { ErrorState } from "@/components/ds";
import { SupplierEmpty, SupplierPage, SupplierSection, SupplierSkeleton } from "@/components/supplier/SupplierUI";
import { supabase } from "@/integrations/supabase/client";
import { getWorkspaceSupplier } from "@/lib/supplierIdentityQuery";
import { SupplierPendingBanner, isSupplierLocked } from "@/components/supplier/SupplierWorkspace";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useApp } from "@/store/AppStore";
import { withTimeout, getFriendlyLoadError } from "@/lib/safeAsync";

type Tx = {
  id: string;
  title: string;
  amount: number;
  status: string;
  at: string;
  customer: string;
};


function formatILS(n: number): string {
  return `₪${Math.round(n).toLocaleString("he-IL")}`;
}
function shortILS(n: number): string {
  if (n >= 1_000_000) return `₪${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `₪${Math.round(n / 1_000)}K`;
  return formatILS(n);
}
function timeAgo(iso: string): string {
  const m = Math.floor((Date.now() - +new Date(iso)) / 60000);
  if (m < 60) return `לפני ${m} ד׳`;
  const h = Math.floor(m / 60);
  if (h < 24) return `לפני ${h} שע׳`;
  const d = Math.floor(h / 24);
  return `לפני ${d} ימים`;
}

const empty = { transactions: [] as Tx[], monthly: Array(6).fill(0) as number[],
  totals: { revenue: 0, redemptions: 0, pending: 0 }, approvalStatus: null as string | null, hasDeals: false };

async function loadRevenue(uid: string, email: string, client: QueryClient) {
  const sup = await getWorkspaceSupplier(client, uid, email);
  if (!sup) throw new Error("לא נמצא פרופיל ספק לחשבון.");
  const { data: dealsData, error: dealsError } = await supabase
    .from("deals")
    .select("id,title,discounted_price,original_price,base_price,offer_type,discount_percentage")
    .eq("supplier_id", sup.id)
    .eq("is_deleted", false);
  if (dealsError) throw dealsError;
  const deals = dealsData ?? [];

  const dealMap = new Map(deals.map((d) => [d.id, d]));
  const priceOf = (d: typeof deals[0]) => {
    if (d.offer_type === "price_comparison" && d.discounted_price != null) return Number(d.discounted_price);
    if (d.offer_type === "percentage" && d.original_price != null && d.discount_percentage != null) {
      return Number(d.original_price) * (1 - Number(d.discount_percentage) / 100);
    }
    return Number(d.base_price ?? d.original_price ?? 0);
  };

  const dealIds = deals.map((d) => d.id);
  if (dealIds.length === 0) {
    return { ...empty, approvalStatus: sup.approval_status ?? null };
  }

  const { data: depositRows, error: depositError } = await supabase
    .from("deposits")
    .select("id,deal_id,user_id,status,amount,created_at,paid_at")
    .in("deal_id", dealIds)
    .eq("is_deleted", false)
    .order("created_at", { ascending: false })
    .limit(50);

  if (depositError) throw depositError;
  const rows = depositRows ?? [];
  const paid = rows.filter((r) => r.status === "paid");
  const pending = rows.filter((r) => r.status === "pending");

  const totalRevenue = paid.reduce((s, r) => {
    const d = dealMap.get(r.deal_id);
    return s + (Number(r.amount) || (d ? priceOf(d) : 0));
  }, 0);

  // 6-month series
  const series = Array(6).fill(0);
  const now = new Date();
  const refMonth = now.getFullYear() * 12 + now.getMonth();
  paid.forEach((r) => {
    const t = new Date((r.paid_at ?? r.created_at) as string);
    const mIdx = 5 - (refMonth - (t.getFullYear() * 12 + t.getMonth()));
    if (mIdx >= 0 && mIdx < 6) {
      const d = dealMap.get(r.deal_id);
      series[mIdx] += Number(r.amount) || (d ? priceOf(d) : 0);
    }
  });

  // Customer names lookup
  const userIds = Array.from(new Set(rows.map((r) => r.user_id).filter(Boolean)));
  let profileMap = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: profs } = await supabase
      .from("profiles")
      .select("id,full_name")
      .in("id", userIds);
    profileMap = new Map((profs ?? []).map((p) => [p.id, p.full_name || "לקוח"]));
  }

  const txs: Tx[] = rows.slice(0, 25).map((r) => {
    const d = dealMap.get(r.deal_id);
    return {
      id: r.id,
      title: d?.title ?? "עסקה",
      amount: Number(r.amount) || (d ? priceOf(d) : 0),
      status: r.status,
      at: (r.paid_at ?? r.created_at) as string,
      customer: profileMap.get(r.user_id) ?? "לקוח",
    };
  });


  return { transactions: txs, monthly: series as number[], totals: { revenue: totalRevenue, redemptions: paid.length, pending: pending.length },
    approvalStatus: sup.approval_status ?? null, hasDeals: deals.length > 0 };
}

export function supplierRevenueOptions(uid: string, email: string, client: QueryClient) {
  return {
    queryKey: ["supplier-workspace", uid, "revenue"],
    networkMode: "always", gcTime: 30 * 60_000, staleTime: 30000, refetchOnMount: "always", retry: false,
    queryFn: () => withTimeout(loadRevenue(uid, email, client), "טעינת הכנסות", 12000),
  } as const;
}

export default function SupplierRevenue() {
  const navigate = useNavigate();
  const { user } = useApp();
  const client = useQueryClient();
  const result = useQuery({
    ...supplierRevenueOptions(user?.id ?? "", user?.email ?? "", client),
    enabled: !!user?.id,
  });
  const loading = !!user?.id && result.isPending;
  const error = !result.data && (result.error || !user?.id);
  const { transactions, monthly, totals, approvalStatus, hasDeals } = result.data ?? empty;

  const maxBar = useMemo(() => Math.max(...monthly, 1), [monthly]);
  const monthLabels = useMemo(() => {
    const labels: string[] = [];
    const months = ["ינו", "פבר", "מרץ", "אפר", "מאי", "יונ", "יול", "אוג", "ספט", "אוק", "נוב", "דצמ"];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(months[d.getMonth()]);
    }
    return labels;
  }, []);

  const isEmpty = totals.revenue === 0 && transactions.length === 0;

  const title = "הכנסות";

  if (loading) {
    return (
      <SupplierPage title={title}>
        <SupplierSkeleton rows={3} height={110} label="טוען נתוני הכנסות..." />
      </SupplierPage>
    );
  }

  if (error) return (
    <SupplierPage title={title}>
      <ErrorState description={getFriendlyLoadError(result.error ?? new Error("יש להתחבר כספק."))}
        onRetry={() => { if (user?.id) void result.refetch(); }} />
    </SupplierPage>
  );

  return (
    <SupplierPage title={title}>
      <SupplierPendingBanner status={approvalStatus} />
      {result.isError && (
        <div className="sp-notice">מוצגים נתונים אחרונים. <button type="button" onClick={() => void result.refetch()}>נסו לעדכן</button></div>
      )}

      <div className={isEmpty ? "space-y-3" : "sp-grid sp-split"}>
        <div className="space-y-4 min-w-0">
          <section className="sp-card sp-card--pad">
            <div className="text-[13px] font-semibold text-muted-foreground">סה״כ הכנסות</div>
            <div className="mt-1 text-[32px] font-extrabold leading-tight tabular-nums"><bdi>{formatILS(totals.revenue)}</bdi></div>
            {isEmpty && <div className="text-[12px] text-muted-foreground mt-1">כאן יופיע סיכום אחרי המימושים הראשונים</div>}
            <div className="mt-3 grid grid-cols-2 border-t border-[var(--sp-line)] pt-3">
              <div>
                <div className="text-[12px] text-muted-foreground">מימושים</div>
                <div className="text-[19px] font-extrabold tabular-nums">{totals.redemptions}</div>
              </div>
              <div className="border-s border-[var(--sp-line)] ps-4">
                <div className="text-[12px] text-muted-foreground">ממתינים</div>
                <div className="text-[19px] font-extrabold tabular-nums">{totals.pending}</div>
              </div>
            </div>
          </section>

          {!isEmpty && (
            <SupplierSection title="הכנסות חודשיות" hint="6 חודשים אחרונים">
              <div className="sp-card sp-card--pad">
                <div className="flex items-end justify-between gap-2 h-[140px]">
                  {monthly.map((v, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center justify-end gap-2 min-w-0">
                      <div className="text-[10.5px] font-bold leading-none">{v > 0 ? shortILS(v) : ""}</div>
                      <div className="w-full max-w-[34px] rounded-t-md bg-[var(--sp-green)]" style={{ height: v > 0 ? Math.max(4, (v / maxBar) * 100) : 2, opacity: i === monthly.length - 1 ? 1 : 0.55 }} />
                      <div className="text-[11px] text-muted-foreground">{monthLabels[i]}</div>
                    </div>
                  ))}
                </div>
              </div>
            </SupplierSection>
          )}
        </div>

        <div className="space-y-4 min-w-0">
          {isEmpty ? (
            <SupplierEmpty
              icon={<Wallet />}
              title={isSupplierLocked(approvalStatus)
                ? "הכנסות יופיעו אחרי האישור והמימושים"
                : hasDeals ? "עוד אין מימושים על ההצעות" : "התחילו מהצעה — ההכנסות יגיעו אחריה"}
              description={isSupplierLocked(approvalStatus)
                ? "אחרי האישור תוכלו לפרסם הצעות ולקבל פיקדונות. המסך הזה יציג סיכום חודשי ועסקאות."
                : "כשלקוח מממש קופון או משלם דמי השתתפות — העסקה תופיע כאן עם סכום ותאריך."}
              action={isSupplierLocked(approvalStatus) ? (
                <button type="button" onClick={() => navigate("/supplier/profile/edit")} className="sp-btn sp-btn--primary">השלמת פרופיל</button>
              ) : (
                <button type="button" onClick={() => navigate(hasDeals ? "/supplier/offers" : "/supplier/offers/new")} className="sp-btn sp-btn--primary">
                  {hasDeals ? <><Briefcase aria-hidden="true" /> להצעות שלי</> : <><Plus aria-hidden="true" /> יצירת הצעה</>}
                </button>
              )}
            />
          ) : (
            <SupplierSection title="עסקאות אחרונות">
              <div className="sp-card sp-divided overflow-hidden">
                {transactions.map((t) => (
                  <div key={t.id} className="sp-row">
                    <div className="sp-row__body">
                      <strong dir="auto">{t.title}</strong>
                      <span>{t.customer} · {timeAgo(t.at)}</span>
                    </div>
                    <div className="shrink-0 text-end">
                      <div className="text-[14px] font-extrabold tabular-nums"><bdi>{formatILS(t.amount)}</bdi></div>
                      <span className={`sp-chip ${t.status === "paid" ? "sp-chip--green" : "sp-chip--amber"}`}>{t.status === "paid" ? "שולם" : "ממתין"}</span>
                    </div>
                  </div>
                ))}
              </div>
            </SupplierSection>
          )}
          <div className="sp-card sp-divided overflow-hidden">
            <button type="button" className="sp-row" onClick={() => navigate("/supplier/redemptions")}>
              <span className="sp-row__body"><strong>לכל המימושים</strong></span>
              <ChevronLeft className="sp-row__chevron h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className="sp-row" onClick={() => navigate("/supplier/deposits")}>
              <span className="sp-row__body"><strong>פיקדונות לאישור</strong></span>
              <ChevronLeft className="sp-row__chevron h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </SupplierPage>
  );
}
