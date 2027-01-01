import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useApp } from "@/store/AppStore";
import { Link } from "react-router-dom";
import {
  Inbox, Loader2, Phone, Mail, MessageCircle, Building2, CheckCircle2, Check, X,
  Trash2, RotateCcw, Archive, Clock, PlusCircle, Search, ArrowUpDown, Star,
  StickyNote, Send, Flame, MoreHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { ErrorState } from "@/components/ds";
import { SupplierEmpty, SupplierPage, SupplierSegmented, SupplierSkeleton } from "@/components/supplier/SupplierUI";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { isShowcase, SHOWCASE_LEADS, SHOWCASE_SUPPLIER_DEALS } from "@/lib/showcase";
import { ils } from "@/lib/offerPricing";
import { normalizeWhatsappUrl } from "@/lib/whatsapp";
import { isAdminEmail } from "@/lib/auth";
import { getFriendlyLoadError, withTimeout } from "@/lib/safeAsync";
import { getWorkspaceSupplier } from "@/lib/supplierIdentityQuery";
import { SmartImg } from "@/components/ui/SmartImg";
import { SupplierPendingBanner, isSupplierLocked } from "@/components/supplier/SupplierWorkspace";

type DealLite = { id: string; title: string; cover_image_url?: string | null; gallery_images?: string[] | null };
type InterestRow = {
  id: string;
  user_id: string;
  deal_id: string;
  status: string;
  deposit_required: boolean;
  deposit_amount: number;
  deposit_status: string;
  created_at: string;
  full_name: string | null;
  phone: string | null;
  city: string | null;
  project_name: string | null;
  estimated_quantity: number | null;
  lead_status: string | null;
  notes: string | null;
  supplier_notes?: string | null;
  supplier_starred?: boolean | null;
  is_deleted?: boolean;
  deleted_at?: string | null;
  direct_deposit_status?: string | null;
  direct_deposit_amount?: number | null;
  resident_marked_paid_at?: string | null;
  supplier_confirmed_at?: string | null;
};
type DirectInquiry = { id: string; supplier_id: string; full_name: string | null; phone: string | null; email: string | null; city: string | null; project_name: string | null; message: string | null; status: string; created_at: string };
const directClosed = (i: DirectInquiry) => ["closed", "rejected", "completed"].includes(i.status);
const directNew = (i: DirectInquiry) => ["new", "pending"].includes(i.status);
type ProfileLite = { id: string; full_name: string | null; phone: string | null; email: string | null };

const TRASH_DAYS = 30;
const HOURS_24 = 24 * 3600_000;

type LeadStage = "new" | "in_progress" | "offer_sent" | "closed";
type TabKey = "all" | "open" | "closed";
type SortKey = "newest" | "oldest" | "status" | "deal" | "joiners";

const daysLeftToPurge = (deletedAt?: string | null) => {
  if (!deletedAt) return TRASH_DAYS;
  const ms = new Date(deletedAt).getTime() + TRASH_DAYS * 86400_000 - Date.now();
  return Math.max(0, Math.ceil(ms / 86400_000));
};

function initialsOf(name: string | null | undefined): string {
  const t = (name ?? "").trim();
  if (!t) return "ד";
  const parts = t.split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).trim() || "ד";
}
function timeAgoHe(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "עכשיו";
  if (m < 60) return `לפני ${m} ד׳`;
  const h = Math.floor(m / 60);
  if (h < 24) return `לפני ${h} שע׳`;
  const d = Math.floor(h / 24);
  if (d < 7) return `לפני ${d} ימים`;
  return new Date(iso).toLocaleDateString("he-IL");
}
function interestStage(i: InterestRow): LeadStage {
  if (["paid", "committed"].includes(i.deposit_status) || i.direct_deposit_status === "confirmed_by_supplier") return "closed";
  if (i.lead_status === "approved" || i.direct_deposit_status === "marked_paid_by_resident" || i.direct_deposit_status === "awaiting_payment") return "offer_sent";
  if (i.status === "pending_deposit") return "in_progress";
  return "new";
}
function isHot(createdAt: string, stage: LeadStage): boolean {
  const age = Date.now() - new Date(createdAt).getTime();
  return stage !== "closed" && age < HOURS_24;
}

