import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

import { SupplierPage, SupplierSkeleton } from "@/components/supplier/SupplierUI";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

import { toast } from "sonner";

type Result =
  | { kind: "idle" }
  | { kind: "looking-up"; code: string }
  | { kind: "eligible"; voucher: VoucherInfo }
  | { kind: "error"; message: string };

type VoucherInfo = {
  id: string; code: string; reference_number: string; status: string;
  deal_id: string;
  deals?: { title: string | null; discounted_price: number | null; original_price: number | null } | null;
  profiles?: { full_name: string | null; project_id: string | null } | null;
};

export default function SupplierScan() {
  const [manualCode, setManualCode] = useState("");
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [submitting, setSubmitting] = useState(false);

  async function lookup(code: string) {
    const normalized = code.trim().toUpperCase();
    setResult({ kind: "looking-up", code: normalized });
    const { data, error } = await supabase.rpc("lookup_voucher_for_supplier", { _code: normalized });
    if (error) { setResult({ kind: "error", message: "שגיאה בבדיקת השובר" }); return; }
    const res = data as { ok: boolean; error?: string; voucher?: {
      id: string; code: string; reference_number: string; status: string; deal_id: string;
      deal_title: string | null; discounted_price: number | null; original_price: number | null;
      full_name: string | null; project_id: string | null;
    } };
    if (!res?.ok) {
      const map: Record<string, string> = {
        auth_required: "יש להתחבר כספק",
        not_supplier: "לא נמצא פרופיל ספק מחובר",
        not_found: "שובר לא נמצא במערכת",
        wrong_supplier: "השובר שייך לעסק אחר",
        already_redeemed: "השובר כבר מומש בעבר",
        cancelled: "השובר בוטל",
        expired: "פג תוקף השובר",
      };
      setResult({ kind: "error", message: map[res?.error ?? ""] ?? "שובר לא תקין" });
      return;
    }
    const v = res.voucher!;
    setResult({
      kind: "eligible",
      voucher: {
        id: v.id, code: v.code, reference_number: v.reference_number, status: v.status,
        deal_id: v.deal_id,
        deals: { title: v.deal_title, discounted_price: v.discounted_price, original_price: v.original_price },
        profiles: { full_name: v.full_name, project_id: v.project_id },
      },
    });
  }

  async function confirmRedeem() {
    if (result.kind !== "eligible") return;
    const { guardPreview } = await import("@/lib/previewMode");
    if (guardPreview(toast)) return;
    setSubmitting(true);
    const { error } = await supabase.rpc("redeem_voucher", { _code: result.voucher.code });
    setSubmitting(false);
    if (error) {
      toast.error("אישור נכשל: " + (error.message || ""));
      setResult({ kind: "error", message: error.message || "מימוש נכשל" });
      return;
    }
    toast.success("השובר אושר ומומש");
    setResult({ kind: "idle" });
    setManualCode("");
  }

  return (
    <SupplierPage title="מימוש שובר" subtitle="הזן את קוד השובר של הדייר" back="/supplier" narrow>
      {result.kind === "idle" && (
        <form className="sp-card sp-card--pad space-y-3" onSubmit={(e) => { e.preventDefault(); if (manualCode.trim().length >= 4) void lookup(manualCode); }}>
          <label htmlFor="voucher-code" className="text-[14px] font-bold block">קוד שובר</label>
          <Input
            id="voucher-code"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value.toUpperCase())}
            placeholder="לדוגמה: A1B2C3D4"
            className="font-mono tracking-widest text-center text-lg h-14 rounded-xl"
            maxLength={20}
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            dir="ltr"
          />
          <button type="submit" className="sp-btn sp-btn--primary sp-btn--block" disabled={manualCode.trim().length < 4}>
            בדוק זכאות
          </button>
        </form>
      )}

      {result.kind === "looking-up" && <SupplierSkeleton rows={1} height={180} label="בודק..." />}

      {result.kind === "eligible" && (
        <section className="sp-card sp-card--pad sp-card--highlight space-y-4">
          <div className="flex items-center gap-2 text-[var(--sp-green)]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            <h2 className="font-extrabold text-[17px]">הדייר זכאי להטבה</h2>
          </div>
          <dl className="sp-divided text-[14px]">
            <Row label="שם דייר" value={result.voucher.profiles?.full_name ?? "—"} />
            <Row label="פרויקט" value={result.voucher.profiles?.project_id ?? "—"} />
            <Row label="הצעה" value={result.voucher.deals?.title ?? "—"} />
            <Row label="מחיר" value={
              (result.voucher.deals?.discounted_price ?? result.voucher.deals?.original_price)
                ? `₪${(result.voucher.deals?.discounted_price ?? result.voucher.deals?.original_price)!.toLocaleString("he-IL")}`
                : "—"
            } />
            <Row label="אסמכתא" value={result.voucher.reference_number} mono />
          </dl>
          <button type="button" className="sp-btn sp-btn--primary sp-btn--block" disabled={submitting} onClick={confirmRedeem}>
            {submitting ? "מאשר..." : "אשר מימוש"}
          </button>
          <button type="button" className="sp-btn sp-btn--ghost sp-btn--block" onClick={() => setResult({ kind: "idle" })}>
            ביטול
          </button>
        </section>
      )}

      {result.kind === "error" && (
        <div className="sp-card sp-empty" role="alert">
          <XCircle className="h-9 w-9 text-destructive" aria-hidden="true" />
          <p className="!text-destructive font-bold">{result.message}</p>
          <div className="sp-empty__action">
            <button type="button" className="sp-btn sp-btn--secondary" onClick={() => setResult({ kind: "idle" })}>נסה שוב</button>
          </div>
        </div>
      )}
    </SupplierPage>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-3 py-2">
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className={`font-semibold text-end min-w-0 break-words ${mono ? "font-mono text-xs" : ""}`}>{value}</dd>
    </div>
  );
}
