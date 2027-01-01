import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Inbox, MapPin, Users, Calendar, Clock, ThumbsUp, X, Send } from "lucide-react";
import { toast } from "sonner";
import { ErrorState } from "@/components/ds";
import { SupplierEmpty, SupplierPage, SupplierSkeleton } from "@/components/supplier/SupplierUI";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { resolveSupplierForUser } from "@/lib/supplierAuth";
import { useApp } from "@/store/AppStore";

type InviteStatus = "pending" | "viewed" | "interested" | "declined" | "submitted_offer";

type Row = {
  invitation_id: string;
  status: InviteStatus;
  invited_at: string;
  demand_id: string;
  category_id: string | null;
  city_id: string | null;
  region_id: string | null;
  description: string;
  target_qty: number | null;
  deadline: string | null;
  created_at: string;
};

function timeAgo(iso: string): string {
  const m = Math.floor((Date.now() - +new Date(iso)) / 60000);
  if (m < 1) return "עכשיו";
  if (m < 60) return `לפני ${m} ד׳`;
  const h = Math.floor(m / 60);
  if (h < 24) return `לפני ${h} שע׳`;
  const d = Math.floor(h / 24);
  return `לפני ${d} ימים`;
}

function StatusBadge({ s }: { s: InviteStatus }) {
  const map: Record<InviteStatus, [string, string]> = {
    pending: ["חדש", "sp-chip--amber"],
    viewed: ["נצפה", ""],
    interested: ["מעוניין", "sp-chip--green"],
    declined: ["לא רלוונטי", "sp-chip--red"],
    submitted_offer: ["הוגשה הצעה", "sp-chip--green"],
  };
  const [label, tone] = map[s];
  return <span className={`sp-chip ${tone}`}>{label}</span>;
}

