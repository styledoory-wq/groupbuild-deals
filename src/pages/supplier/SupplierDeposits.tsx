import { useEffect, useState, useCallback } from "react";
import { CheckCircle2, Loader2, Smartphone, Building2 } from "lucide-react";
import { ErrorState } from "@/components/ds";
import { SupplierEmpty, SupplierPage, SupplierSection, SupplierSkeleton } from "@/components/supplier/SupplierUI";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DepositRow {
  id: string;
  amount: number;
  status: string;
  declared_paid_at: string | null;
  declared_payment_method: string | null;
  created_at: string;
  deal_id: string;
  user_id: string;
  deal_title?: string | null;
  resident_name?: string | null;
  resident_phone?: string | null;
}

const ils = (v: number) =>
  new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 }).format(v);

export default function SupplierDeposits() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<DepositRow[]>([]);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [review, setReview] = useState<DepositRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const { data: session } = await supabase.auth.getSession();
      const uid = session.session?.user?.id;
      if (!uid) {
        setRows([]);
        return;
      }
      // RLS limits to this supplier's deposits.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.from("deposits") as any)
        .select("id,amount,status,declared_paid_at,declared_payment_method,created_at,deal_id,user_id")
        .eq("is_deleted", false)
        .in("status", ["awaiting_confirmation", "pending"])
        .order("declared_paid_at", { ascending: false, nullsFirst: false });
      if (error) throw error;
      const list = (data ?? []) as DepositRow[];

      // Enrich with deal title + resident profile.
      const dealIds = Array.from(new Set(list.map((r) => r.deal_id)));
      const userIds = Array.from(new Set(list.map((r) => r.user_id)));
      const [{ data: deals }, { data: profs }] = await Promise.all([
        dealIds.length ? supabase.from("deals").select("id,title").in("id", dealIds) : Promise.resolve({ data: [] }),
        userIds.length ? supabase.from("profiles").select("id,full_name,phone").in("id", userIds) : Promise.resolve({ data: [] }),
      ]);
      const dealMap = new Map((deals ?? []).map((d) => [String(d.id), d.title as string]));
      const profMap = new Map((profs ?? []).map((p) => [p.id as string, p as { full_name: string | null; phone: string | null }]));
      setRows(
        list.map((r) => ({
          ...r,
          deal_title: dealMap.get(r.deal_id) ?? null,
          resident_name: profMap.get(r.user_id)?.full_name ?? null,
          resident_phone: profMap.get(r.user_id)?.phone ?? null,
        })),
      );
    } catch (e) {
      console.error("[SupplierDeposits] load", e);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const confirm = async (id: string) => {
    setConfirmingId(id);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.rpc as any)("confirm_deposit_received", { _deposit_id: id });
      if (error) throw error;
      toast.success("דמי ההשתתפות אושרו");
      setRows((rs) => rs.filter((r) => r.id !== id));
    } catch (e) {
      console.error("[confirm_deposit_received]", e);
      toast.error(e instanceof Error ? e.message : "האישור נכשל");
    } finally {
      setConfirmingId(null);
    }
  };

  const awaiting = rows.filter((r) => r.status === "awaiting_confirmation");
  const pending = rows.filter((r) => r.status === "pending");

  return (
    <SupplierPage title="פיקדונות" subtitle="אישור קבלת תשלום ידני" back="/supplier">
      {loading ? (
        <SupplierSkeleton height={140} />
      ) : failed ? (
        <ErrorState title="טעינת הפיקדונות נכשלה" description="בדקו את החיבור ונסו שוב." onRetry={() => void load()} />
      ) : (
        <>
          <SupplierSection title={`ממתינים לאישור (${awaiting.length})`}>
            {awaiting.length === 0 ? (
              <SupplierEmpty icon={<CheckCircle2 />} title="אין פיקדונות שמחכים לאישור."
                description="כשדייר ידווח על תשלום, הוא יופיע כאן לאישור." />
            ) : (
              <div className="sp-grid sp-grid--2">
                {awaiting.map((r) => (
                  <DepositCard key={r.id} row={r} onConfirm={() => setReview(r)} confirming={confirmingId === r.id} />
                ))}
              </div>
            )}
          </SupplierSection>

          {pending.length > 0 && (
            <SupplierSection title={`דיירים שטרם דיווחו על העברה (${pending.length})`}>
              <div className="sp-grid sp-grid--2">
                {pending.map((r) => (
                  <DepositCard key={r.id} row={r} onConfirm={() => setReview(r)} confirming={confirmingId === r.id} />
                ))}
              </div>
            </SupplierSection>
          )}
        </>
      )}

      <AlertDialog open={!!review} onOpenChange={(o) => !o && setReview(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>לאשר שהתשלום התקבל?</AlertDialogTitle>
            <AlertDialogDescription>
              {review ? `${ils(Number(review.amount))} מ${review.resident_name ?? "דייר"} עבור ${review.deal_title ?? "עסקה"}.` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ביטול</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (review) void confirm(review.id); setReview(null); }}>
              כן, התקבל
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SupplierPage>
  );
}

function DepositCard({
  row,
  onConfirm,
  confirming,
}: {
  row: DepositRow;
  onConfirm: () => void;
  confirming: boolean;
}) {
  const isAwaiting = row.status === "awaiting_confirmation";
  return (
    <article className="sp-card sp-card--pad space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 dir="auto" className="text-[15px] font-extrabold break-words">{row.deal_title ?? "עסקה"}</h3>
          <div className="text-[12px] text-muted-foreground mt-0.5">
            {row.resident_name ?? "דייר"} {row.resident_phone && <>· <bdi dir="ltr">{row.resident_phone}</bdi></>}
          </div>
        </div>
        <div className="text-end shrink-0">
          <div className="text-[18px] font-extrabold tabular-nums">{ils(Number(row.amount))}</div>
          <span className={`sp-chip ${isAwaiting ? "sp-chip--green" : "sp-chip--amber"}`}>
            {isAwaiting ? "סומן שולם" : "ממתין"}
          </span>
        </div>
      </div>

      {row.declared_payment_method && (
        <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {row.declared_payment_method === "bit"
            ? <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            : <Building2 className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>אמצעי תשלום: {row.declared_payment_method === "bit" ? "ביט" : "העברה בנקאית"}</span>
        </div>
      )}

      <button type="button" onClick={onConfirm} disabled={confirming} className={`sp-btn sp-btn--block ${isAwaiting ? "sp-btn--primary" : "sp-btn--secondary"}`}>
        {confirming ? <Loader2 className="animate-spin" aria-label="מאשר" /> : "אישור קבלה"}
      </button>
    </article>
  );
}
