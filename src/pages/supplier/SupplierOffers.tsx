import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus, Briefcase, Pencil, Eye, ChevronDown, Tag,
} from "lucide-react";
import { ErrorState } from "@/components/ds";
import { SupplierEmpty, SupplierPage, SupplierSegmented, SupplierSkeleton, SupplierStats } from "@/components/supplier/SupplierUI";
import { supabase } from "@/integrations/supabase/client";
import { isShowcase, SHOWCASE_SUPPLIER, SHOWCASE_SUPPLIER_DEALS, SHOWCASE_SUPPLIER_DEAL_COUNTS } from "@/lib/showcase";
import { getWorkspaceSupplier } from "@/lib/supplierIdentityQuery";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useApp } from "@/store/AppStore";
import { withTimeout, getFriendlyLoadError } from "@/lib/safeAsync";
import { describeOffer, type OfferTier, type OfferType } from "@/lib/offerPricing";
import { DealActionsMenu } from "@/components/deals/DealActionsMenu";
import { SmartImg } from "@/components/ui/SmartImg";
import { SupplierPendingBanner, isSupplierLocked } from "@/components/supplier/SupplierWorkspace";

type DealRow = {
  id: string;
  title: string;
  status: string;
  original_price: number | null;
  discounted_price: number | null;
  discount_percentage: number | null;
  base_price: number | null;
  offer_type: string | null;
  tiers: OfferTier[] | null;
  cover_image_url: string | null;
  target_participants: number | null;
  created_at: string;
};

type StatusKey = "all" | "active" | "closed";

// ---------- helpers ----------
function extractPriceNum(headline: string): number {
  const m = headline.replace(/,/g, "").match(/[\d.]+/);
  return m ? parseFloat(m[0]) : 0;
}