export default function SupplierDemandInbox() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const focusDemandId = searchParams.get("demand_id");
  const { categories } = useApp();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [regions, setRegions] = useState<Record<string, string>>({});
  const [cities, setCities] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [declining, setDeclining] = useState<Row | null>(null);

  const load = async () => {
    setError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const session = sessionData.session;
      if (!session) {
        setError("יש להתחבר כספק כדי לצפות בביקושים.");
        setLoading(false);
        return;
      }
      const supplier = await resolveSupplierForUser<{ id: string }>(session.user.id, session.user.email, "id");
      if (!supplier) {
        setError("לא נמצא פרופיל ספק.");
        setLoading(false);
        return;
      }
      setSupplierId(supplier.id);

      const { data, error: qErr } = await supabase
        .from("demand_invitations")
        .select("id,status,invited_at,demand_id,demand_requests(id,category_id,city_id,region_id,description,target_qty,deadline,created_at)")
        .eq("supplier_id", supplier.id)
        .in("status", ["pending", "viewed", "interested"])
        .order("invited_at", { ascending: false });
      if (qErr) throw qErr;

      const list: Row[] = ((data ?? []) as unknown as Array<{
        id: string; status: InviteStatus; invited_at: string; demand_id: string;
        demand_requests: {
          id: string; category_id: string | null; city_id: string | null; region_id: string | null;
          description: string; target_qty: number | null; deadline: string | null; created_at: string;
        } | null;
      }>).map((r) => ({
        invitation_id: r.id,
        status: r.status,
        invited_at: r.invited_at,
        demand_id: r.demand_id,
        category_id: r.demand_requests?.category_id ?? null,
        city_id: r.demand_requests?.city_id ?? null,
        region_id: r.demand_requests?.region_id ?? null,
        description: r.demand_requests?.description ?? "",
        target_qty: r.demand_requests?.target_qty ?? null,
        deadline: r.demand_requests?.deadline ?? null,
        created_at: r.demand_requests?.created_at ?? r.invited_at,
      }));
      setRows(list);

      // Lookup city/region names
      const cityIds = Array.from(new Set(list.map((r) => r.city_id).filter(Boolean))) as string[];
      const regionIds = Array.from(new Set(list.map((r) => r.region_id).filter(Boolean))) as string[];
      if (cityIds.length) {
        const { data: cs } = await supabase.from("cities").select("id,name_he").in("id", cityIds);
        const map: Record<string, string> = {};
        (cs ?? []).forEach((c: { id: string; name_he: string }) => { map[c.id] = c.name_he; });
        setCities(map);
      }
      if (regionIds.length) {
        const { data: rs } = await supabase.from("regions").select("id,name_he").in("id", regionIds);
        const map: Record<string, string> = {};
        (rs ?? []).forEach((r: { id: string; name_he: string }) => { map[r.id] = r.name_he; });
        setRegions(map);
      }
    } catch (e) {
      console.error("[SupplierDemandInbox]", e);
      setError(e instanceof Error ? e.message : "שגיאה בטעינה");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const categoryName = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => { map[c.id] = c.name; });
    return map;
  }, [categories]);

  // Auto-mark pending → viewed when opened, especially the focused one from notification
  useEffect(() => {
    if (!rows.length) return;
    const targets = rows.filter((r) => r.status === "pending" && (!focusDemandId || r.demand_id === focusDemandId));
    if (!targets.length) return;
    void (async () => {
      const ids = targets.map((t) => t.invitation_id);
      await supabase
        .from("demand_invitations")
        .update({ status: "viewed", viewed_at: new Date().toISOString() })
        .in("id", ids);
      setRows((prev) => prev.map((r) => (ids.includes(r.invitation_id) ? { ...r, status: "viewed" } : r)));
    })();
  }, [rows.length, focusDemandId]);

  const updateStatus = async (row: Row, next: InviteStatus) => {
    setBusy(row.invitation_id);
    const patch = {
      status: next,
      responded_at:
        next === "declined" || next === "interested" || next === "submitted_offer"
          ? new Date().toISOString()
          : null,
    };
    const { error: uErr } = await supabase
      .from("demand_invitations")
      .update(patch)
      .eq("id", row.invitation_id);
    setBusy(null);
    if (uErr) { toast.error(uErr.message); return; }
    if (next === "interested") {
      setRows((prev) => prev.map((r) => (r.invitation_id === row.invitation_id ? { ...r, status: next } : r)));
      toast.success("סימנת עניין בביקוש");
    } else {
      setRows((prev) => prev.filter((r) => r.invitation_id !== row.invitation_id));
      toast.success(next === "declined" ? "הביקוש הוסר מהתיבה" : "עברת ליצירת הצעה");
    }
  };

  const submitOffer = async (row: Row) => {
    await updateStatus(row, "submitted_offer");
    const q = new URLSearchParams();
    q.set("demand_id", row.demand_id);
    if (row.category_id) q.set("category_id", row.category_id);
    if (row.description) q.set("description", row.description.slice(0, 500));
    navigate(`/supplier/offers/new?${q.toString()}`);
  };

  return (
    <SupplierPage title="ביקושים באזור שלך" subtitle="בקשות פתוחות מדיירים" back="/supplier">
      {loading ? (
        <SupplierSkeleton height={170} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => { setLoading(true); void load(); }} />
      ) : rows.length === 0 ? (
        <SupplierEmpty
          icon={<Inbox />}
          title="אין ביקושים פתוחים כרגע"
          description="ברגע שיפורסם ביקוש בקטגוריה או באזור השירות שלך — הוא יופיע כאן."
          action={<button type="button" className="sp-btn sp-btn--secondary" onClick={() => navigate("/supplier/profile/edit")}>עדכון תחומים ואזורים</button>}
        />
      ) : (
        <div className="sp-grid sp-grid--2">
          {rows.map((r) => {
            const highlight = focusDemandId && r.demand_id === focusDemandId;
            const location = [regions[r.region_id ?? ""], cities[r.city_id ?? ""]].filter(Boolean).join(" · ");
            const title = r.category_id ? categoryName[r.category_id] ?? "בקשה" : "בקשה";
            const working = busy === r.invitation_id;
            return (
              <article key={r.invitation_id} className={`sp-card sp-card--pad ${highlight ? "sp-card--highlight" : ""}`}>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h2 className="font-extrabold text-[15px] leading-snug min-w-0">{title}</h2>
                  <StatusBadge s={r.status} />
                </div>

                <p dir="auto" className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">{r.description}</p>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-muted-foreground">
                  {location && (
                    <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {location}</span>
                  )}
                  {r.target_qty != null && (
                    <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" aria-hidden="true" /> {r.target_qty} מתעניינים</span>
                  )}
                  <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" aria-hidden="true" /> {timeAgo(r.created_at)}</span>
                  {r.deadline && (
                    <span className="flex items-center gap-1 text-[#7a4d0b] font-semibold">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" /> עד {new Date(r.deadline).toLocaleDateString("he-IL")}
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-2">
                  <button type="button" disabled={working} onClick={() => submitOffer(r)} className="sp-btn sp-btn--primary sp-btn--block">
                    <Send aria-hidden="true" /> הגש הצעה
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" disabled={working || r.status === "interested"} onClick={() => updateStatus(r, "interested")} className="sp-btn sp-btn--secondary sp-btn--sm">
                      <ThumbsUp aria-hidden="true" /> מעוניין
                    </button>
                    <button type="button" disabled={working} onClick={() => setDeclining(r)} className="sp-btn sp-btn--ghost sp-btn--sm">
                      <X aria-hidden="true" /> לא רלוונטי
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AlertDialog open={!!declining} onOpenChange={(o) => !o && setDeclining(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>להסיר את הביקוש?</AlertDialogTitle>
            <AlertDialogDescription>הביקוש יסומן כלא רלוונטי ויוסר מהתיבה שלך.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (declining) void updateStatus(declining, "declined"); setDeclining(null); }}>
              הסרה
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SupplierPage>
  );
}