function StageChip({ stage, hot }: { stage: LeadStage; hot: boolean }) {
  const cfg: Record<LeadStage, [string, string]> = {
    new: ["חדש", "sp-chip--amber"],
    in_progress: ["בטיפול", ""],
    offer_sent: ["הצעה", "sp-chip--green"],
    closed: ["נסגר", ""],
  };
  if (hot) return <span className="sp-chip sp-chip--amber"><Flame aria-hidden="true" /> חם</span>;
  const [label, tone] = cfg[stage];
  return <span className={`sp-chip ${tone}`}>{label}</span>;
}

const emptyLeads = () => ({
  deals: [] as DealLite[], directInquiries: [] as DirectInquiry[], interests: [] as InterestRow[],
  trashedInterests: [] as InterestRow[], profiles: {} as Record<string, ProfileLite>,
  isAdmin: false, approvalStatus: null as string | null,
});
type LeadsData = ReturnType<typeof emptyLeads>;
async function loadLeads(userId: string, email: string, client: QueryClient): Promise<LeadsData> {
  const snapshot = emptyLeads();
  snapshot.isAdmin = isAdminEmail(email);
  const sup = await getWorkspaceSupplier(client, userId, email);
  if (!sup) {
    throw new Error("לא נמצא פרופיל ספק. השלם את הפרטים תחילה.");
  }
  snapshot.approvalStatus = sup.approval_status;

  const [dealsResult, inquiriesResult] = await Promise.all([
    supabase.from("deals").select("id,title,cover_image_url,gallery_images,is_deleted").eq("supplier_id", sup.id),
    supabase.from("supplier_inquiries").select("id,supplier_id,full_name,phone,email,city,project_name,message,status,created_at").eq("supplier_id", sup.id).eq("is_deleted", false).order("created_at", { ascending: false }),
  ]);
  if (dealsResult.error) throw dealsResult.error;
  if (inquiriesResult.error) throw inquiriesResult.error;
  const dealsData = dealsResult.data;
  snapshot.directInquiries = inquiriesResult.data ?? [];
  const allDeals = (dealsData ?? []) as Array<DealLite & { is_deleted?: boolean }>;
  snapshot.deals = allDeals;

  let activeList: InterestRow[] = [];
  let trashedList: InterestRow[] = [];
  if (allDeals.length) {
    const dealIds = allDeals.map((d) => d.id);
    const { data: ints, error: iErr } = await supabase
      .from("deal_interests")
      .select("id,user_id,deal_id,status,deposit_required,deposit_amount,deposit_status,created_at,is_demo,full_name,phone,city,project_name,estimated_quantity,lead_status,notes,supplier_notes,supplier_starred,is_deleted,deleted_at,direct_deposit_status,direct_deposit_amount,resident_marked_paid_at,supplier_confirmed_at")
      .in("deal_id", dealIds)
      .eq("is_demo", false)
      .order("created_at", { ascending: false });
    if (iErr) throw iErr;
    const all = (ints ?? []) as InterestRow[];
    activeList = all.filter((i) => !i.is_deleted);
    trashedList = all.filter((i) => i.is_deleted);

  }

  snapshot.interests = activeList; snapshot.trashedInterests = trashedList;
  return snapshot;
}
export function supplierLeadsOptions(uid: string, email: string, client: QueryClient) {
  return { queryKey: ["supplier-workspace", uid, "leads"], queryFn: () =>
    withTimeout(loadLeads(uid, email, client), "טעינת לידים", 12000),
    gcTime: 30 * 60_000, staleTime: 30000, refetchOnMount: true, retry: false, networkMode: "always" } as const;
}

