import { useEffect, useState } from "react";
import { Calculator, Loader2, TrendingDown } from "lucide-react";
import { SupplierPage } from "@/components/supplier/SupplierUI";
import { SupplierPlanPicker } from "@/components/supplier/SupplierPlanPicker";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useApp } from "@/store/AppStore";
import { supabase } from "@/integrations/supabase/client";
import { withTimeout } from "@/lib/safeAsync";
import { estimateSupplierPlans, normalizeSupplierPlan, PLAN_PREFERENCE_KEY, type SupplierPlanId } from "@/lib/supplierPlans";
import { saveSupplierPlanPreference } from "@/lib/supplierPlanPreference";
import { toast } from "sonner";

const money = (n: number) => new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 2 }).format(n);

export default function SupplierPlans() {
  const { user } = useApp();
  const userId = user?.id;
  const [saved, setSaved] = useState<SupplierPlanId>("free");
  const [selected, setSelected] = useState<SupplierPlanId>("free");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [volume, setVolume] = useState("");
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    (async () => {
      try {
        const result = await withTimeout(supabase.auth.getUser(), "טעינת העדפת מסלול");
        if (result.error || !userId || result.data.user?.id !== userId) throw new Error("session");
        if (!cancelled) {
          const plan = normalizeSupplierPlan(result.data.user.user_metadata?.[PLAN_PREFERENCE_KEY]);
          setSaved(plan); setSelected(plan);
        }
      } catch { if (!cancelled) setError(true); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [userId, retry]);

  const save = async () => {
    if (!userId || saving || loading || error || selected === saved) return;
    setSaving(true);
    try {
      await saveSupplierPlanPreference(userId, selected);
      setSaved(selected);
      toast.success("העדפת המסלול נשמרה — ללא חיוב");
    } catch { toast.error("שמירת ההעדפה נכשלה. אפשר לנסות שוב."); }
    finally { setSaving(false); }
  };
  const numericVolume = Number(volume);
  const valid = volume.trim() !== "" && Number.isFinite(numericVolume) && numericVolume >= 0 && numericVolume <= 1_000_000_000;
  const estimates = estimateSupplierPlans(valid ? numericVolume : 50_000);
  const best = estimates.reduce((a,b) => b.cost < a.cost ? b : a);
  const savings = estimates[0].cost - best.cost;

  return (
    <SupplierPage title="מסלולים ותמחור" back="/supplier/account">
      <div dir="rtl" className="space-y-4">
        <section className="sp-card sp-card--pad space-y-3">
          <h2 className="text-xl font-extrabold">המסלול שמתאים לעסק שלך</h2>
          <p className="text-sm text-muted-foreground">שלושה מסלולים מתוכננים, עם עמלה נמוכה יותר ככל שהפעילות גדלה.</p>
          {loading ? <div className="py-8 flex justify-center"><Loader2 className="animate-spin" aria-label="טוען"/></div> :
           error ? <div role="alert" className="space-y-2"><p className="text-sm">לא ניתן לטעון העדפת מסלול.</p><Button onClick={() => setRetry(n => n+1)} variant="outline">ניסיון נוסף</Button></div> :
            <>
              <SupplierPlanPicker value={selected} onChange={setSelected} disabled={saving}/>
              <p className="text-sm font-medium">העדפה שמורה: {saved === "free" ? "חינם" : saved === "business" ? "עסקי" : "פרימיום"} · אין מנוי בתשלום פעיל</p>
              <Button type="button" onClick={save} disabled={saving || saved === selected} className="w-full rounded-xl min-h-12 bg-[#0E6B5A] text-white hover:bg-[#0A5446]">{saving ? <Loader2 size={18} className="animate-spin"/> : saved === selected ? "ההעדפה שמורה" : "שמירת העדפה ללא חיוב"}</Button>
            </>}
        </section>
        <section className="sp-card sp-card--pad space-y-4">
          <div className="flex gap-2 items-center"><Calculator size={21} className="text-[#0E6B5A]" aria-hidden="true"/><h2 className="text-lg font-extrabold">כמה אפשר לחסוך בעמלות?</h2></div>
          <label htmlFor="plan-volume" className="block text-sm font-medium">מחזור עסקאות חודשי שנסגרו דרך GroupBuild (₪)</label>
          <Input id="plan-volume" type="number" dir="ltr" inputMode="decimal" min={0} max={1000000000} step="any" placeholder="50,000" value={volume} onChange={e => setVolume(e.target.value)} aria-invalid={volume !== "" && !valid}/>
          {volume !== "" && !valid ? <p role="alert" className="text-sm text-destructive">יש להזין סכום בין 0 למיליארד ₪.</p> : <>
            <p className="text-xs text-muted-foreground">{valid ? "הערכה לפי הסכום שהזנתם" : "דוגמה בלבד: מחזור חודשי של 50,000 ₪"} · לפני מע״מ</p>
            <div className="space-y-2">{estimates.map(plan => <div key={plan.id} className="rounded-xl border border-[#E3E8E5] bg-[#F5F7F5] p-3 space-y-2 min-w-0">
              <div className="flex justify-between items-center gap-2"><span className="font-bold">{plan.name}</span><bdi dir="ltr" className="font-extrabold tabular-nums text-[#123F32]">{money(plan.cost)}</bdi></div>
              <div className="flex justify-between gap-2 text-xs text-muted-foreground"><span>עמלת הצלחה ({plan.commission}%)</span><bdi dir="ltr">{money(plan.successFee)}</bdi></div>
              <div className="flex justify-between gap-2 text-xs text-muted-foreground"><span>מנוי חודשי</span><bdi dir="ltr">{money(plan.monthly)}</bdi></div>
              <div className="flex justify-between gap-2 pt-2 border-t border-[#E3E8E5] text-xs font-semibold"><span>יתרה לאחר עלות הפלטפורמה</span><bdi dir="ltr">{money(plan.remaining)}</bdi></div>
            </div>)}</div>
            <div className="rounded-2xl bg-[#E8F2ED] p-4 flex items-start gap-3 text-[#123F32]" aria-live="polite"><TrendingDown size={24} className="shrink-0" aria-hidden="true"/><div><p className="font-bold">לפי החישוב: מסלול {best.name} משתלם ביותר</p>{savings > 0 && <p className="text-sm mt-1">חיסכון משוער של {money(savings)} בחודש ביחס למסלול חינם.</p>}</div></div>
          </>}
          <p className="text-xs text-muted-foreground">העלויות והיתרה הן הערכה לפני מע״מ והוצאות העסק, לא רווח נקי. החישוב אינו משתמש בפיקדונות או ביתרת החשבון ואינו יוצר חיוב.</p>
        </section>
      </div>
    </SupplierPage>
  );
}
