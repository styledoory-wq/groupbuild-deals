import { useId, useState } from "react";
import { Calculator, ChevronDown } from "lucide-react";
import type { OfferType } from "@/lib/offerPricing";
import { SUPPLIER_PLANS, type SupplierPlanId } from "@/lib/supplierPlans";
import { estimateOfferRevenue, findForecastTier, getTierSavings } from "@/lib/offerForecast";
import { Input } from "@/components/ui/input";

type Tier = Parameters<typeof findForecastTier>[0][number];
const currency = (value: number) => new Intl.NumberFormat("he-IL", {
  style: "currency", currency: "ILS", maximumFractionDigits: 2,
}).format(value);

export function OfferRevenueForecast({ listingType, offerType, basePrice, tiers, planPreference }: {
  listingType: "group_buy" | "regular"; offerType: OfferType; basePrice: string; tiers: Tier[];
  planPreference: SupplierPlanId | null;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [override, setOverride] = useState<SupplierPlanId | null>(null);
  const [count, setCount] = useState("");
  const group = listingType === "group_buy";
  const planId = override ?? planPreference ?? "free";
  const plan = SUPPLIER_PLANS.find(p => p.id === planId)!;
  const smallestTier = Math.min(...tiers.map(t => Number(t.minParticipants)).filter(n => Number.isSafeInteger(n) && n > 0));
  const initialCount = group && Number.isFinite(smallestTier) ? smallestTier : 1;
  const quantity = count === "" ? initialCount : Number(count);
  const matchedTier = group ? findForecastTier(tiers, quantity) : null;
  const unit = group ? (matchedTier ? getTierSavings(offerType, basePrice, matchedTier)?.price : null)
    : basePrice.trim() !== "" && Number(basePrice) > 0 ? Number(basePrice) : null;
  const forecast = unit != null ? estimateOfferRevenue(unit, quantity, planId) : null;

  return (
    <section className="rounded-2xl border border-[#DCE7E0] bg-white min-w-0 overflow-hidden" dir="rtl">
      <button type="button" onClick={() => setExpanded(v => !v)} aria-expanded={expanded} aria-controls={id}
        className="flex w-full items-center gap-3 p-3.5 text-right">
        <Calculator className="h-5 w-5 shrink-0 text-[#0E6B5A]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] font-bold text-foreground">תחזית הכנסה לספק</h3>
          <p className="text-[12px] text-muted-foreground mt-0.5">מסלול {plan.name} · עמלה מוצעת {plan.commission}%</p>
          {!expanded && forecast && <p className="text-[12px] tracking-tight font-semibold text-[#0E6B5A] mt-1">יתרה משוערת ל-{quantity} עסקאות: <bdi dir="ltr">{currency(forecast.remaining)}</bdi></p>}
        </div>
        <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && <div id={id} className="space-y-3 border-t border-[#DCE7E0] p-3.5">
        <p className="text-[12px] text-muted-foreground leading-relaxed">{planPreference && !override ? "לפי העדפת המסלול השמורה שלכם. " : ""}הערכה בלבד, לא מנוי או חיוב פעיל.</p>
        <fieldset className="min-w-0">
          <legend className="mb-2 text-[12px] font-semibold">השוואת מסלולים</legend>
          <div className="grid grid-cols-3 gap-1.5">
            {SUPPLIER_PLANS.map(p => <button type="button" key={p.id} aria-pressed={p.id === planId}
              onClick={() => setOverride(p.id)}
              className={`rounded-xl border px-1 py-2 min-w-0 text-center text-[12px] font-semibold ${p.id === planId ? "bg-[#0E6B5A] border-[#0E6B5A] text-white" : "bg-white border-[#DCE7E0] text-foreground"}`}>
                {p.name}<span className="block text-[11px]" dir="ltr">{p.commission}%</span>
              </button>)}
          </div>
        </fieldset>
        <label className="block text-[12px] font-semibold" htmlFor={`${id}-count`}>מספר עסקאות שייסגרו בתרחיש</label>
        <Input id={`${id}-count`} type="number" inputMode="numeric" min={1} step={1} dir="ltr"
          value={count} placeholder={String(initialCount)} onChange={e => setCount(e.target.value)}
          className="min-w-0 h-11 text-right" />
        {forecast ? <div aria-live="polite" className="space-y-2">
          <div className="flex justify-between gap-2 text-[12px]"><span>מחיר ללקוח במדרגה</span><b dir="ltr">{currency(unit!)}</b></div>
          <div className="flex justify-between gap-2 text-[12px]"><span>הכנסה מהעסקאות</span><b dir="ltr">{currency(forecast.gross)}</b></div>
          <div className="flex justify-between gap-2 text-[12px]"><span>עמלה משוערת ({forecast.rate}%)</span><b dir="ltr">{currency(forecast.commission)}</b></div>
          <div className="flex flex-wrap justify-between items-center gap-2 rounded-xl bg-[#E8F2ED] p-3 text-[#123F32]">
            <span className="text-[12px] font-semibold">יתרה לאחר העמלה</span><b className="text-[18px] tabular-nums" dir="ltr">{currency(forecast.remaining)}</b>
          </div>
        </div> : <p role="status" className="text-[12px] text-muted-foreground">הזינו מחיר תקין ומספר עסקאות שתואם למדרגת מחיר אחת בלבד כדי לקבל תחזית.</p>}
        <p className="text-[11px] text-muted-foreground leading-relaxed">דמי המנוי המתוכננים ({currency(plan.monthly)} לחודש) אינם מנוכים מהעסקה. החישוב לפי המחיר שהוזן, ללא התאמת מע״מ, דמי השתתפות או הוצאות העסק. היתרה אינה רווח נקי.</p>
      </div>}
    </section>
  );
}