export default function SupplierLeads() {
  const { user } = useApp();
  const qc = useQueryClient();
  const showcase = isShowcase();
  const options = supplierLeadsOptions(user?.id ?? "", user?.email ?? "", qc);
  const result = useQuery({ ...options, enabled: !!user?.id && !showcase });
  const data = showcase ? { ...emptyLeads(), approvalStatus: "approved",
    deals: SHOWCASE_SUPPLIER_DEALS as unknown as DealLite[], interests: SHOWCASE_LEADS as unknown as InterestRow[] } : result.data;
  const { deals, directInquiries, interests, trashedInterests, isAdmin, approvalStatus } = data ?? emptyLeads();
  const profileIds = Array.from(new Set([...interests, ...trashedInterests].map(i => i.user_id).filter(Boolean))).sort();
  // Secondary enrichment must never block the actual lead list or direct inquiries.
  const profileResult = useQuery({
    queryKey: ["supplier-workspace", user?.id, "lead-profiles", profileIds],
    enabled: !!user?.id && !showcase && profileIds.length > 0,
    networkMode: "always", staleTime: 30000, retry: false,
    queryFn: async () => {
      const { data: profs, error } = await withTimeout(supabase
        .from("profiles").select("id,full_name,phone,email").in("id", profileIds), "פרטי לידים", 3500);
      if (error) throw error;
      return Object.fromEntries((profs ?? []).map(p => [p.id, p as ProfileLite]));
    },
  });
  const profiles = profileResult.data ?? data?.profiles ?? {};
  const loading = !data && !!user?.id && result.isPending;
  const error = !data && (result.error || !user?.id) ? getFriendlyLoadError(result.error ?? new Error("יש להתחבר כספק."), "שגיאה בטעינת הלידים") : null;
  const change = (fn: (prev: LeadsData) => LeadsData) => {
    void qc.cancelQueries({ queryKey: options.queryKey, exact: true });
    qc.setQueryData<LeadsData>(options.queryKey, prev => prev ? fn(prev) : prev);
    void qc.invalidateQueries({ queryKey: ["supplier-workspace", user?.id, "dashboard"] });
  };
  const setInterests = (fn: (prev: InterestRow[]) => InterestRow[]) =>
    change(prev => ({ ...prev, interests: fn(prev.interests) }));
  const setDirectInquiries = (fn: (prev: DirectInquiry[]) => DirectInquiry[]) =>
    change(prev => ({ ...prev, directInquiries: fn(prev.directInquiries) }));
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusBusy, setStatusBusy] = useState<string | null>(null);
  const [showTrash, setShowTrash] = useState(false);
  const [swipeId, setSwipeId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string } | null>(null);
  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [noteEdit, setNoteEdit] = useState<{ id: string; value: string } | null>(null);
  const [disputeFor, setDisputeFor] = useState<{ id: string; reason: string } | null>(null);
  const touchStartX = useRef(0);

  const updateLeadStatus = async (interestId: string, status: "approved" | "rejected") => {
    setStatusBusy(interestId);
    try {
      const { error } = await supabase.rpc("approve_lead_and_deposit", {
        _interest_id: interestId,
        _lead_status: status,
      });
      if (error) throw error;
      setInterests((prev) => prev.map((i) => (i.id === interestId ? {
        ...i,
        lead_status: status,
        status: status === "approved" ? (i.deposit_required ? "pending_deposit" : "approved") : "rejected",
        deposit_status: status === "approved" && i.deposit_required ? "pending" : i.deposit_status,
      } : i)));
      toast.success(status === "approved" ? "הליד אושר — סטטוס: הצעה נשלחה" : "הליד סומן כלא רלוונטי");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "עדכון נכשל");
    } finally {
      setStatusBusy(null);
    }
  };

  const toggleStar = async (i: InterestRow) => {
    const next = !i.supplier_starred;
    try {
      const { error } = await supabase.rpc("supplier_update_interest_meta", {
        _interest_id: i.id, _starred: next, _notes: null,
      });
      if (error) throw error;
      setInterests((prev) => prev.map((x) => (x.id === i.id ? { ...x, supplier_starred: next } : x)));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "פעולה נכשלה");
    }
  };

  const saveNotes = async () => {
    if (!noteEdit) return;
    setStatusBusy(noteEdit.id);
    try {
      const { error } = await supabase.rpc("supplier_update_interest_meta", {
        _interest_id: noteEdit.id, _notes: noteEdit.value, _starred: null,
      });
      if (error) throw error;
      setInterests((prev) => prev.map((x) => (x.id === noteEdit.id ? { ...x, supplier_notes: noteEdit.value } : x)));
      toast.success("ההערה נשמרה");
      setNoteEdit(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "שמירה נכשלה");
    } finally {
      setStatusBusy(null);
    }
  };

  const softDeleteInterest = async (id: string) => {
    setStatusBusy(id);
    try {
      const { error } = await supabase.rpc("supplier_soft_delete_interest", { _interest_id: id });
      if (error) throw error;
      change(prev => {
        const removed = prev.interests.find(i => i.id === id);
        return { ...prev, interests: prev.interests.filter(i => i.id !== id),
          trashedInterests: removed ? [{ ...removed, is_deleted: true, deleted_at: new Date().toISOString() }, ...prev.trashedInterests] : prev.trashedInterests };
      });
      setSwipeId(null);
      toast.success(`הועבר לסל מחזור · ימחק בעוד ${TRASH_DAYS} ימים`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "מחיקה נכשלה");
    } finally {
      setStatusBusy(null);
    }
  };
  const restoreInterest = async (id: string) => {
    setStatusBusy(id);
    try {
      const { error } = await supabase.rpc("supplier_restore_interest", { _interest_id: id });
      if (error) throw error;
      change(prev => {
        const restored = prev.trashedInterests.find(i => i.id === id);
        return { ...prev, trashedInterests: prev.trashedInterests.filter(i => i.id !== id),
          interests: restored ? [{ ...restored, is_deleted: false, deleted_at: null }, ...prev.interests] : prev.interests };
      });
      toast.success("הליד שוחזר");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "שחזור נכשל");
    } finally {
      setStatusBusy(null);
    }
  };

  const markDepositPaid = async (userId: string, dealId: string) => {
    const key = userId + dealId;
    setBusyKey(key);
    try {
      const { data: pending, error: pErr } = await supabase
        .from("deposits").select("id").eq("user_id", userId).eq("deal_id", dealId)
        .eq("status", "pending").eq("is_deleted", false)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (pErr) throw pErr;
      if (!pending) { toast.message("אין תשלום דמי השתתפות ממתין לאישור"); return; }
      const { error: uErr } = await supabase.from("deposits")
        .update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", pending.id);
      if (uErr) throw uErr;
      setInterests((prev) => prev.map((i) => (
        i.user_id === userId && i.deal_id === dealId
          ? { ...i, status: "paid", lead_status: "approved", deposit_status: "paid" }
          : i
      )));
      toast.success("דמי ההשתתפות סומנו כשולמו");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "עדכון נכשל");
    } finally {
      setBusyKey(null);
    }
  };

  const confirmDirectDeposit = async (interestId: string) => {
    setStatusBusy(interestId);
    try {
      const { error } = await supabase.rpc("supplier_confirm_deposit", { _interest_id: interestId });
      if (error) throw error;
      setInterests((prev) => prev.map((i) => (i.id === interestId ? {
        ...i, direct_deposit_status: "confirmed_by_supplier",
        supplier_confirmed_at: new Date().toISOString(),
        status: "paid", lead_status: "approved", deposit_status: "paid",
      } : i)));
      toast.success("דמי ההשתתפות אושרו — הדייר הצטרף לעסקה");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "אישור נכשל");
    } finally {
      setStatusBusy(null);
    }
  };

  const disputeDirectDeposit = async (interestId: string, reason: string) => {
    setStatusBusy(interestId);
    try {
      const { error } = await supabase.rpc("supplier_dispute_deposit", { _interest_id: interestId, _reason: reason || null });
      if (error) throw error;
      setInterests((prev) => prev.map((i) => (i.id === interestId ? { ...i, direct_deposit_status: "disputed" } : i)));
      toast.success("סומן כלא התקבל — הדייר קיבל הודעה");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "פעולה נכשלה");
    } finally {
      setStatusBusy(null);
    }
  };

  const dealTitle = (id: string) => deals.find((d) => d.id === id)?.title ?? "עסקה שנמחקה";
  const dealCover = (id: string): string | null => {
    const d = deals.find((x) => x.id === id);
    return d?.cover_image_url || (d?.gallery_images && d.gallery_images[0]) || null;
  };

  const onTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const makeSwipeEnd = (id: string) => (e: React.TouchEvent) => {
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 60) setSwipeId(id);
    else if (Math.abs(dx) < 10 && swipeId === id) setSwipeId(null);
  };

  // === Stats ===
  const stats = useMemo(() => {
    let s_new = 0, s_in = 0, s_off = 0, s_closed = 0;
    for (const i of interests) {
      const st = interestStage(i);
      if (st === "new") s_new++;
      else if (st === "in_progress") s_in++;
      else if (st === "offer_sent") s_off++;
      else s_closed++;
    }
    for (const i of directInquiries) {
      if (directClosed(i)) s_closed++;
      else if (directNew(i)) s_new++;
      else s_in++;
    }
    return {
      total: interests.length + directInquiries.length,
      open: s_new + s_in + s_off,
      closed: s_closed,
      new: s_new,
      in_progress: s_in,
      offer_sent: s_off,
    };
  }, [interests, directInquiries]);

  // === Filter + search + sort ===
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let arr = interests.filter((i) => {
      const st = interestStage(i);
      if (tab === "all") return true;
      if (tab === "closed") return st === "closed";
      return st !== "closed";
    });
    if (q) {
      arr = arr.filter((i) => {
        const p = profiles[i.user_id];
        const name = (i.full_name || p?.full_name || "").toLowerCase();
        const phone = (i.phone || p?.phone || "").toLowerCase();
        const proj = (i.project_name || "").toLowerCase();
        const deal = dealTitle(i.deal_id).toLowerCase();
        return name.includes(q) || phone.includes(q) || proj.includes(q) || deal.includes(q);
      });
    }
    const stageOrder: Record<LeadStage, number> = { new: 0, in_progress: 1, offer_sent: 2, closed: 3 };
    const sorted = [...arr];
    if (sort === "newest") sorted.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    else if (sort === "oldest") sorted.sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
    else if (sort === "status") sorted.sort((a, b) => stageOrder[interestStage(a)] - stageOrder[interestStage(b)]);
    else if (sort === "deal") sorted.sort((a, b) => dealTitle(a.deal_id).localeCompare(dealTitle(b.deal_id), "he"));
    else if (sort === "joiners") sorted.sort((a, b) => (b.estimated_quantity ?? 0) - (a.estimated_quantity ?? 0));
    // Starred first regardless of sort
    sorted.sort((a, b) => Number(!!b.supplier_starred) - Number(!!a.supplier_starred));
    return sorted;
  }, [interests, profiles, tab, query, sort, deals]);

  const visibleDirect = useMemo(() => directInquiries.filter(i => {
    if (tab === "closed" && !directClosed(i)) return false;
    if (tab === "open" && directClosed(i)) return false;
    const q = query.trim().toLowerCase();
    return !q || [i.full_name, i.phone, i.email, i.city, i.project_name, i.message, "פנייה ישירה"].some(v => v?.toLowerCase().includes(q));
  }).sort((a, b) => sort === "status" ? Number(directClosed(a)) - Number(directClosed(b)) || Number(directNew(b)) - Number(directNew(a)) : sort === "oldest" ? +new Date(a.created_at) - +new Date(b.created_at) : +new Date(b.created_at) - +new Date(a.created_at)), [directInquiries, query, sort, tab]);

  const updateDirect = async (i: DirectInquiry, status: string) => {
    setStatusBusy(i.id);
    try {
      const { error } = await supabase.from("supplier_inquiries").update({ status }).eq("id", i.id).eq("supplier_id", i.supplier_id).select("id").single();
      if (error) throw error;
      setDirectInquiries(prev => prev.map(row => row.id === i.id ? { ...row, status } : row));
      toast.success("סטטוס הפנייה עודכן");
    } catch { toast.error("לא ניתן לעדכן את הפנייה. נסו שוב."); }
    finally { setStatusBusy(null); }
  };

  const renderDirect = (i: DirectInquiry) => {
    const wa = normalizeWhatsappUrl(i.phone);
    return <article key={i.id} className="sp-card sp-card--pad space-y-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 dir="auto" className="text-[16px] font-extrabold break-words">{i.full_name?.trim() || "דייר"}</h3>
          <p className="text-[12px] text-muted-foreground">
            {["פנייה ישירה", timeAgoHe(i.created_at), i.city, i.project_name].filter(Boolean).join(" · ")}
          </p>
        </div>
        <span className={`sp-chip ${directClosed(i) ? "" : directNew(i) ? "sp-chip--amber" : "sp-chip--green"}`}>{directClosed(i) ? "נסגרה" : directNew(i) ? "חדשה" : "בטיפול"}</span>
      </div>
      {i.message && <p dir="auto" className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">{i.message}</p>}
      {(i.phone || i.email) && (
        <div className="flex flex-wrap gap-2 items-center">
          {i.phone && <a href={"tel:" + i.phone} className="sp-btn sp-btn--secondary sp-btn--sm"><Phone aria-hidden="true"/><bdi dir="ltr">{i.phone}</bdi></a>}
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="sp-btn sp-btn--secondary sp-btn--sm"><MessageCircle aria-hidden="true"/> WhatsApp</a>}
          {i.email && <a href={"mailto:" + i.email} className="sp-btn sp-btn--secondary sp-btn--sm min-w-0"><Mail aria-hidden="true"/><bdi dir="ltr" className="break-all">{i.email}</bdi></a>}
        </div>
      )}
      {!directClosed(i) && (
        <button type="button" disabled={statusBusy !== null} onClick={() => updateDirect(i, directNew(i) ? "contacted" : "closed")} className={`sp-btn sp-btn--block ${directNew(i) ? "sp-btn--primary" : "sp-btn--secondary"}`}>
          {statusBusy === i.id ? "מעדכן..." : directNew(i) ? "סמן שנענה" : "סגור פנייה"}
        </button>
      )}
    </article>;
  };

  const renderLead = (i: InterestRow, trashed: boolean) => {
    const p = profiles[i.user_id];
    const name = i.full_name?.trim() || p?.full_name?.trim() || "דייר";
    const phone = i.phone?.trim() || p?.phone?.trim() || null;
    const email = p?.email ?? null;
    const wa = normalizeWhatsappUrl(phone);
    const stage = interestStage(i);
    const hot = isHot(i.created_at, stage);
    const cover = dealCover(i.deal_id);
    const isSwiped = swipeId === i.id && !trashed;
    const starred = !!i.supplier_starred;
    const joiners = i.estimated_quantity ?? 1;

    return (
      <div key={i.id} className="relative overflow-hidden rounded-[14px]">
        {isSwiped && (
          <button onClick={() => setConfirmDelete({ id: i.id })}
            className="absolute top-0 bottom-0 left-0 w-20 bg-destructive text-destructive-foreground flex items-center justify-center gap-1 text-[12px] font-bold z-0">
            <Trash2 className="h-4 w-4" aria-hidden="true" /> מחק
          </button>
        )}
        <div
          className="sp-card p-3.5 transition-transform relative z-10 h-full"
          style={isSwiped ? { transform: "translateX(80px)" } : undefined}
          onTouchStart={trashed ? undefined : onTouchStart}
          onTouchEnd={trashed ? undefined : makeSwipeEnd(i.id)}
        >
          <div className="flex items-start gap-3">
            {cover ? (
              <SmartImg src={cover} size="thumb" alt="" className="h-12 w-12 rounded-xl object-cover shrink-0" />
            ) : (
              <div className="h-12 w-12 rounded-xl grid place-items-center bg-[var(--sp-green-soft)] text-[var(--sp-green)] font-extrabold text-[14px] shrink-0" aria-hidden="true">
                {initialsOf(name).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 dir="auto" className="font-extrabold text-[15px] break-words">{name}</h3>
                <StageChip stage={stage} hot={hot} />
              </div>
              <Link to={`/deals/${i.deal_id}`} className="block text-[13px] text-[var(--sp-green)] font-bold truncate mt-0.5">
                {i.project_name || dealTitle(i.deal_id)}
              </Link>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {timeAgoHe(i.created_at)} · {joiners} {joiners === 1 ? "מצטרף" : "מצטרפים"}
              </p>
            </div>
            {!trashed && (
              <button onClick={() => toggleStar(i)} aria-label={starred ? "הסר חשוב" : "סמן חשוב"} aria-pressed={starred}
                className="sp-iconbtn -me-1.5 -mt-1.5">
                <Star aria-hidden="true" className={starred ? "text-[#9a6b12]" : "text-muted-foreground"} fill={starred ? "currentColor" : "none"} />
              </button>
            )}
          </div>

          {i.supplier_notes && (
            <button onClick={() => setNoteEdit({ id: i.id, value: i.supplier_notes ?? "" })}
              className="mt-2.5 w-full text-start text-[12px] bg-[#f8ecd4] rounded-lg px-2.5 py-2 flex items-start gap-1.5">
              <StickyNote className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#7a4d0b]" aria-hidden="true" />
              <span className="line-clamp-2 whitespace-pre-line">{i.supplier_notes}</span>
            </button>
          )}

          {!trashed && i.direct_deposit_status === "marked_paid_by_resident" && (
            <div className="mt-2.5 rounded-xl border border-[var(--sp-green)] bg-[var(--sp-green-soft)] p-2.5">
              <div className="text-[12px] font-bold text-[var(--sp-green)] mb-2">
                דייר סימן ששילם {ils(Number(i.direct_deposit_amount ?? i.deposit_amount))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => confirmDirectDeposit(i.id)} disabled={statusBusy === i.id} className="sp-btn sp-btn--primary sp-btn--sm">
                  <CheckCircle2 aria-hidden="true" /> אשר
                </button>
                <button onClick={() => setDisputeFor({ id: i.id, reason: "" })} disabled={statusBusy === i.id} className="sp-btn sp-btn--danger sp-btn--sm">
                  <X aria-hidden="true" /> לא התקבל
                </button>
              </div>
            </div>
          )}

          {trashed ? (
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[12px] text-muted-foreground">ימחק בעוד {daysLeftToPurge(i.deleted_at)} ימים</span>
              <button onClick={() => restoreInterest(i.id)} disabled={statusBusy === i.id} className="sp-btn sp-btn--secondary sp-btn--sm">
                <RotateCcw aria-hidden="true" /> שחזר
              </button>
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-2">
              {phone ? (
                <a href={`tel:${phone}`} className="sp-btn sp-btn--primary sp-btn--sm flex-1">
                  <Phone aria-hidden="true" /> חיוג
                </a>
              ) : (
                <span className="sp-btn sp-btn--secondary sp-btn--sm flex-1 !text-muted-foreground">אין טלפון</span>
              )}
              {wa ? (
                <a href={wa} target="_blank" rel="noreferrer" className="sp-btn sp-btn--secondary sp-btn--sm flex-1">
                  <MessageCircle aria-hidden="true" /> וואטסאפ
                </a>
              ) : null}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button aria-label="עוד פעולות" className="sp-btn sp-btn--secondary sp-btn--sm !px-0 w-11 shrink-0">
                    <MoreHorizontal aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setNoteEdit({ id: i.id, value: i.supplier_notes ?? "" })}>
                    <StickyNote className="h-4 w-4 me-2" /> הערה פנימית
                  </DropdownMenuItem>
                  {i.lead_status !== "approved" && (
                    <DropdownMenuItem onClick={() => updateLeadStatus(i.id, "approved")} disabled={statusBusy === i.id}>
                      <Send className="h-4 w-4 me-2" /> סמן כהצעה נשלחה
                    </DropdownMenuItem>
                  )}
                  {email && (
                    <DropdownMenuItem onClick={() => window.location.assign(`mailto:${email}`)}>
                      <Mail className="h-4 w-4 me-2" /> שלח אימייל
                    </DropdownMenuItem>
                  )}
                  {i.lead_status !== "rejected" && (
                    <DropdownMenuItem onClick={() => updateLeadStatus(i.id, "rejected")}>
                      <X className="h-4 w-4 me-2" /> סמן כלא רלוונטי
                    </DropdownMenuItem>
                  )}
                  {isAdmin && i.deposit_required && i.deposit_status !== "paid" && (
                    <DropdownMenuItem onClick={() => markDepositPaid(i.user_id, i.deal_id)}
                      disabled={busyKey === i.user_id + i.deal_id}>
                      <Check className="h-4 w-4 me-2" /> סמן דמי השתתפות כשולמו (אדמין)
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={() => setConfirmDelete({ id: i.id })}>
                    <Trash2 className="h-4 w-4 me-2" /> מחק ליד
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>
    );
  };

  const totalTrashed = trashedInterests.length;
  const locked = isSupplierLocked(approvalStatus);

  return (
    <SupplierPage
      title="לידים"
      subtitle="פניות שממתינות לכם"
      action={(totalTrashed > 0 || showTrash) ? (
        <button type="button" className="sp-btn sp-btn--ghost sp-btn--sm" onClick={() => { setShowTrash((v) => !v); setSwipeId(null); }}>
          <Archive aria-hidden="true" />
          {showTrash ? "חזרה ללידים" : `סל מחזור${totalTrashed ? ` (${totalTrashed})` : ""}`}
        </button>
      ) : undefined}
    >
      {loading ? (
        <SupplierSkeleton height={130} label="טוען פניות..." />
      ) : error ? (
        <ErrorState title="שגיאה בטעינה" description={error} onRetry={() => { void result.refetch(); }} />
      ) : (
        <>
          {result.isError && data && !showcase && (
            <div role="status" className="sp-notice">לא הצלחנו לעדכן את הנתונים · <button type="button" onClick={() => void result.refetch()}>נסו שוב</button></div>
          )}
          <SupplierPendingBanner status={approvalStatus} />

          {!showTrash && (
            <>
              <SupplierSegmented<TabKey>
                label="סינון לידים"
                value={tab}
                onChange={(value) => { setTab(value); setShowTrash(false); }}
                options={[
                  { value: "all", label: "הכל", count: stats.total },
                  { value: "open", label: "פתוחים", count: stats.open },
                  { value: "closed", label: "נסגרו", count: stats.closed },
                ]}
              />
              <div className="flex items-center gap-2">
                <div className="sp-search">
                  <Search aria-hidden="true" />
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חיפוש שם, טלפון או הצעה" aria-label="חיפוש לידים" />
                  {query && (
                    <button type="button" onClick={() => setQuery("")} aria-label="נקה" className="sp-search__clear">
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" className="sp-btn sp-btn--secondary shrink-0">
                      <ArrowUpDown aria-hidden="true" /> מיון
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>מיון לפי</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                      <DropdownMenuRadioItem value="newest">חדש ביותר</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="oldest">ישן ביותר</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="status">סטטוס</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="deal">הצעה</DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="joiners">מספר מצטרפים</DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </>
          )}

          {showTrash ? (
            totalTrashed === 0 ? (
              <SupplierEmpty icon={<Archive />} title="סל המחזור ריק" />
            ) : (
              <>
                <p className="text-[12px] text-muted-foreground">פריטים נמחקים אחרי {TRASH_DAYS} ימים.</p>
                <div className="sp-grid sp-grid--2">{trashedInterests.map((i) => renderLead(i, true))}</div>
              </>
            )
          ) : visible.length === 0 && visibleDirect.length === 0 ? (
            <SupplierEmpty
              icon={<Inbox />}
              title={query
                ? "לא נמצאו לידים תואמים"
                : locked
                  ? "עוד אין לידים — והחשבון בבדיקה"
                  : tab === "all" ? "עוד אין לידים" : tab === "open" ? "אין לידים פתוחים" : "אין לידים שנסגרו"}
              description={query
                ? "נסו מילים אחרות או נקו את החיפוש"
                : locked
                  ? "אחרי האישור, פניות מדיירים יופיעו כאן עם טלפון ושלב טיפול."
                  : tab === "all" ? "פרסמו הצעה פעילה — דיירים בפרויקטים רלוונטיים יוכלו לפנות אליכם." : "עברו ל״הכל״ או המתינו לפניות חדשות."}
              action={!query && locked ? (
                <Link to="/supplier/profile/edit" className="sp-btn sp-btn--primary">השלמת פרופיל</Link>
              ) : !query && tab === "all" ? (
                <Link to="/supplier/offers/new" className="sp-btn sp-btn--primary"><PlusCircle aria-hidden="true" /> יצירת הצעה</Link>
              ) : undefined}
            />
          ) : (
            <div className="sp-grid sp-grid--2">
              {visibleDirect.map(renderDirect)}
              {visible.map((i) => renderLead(i, false))}
            </div>
          )}
        </>
      )}

      <Dialog open={!!noteEdit} onOpenChange={(o) => !o && setNoteEdit(null)}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-right">הערות פנימיות</DialogTitle>
            <DialogDescription className="text-right text-[12px] text-muted-foreground">
              ההערות גלויות רק לך — הדייר לא רואה אותן.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={noteEdit?.value ?? ""}
            onChange={(e) => setNoteEdit((n) => n ? { ...n, value: e.target.value } : n)}
            placeholder="לדוגמה: התקשרתי, ביקש לחזור ביום ראשון..."
            rows={5}
            dir="rtl"
          />
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setNoteEdit(null)}>ביטול</Button>
            <Button onClick={saveNotes} disabled={!noteEdit || statusBusy === noteEdit?.id}>
              {statusBusy === noteEdit?.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "שמור"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!disputeFor} onOpenChange={(o) => !o && setDisputeFor(null)}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-right">התשלום לא התקבל?</DialogTitle>
            <DialogDescription className="text-right">הדייר יקבל הודעה. אפשר להוסיף סיבה (לא חובה).</DialogDescription>
          </DialogHeader>
          <Textarea
            aria-label="סיבה"
            value={disputeFor?.reason ?? ""}
            onChange={(e) => setDisputeFor((d) => d ? { ...d, reason: e.target.value } : d)}
            placeholder="לדוגמה: לא התקבל בחשבון"
            rows={3}
            dir="rtl"
          />
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDisputeFor(null)}>ביטול</Button>
            <Button variant="destructive" onClick={() => {
              if (!disputeFor) return;
              void disputeDirectDeposit(disputeFor.id, disputeFor.reason);
              setDisputeFor(null);
            }}>
              סימון כלא התקבל
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>להעביר לסל המחזור?</AlertDialogTitle>
            <AlertDialogDescription>
              הליד יישמר {TRASH_DAYS} ימים ואז יימחק לצמיתות. אפשר לשחזר בכל עת.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async (e) => {
                e.preventDefault();
                if (!confirmDelete) return;
                await softDeleteInterest(confirmDelete.id);
                setConfirmDelete(null);
              }}>
              העבר לסל מחזור
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SupplierPage>
  );
}