const ILS = (n: number) => `₪${Math.round(n).toLocaleString("he-IL")}`;
const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` :
  n >= 1_000 ? `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}K` :
  `${n}`;

function daysAgo(iso: string): number {
  const diff = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

// ---------- small UI ----------
function StatusPill({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    active: ["פעילה", "sp-chip--green"],
    closed: ["הסתיימה", ""],
    pending: ["ממתינה", "sp-chip--amber"],
    draft: ["טיוטה", "sp-chip--amber"],
    inactive: ["לא פעילה", ""],
  };
  const [label, tone] = map[status] ?? [status, ""];
  return <span className={`sp-chip ${tone}`}>{label}</span>;
}

async function loadOffers(uid: string, email: string, client: QueryClient) {
  const supplier = await getWorkspaceSupplier(client, uid, email);
  const counts: Record<string, number> = {};
  const saves: Record<string, number> = {};
  const base = { supplierId: supplier?.id ?? null, approvalStatus: supplier?.approval_status ?? null,
    participantsByDeal: counts, savesByDeal: saves };
  if (!supplier) return { ...base, deals: [] as DealRow[] };
  const { data, error } = await supabase.from("deals")
    .select("id, title, status, original_price, discounted_price, discount_percentage, base_price, offer_type, tiers, cover_image_url, target_participants, created_at")
    .eq("supplier_id", supplier.id).eq("is_deleted", false).order("created_at", { ascending: false });
  if (error) throw error;
  const deals = (data ?? []) as unknown as DealRow[];
  const ids = deals.map(d => d.id);
  if (ids.length) {
    const [interests, favs] = await Promise.all([
      supabase.from("deal_interests").select("deal_id").in("deal_id", ids).eq("is_deleted", false).eq("is_demo", false),
      supabase.from("favorites").select("deal_id").in("deal_id", ids),
    ]);
    if (interests.error) throw interests.error;
    if (favs.error) throw favs.error;
    (interests.data ?? []).forEach(row => { counts[row.deal_id] = (counts[row.deal_id] ?? 0) + 1; });
    (favs.data ?? []).forEach(row => { saves[row.deal_id] = (saves[row.deal_id] ?? 0) + 1; });
  }
  return { ...base, deals };
}

export function supplierOffersOptions(uid: string, email: string, client: QueryClient) {
  return {
    queryKey: ["supplier-workspace", uid, "offers"],
    networkMode: "always", gcTime: 30 * 60_000, staleTime: 30000, refetchOnMount: "always", retry: false,
    queryFn: () => withTimeout(loadOffers(uid, email, client), "טעינת הצעות", 12000),
  } as const;
}

// ---------- page ----------
export default function SupplierOffers() {
  const { user } = useApp();
  const client = useQueryClient();
  const showcase = isShowcase();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusKey>("all");
  const result = useQuery({
    ...supplierOffersOptions(user?.id ?? "", user?.email ?? "", client),
    enabled: !!user?.id && !showcase,
  });
  const data = showcase ? {
    supplierId: SHOWCASE_SUPPLIER.id, approvalStatus: "approved",
    deals: SHOWCASE_SUPPLIER_DEALS as unknown as DealRow[],
    participantsByDeal: Object.fromEntries(Object.entries(SHOWCASE_SUPPLIER_DEAL_COUNTS).map(([k, v]) => [k, v.interests])),
    savesByDeal: Object.fromEntries(Object.entries(SHOWCASE_SUPPLIER_DEAL_COUNTS).map(([k, v]) => [k, v.favorites])),
  } : result.data;
  const loading = !showcase && !!user?.id && result.isPending;
  const error = !showcase && !data && (result.error || !user?.id)
    ? getFriendlyLoadError(result.error ?? new Error("יש להתחבר כספק.")) : null;
  const supplierId = data?.supplierId ?? null;
  const approvalStatus = data?.approvalStatus ?? null;
  const deals = data?.deals ?? [];
  const participantsByDeal = data?.participantsByDeal ?? {};
  const savesByDeal = data?.savesByDeal ?? {};
  const refresh = () => { if (!showcase && user?.id) void result.refetch(); };

  const unitPriceForDeal = (d: DealRow): number => {
    if (d.discounted_price && d.discounted_price > 0) return Number(d.discounted_price);
    const base = Number(d.base_price ?? d.original_price ?? 0);
    if (d.discount_percentage && base > 0) return base * (1 - Number(d.discount_percentage) / 100);
    const tiers = Array.isArray(d.tiers) ? d.tiers : [];
    if (tiers.length > 0) {
      const display = describeOffer({
        offer_type: ((d.offer_type as OfferType | null) ?? "percentage") as OfferType,
        original_price: d.original_price, discounted_price: d.discounted_price,
        discount_percentage: d.discount_percentage, base_price: d.base_price, tiers,
      }, 0);
      return extractPriceNum(display.headline);
    }
    return base;
  };

  // Top stats — real data only
  const totals = useMemo(() => {
    const active = deals.filter((d) => d.status === "active");
    const closed = deals.filter((d) => d.status === "closed");
    const newLeads = deals.reduce((s, d) => s + (participantsByDeal[d.id] ?? 0), 0);
    const totalSaves = deals.reduce((s, d) => s + (savesByDeal[d.id] ?? 0), 0);
    const potential = active.reduce(
      (s, d) => s + unitPriceForDeal(d) * Math.max(0, participantsByDeal[d.id] ?? 0),
      0,
    );
    return {
      activeCount: active.length,
      closedCount: closed.length,
      newLeads,
      totalSaves,
      potential,
    };
  }, [deals, participantsByDeal, savesByDeal]);

  const filtered = useMemo(() => {
    if (filter === "all") return deals;
    return deals.filter((d) => d.status === filter);
  }, [deals, filter]);


  // ---------- render ----------
  const showList = !loading && !error && !!supplierId;
  const canCreate = !!supplierId && !isSupplierLocked(approvalStatus);
  return (
    <SupplierPage
      title="ההצעות שלי"
      action={canCreate && deals.length > 0 ? (
        <Link to="/supplier/offers/new" className="sp-btn sp-btn--primary sp-btn--sm">
          <Plus aria-hidden="true" /> הצעה חדשה
        </Link>
      ) : undefined}
    >
      <SupplierPendingBanner status={approvalStatus} />
      {result.isError && data && (
        <div className="sp-notice">מוצגים נתונים אחרונים. <button type="button" onClick={refresh}>נסו לעדכן</button></div>
      )}

      {showList && deals.length > 0 && (
        <>
          <SupplierStats items={[
            { label: "פעילות", value: totals.activeCount },
            { label: "מצטרפים", value: totals.newLeads },
            { label: "שמירות", value: totals.totalSaves },
            { label: "הכנסה צפויה", value: ILS(totals.potential) },
          ]} />
          <SupplierSegmented<StatusKey>
            label="סינון לפי סטטוס"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "הכל", count: deals.length },
              { value: "active", label: "פעילות", count: totals.activeCount },
              { value: "closed", label: "הסתיימו", count: totals.closedCount },
            ]}
          />
        </>
      )}

      {loading && <SupplierSkeleton rows={3} height={150} />}
      {!loading && error && <ErrorState title="שגיאה בטעינה" description={error} onRetry={refresh} />}
      {!loading && !error && !supplierId && (
        <SupplierEmpty icon={<Briefcase />} title="חסר פרופיל ספק" description="השלם את פרטי הספק לפני יצירת הצעות."
          action={<Link to="/supplier/profile/edit" className="sp-btn sp-btn--primary">השלמת פרטים</Link>} />
      )}
      {showList && deals.length === 0 && (
        <SupplierEmpty
          icon={<Briefcase />}
          title={isSupplierLocked(approvalStatus) ? "הצעות אחרי האישור" : "אין הצעות עדיין"}
          description={
            isSupplierLocked(approvalStatus)
              ? "בינתיים אפשר להשלים את הפרופיל. אחרי האישור תוכלו לפרסם הצעה ולקבל לידים."
              : "צרו את ההצעה הראשונה — דיירים בפרויקטים רלוונטיים יוכלו לפנות אליכם."
          }
          action={
            isSupplierLocked(approvalStatus)
              ? <Link to="/supplier/profile/edit" className="sp-btn sp-btn--primary">השלמת פרופיל</Link>
              : <Link to="/supplier/offers/new" className="sp-btn sp-btn--primary"><Plus aria-hidden="true" /> יצירת הצעה ראשונה</Link>
          }
        />
      )}
      {showList && deals.length > 0 && filtered.length === 0 && (
        <SupplierEmpty icon={<Briefcase />} title="אין הצעות בסטטוס הזה"
          action={<button type="button" className="sp-btn sp-btn--secondary" onClick={() => setFilter("all")}>להצגת כל ההצעות</button>} />
      )}

      {showList && filtered.length > 0 && (
        <div className="sp-grid sp-grid--2">
          {filtered.map((d) => (
            <OfferCard
              key={d.id}
              deal={d}
              participants={participantsByDeal[d.id] ?? 0}
              saves={savesByDeal[d.id] ?? 0}
              unitPrice={unitPriceForDeal(d)}
              expanded={expandedId === d.id}
              onChanged={refresh}
              onToggle={() => setExpandedId(expandedId === d.id ? null : d.id)}
            />
          ))}
        </div>
      )}
    </SupplierPage>
  );
}

// ---------- Offer card ----------
function OfferCard({
  deal: d, participants, saves, unitPrice, expanded, onChanged, onToggle,
}: {
  deal: DealRow; participants: number; saves: number; unitPrice: number; expanded: boolean;
  onChanged: () => void; onToggle: () => void;
}) {
  const offerType = ((d.offer_type as OfferType | null) ?? "percentage") as OfferType;
  const tiers = Array.isArray(d.tiers) ? d.tiers : [];
  const display = describeOffer({
    offer_type: offerType, original_price: d.original_price, discounted_price: d.discounted_price,
    discount_percentage: d.discount_percentage, base_price: d.base_price, tiers,
  }, 0);
  const tierMax = tiers.reduce((m, t) => Math.max(m, Number(t?.minParticipants ?? 0)), 0);
  const goal = Math.max(1, Number(d.target_participants ?? 0) || tierMax || 10);
  const pct = Math.min(100, Math.round((participants / goal) * 100));
  const nextTier = tiers.find((t) => Number(t?.minParticipants ?? 0) > participants && t?.discounted_price);

  return (
    <article className="sp-card overflow-hidden">
      <div className="flex gap-3 p-3">
        <div className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-xl bg-[var(--sp-sunken)] grid place-items-center text-[var(--sp-muted)]">
          {d.cover_image_url
            ? <SmartImg src={d.cover_image_url} size="card" alt="" className="absolute inset-0 w-full h-full object-cover" />
            : <Tag className="h-6 w-6" aria-hidden="true" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1">
            <h3 dir="auto" className="text-[15px] font-extrabold leading-snug line-clamp-2">{d.title}</h3>
            <div className="shrink-0 -mt-1.5 -me-1.5">
              <DealActionsMenu dealId={d.id} status={d.status} onChanged={onChanged} />
            </div>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-[18px] font-extrabold leading-none">{display.headline}</span>
            {d.original_price ? (
              <span className="text-[12px] text-muted-foreground line-through">₪{d.original_price.toLocaleString("he-IL")}</span>
            ) : null}
          </div>
          <div className="mt-2"><StatusPill status={d.status} /></div>
        </div>
      </div>

      <div className="px-3 pb-3">
        <div className="flex items-center justify-between text-[12px] text-muted-foreground mb-1.5">
          <span>{participants} מתוך {goal} מצטרפים</span>
          <bdi className="font-bold text-[var(--sp-ink)]">{pct}%</bdi>
        </div>
        <div className="sp-progress"><div style={{ width: `${pct}%` }} /></div>

        {expanded && (
          <div className="mt-3 space-y-3">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
              {[
                { label: "שמירות", value: compact(saves) },
                { label: "ימי פעילות", value: daysAgo(d.created_at) },
                { label: "הכנסה ממצטרפים", value: ILS(unitPrice * Math.max(0, participants)) },
                { label: "חיסכון לדיירים", value: ILS(Math.max(0, (d.original_price ?? 0) - unitPrice)) },
              ].map((row) => (
                <div key={row.label}>
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="text-[15px] font-extrabold tabular-nums">{row.value}</dd>
                </div>
              ))}
            </dl>
            {nextTier && (
              <p className="rounded-lg bg-[var(--sp-green-soft)] px-3 py-2 text-[12px] font-semibold text-[var(--sp-green)]">
                המדרגה הבאה: ₪{Math.round(Number(nextTier.discounted_price)).toLocaleString("he-IL")} מ-{Number(nextTier.minParticipants)} מצטרפים
              </p>
            )}
          </div>
        )}

        <div className="mt-3 flex items-center gap-2">
          <Link to={`/supplier/offers/${d.id}/edit`} className="sp-btn sp-btn--primary sp-btn--sm flex-1">
            <Pencil aria-hidden="true" /> ניהול הצעה
          </Link>
          <Link to={`/deals/${d.id}`} className="sp-btn sp-btn--secondary sp-btn--sm flex-1">
            <Eye aria-hidden="true" /> צפייה בהצעה
          </Link>
          <button type="button" onClick={onToggle} aria-expanded={expanded} aria-label={expanded ? "הסתרת נתוני ההצעה" : "נתוני ההצעה"} className="sp-iconbtn !h-10 !w-10">
            <ChevronDown aria-hidden="true" className={expanded ? "rotate-180" : ""} />
          </button>
        </div>
      </div>
    </article>
  );
}
