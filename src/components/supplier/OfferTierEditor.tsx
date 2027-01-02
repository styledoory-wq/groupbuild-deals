import { Plus, Trash2, CheckCircle2 } from "lucide-react";
import type { OfferType } from "@/lib/offerPricing";
import { getTierSavings, tierParticipantLabel } from "@/lib/offerForecast";
import { tierIssueKey, type TierIssue, type TierRow } from "@/lib/offerTierDrafts";
import { Input } from "@/components/ui/input";

const money = (n: number) => new Intl.NumberFormat("he-IL", {style:"currency",currency:"ILS",maximumFractionDigits:2}).format(n);
const percent = (n: number) => new Intl.NumberFormat("he-IL",{maximumFractionDigits:2}).format(n);
type Props = {
  rows: TierRow[]; mode: OfferType; basePrice: string; issues: TierIssue[];
  showError: (key: string) => boolean; onBlur: (key: string) => void;
  onChange: (id: string, patch: Partial<Omit<TierRow,"id">>) => void;
  onAdd: () => void; onRemove: (id:string) => void; onNormalize: () => void;
  onTemplate: () => void;
};

export function OfferTierEditor({rows,mode,basePrice,issues,showError,onBlur,onChange,onAdd,onRemove,onNormalize,onTemplate}:Props) {
  const isPercent = mode === "percentage";
  const rangeIssue = issues.some(e => e.field === "range");
  const pristine = rows.length === 1 && !rows[0].discount_percentage && !rows[0].discounted_price && !rows[0].label;
  return <section dir="rtl" className="min-w-0 space-y-3" aria-label="מדרגות מחיר">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 className="sp-offer-editor-section-title text-[14px] font-bold text-foreground">מדרגות מחיר</h3>
        <p className="text-[12px] text-muted-foreground mt-1">בחרו מאיזה מספר משתתפים המחיר משתנה. סוף כל טווח מתעדכן אוטומטית.</p>
      </div>
      {pristine && <button type="button" onClick={onTemplate} className="shrink-0 text-[12px] min-h-9 text-[#0E6B5A] font-semibold">תבנית מומלצת</button>}
    </div>
    {rangeIssue && <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-950">
      <p>יש טווחים לא רציפים בהצעה. ניתן לסדר אותם לפי מספרי ההתחלה בלי לשנות את המחירים.</p>
      <button type="button" onClick={onNormalize} className="mt-2 min-h-9 font-bold text-[#0E6B5A] underline underline-offset-2">סדר טווחים אוטומטית</button>
    </div>}
    {Number(rows[0]?.minParticipants)>1 && Number(basePrice)>0 && <p className="rounded-xl bg-muted px-3 py-2 text-[12px] text-muted-foreground flex flex-wrap justify-between gap-1">
      <span>לפני סף ההנחה הראשון: מחיר מקורי</span><bdi dir="ltr" className="font-bold">{money(Number(basePrice))}</bdi>
    </p>}
    <div className="space-y-2.5">
      {rows.map((row,i) => {
        const minId = tierIssueKey(row,"minimum"), valueId = tierIssueKey(row,"value"), rangeId = tierIssueKey(row,"range");
        const errors = issues.filter(e=>e.index===i);
        const minError = errors.find(e=>e.field==="minimum");
        const valueError = errors.find(e=>e.field==="value");
        const rangeError = errors.find(e=>e.field==="range");
        const nextInvalid = i < rows.length-1 && (!rows[i+1].minParticipants || Number(rows[i+1].minParticipants) <= Number(row.minParticipants));
        const label = minError || rangeError || nextInvalid ? "הגדירו טווח תקין" : tierParticipantLabel(row);
        const savings = !valueError ? getTierSavings(mode,basePrice,row) : null;
        const value = isPercent ? row.discount_percentage : row.discounted_price;
        const minVisible = !!minError && showError(minId);
        const valueVisible = !!valueError && showError(valueId);
        return <div key={row.id} id={rangeId} className="scroll-mt-28 rounded-2xl bg-white border border-[#DCE5DE] p-3 space-y-2 min-w-0">
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-6 h-6 rounded-full bg-[#E9F2ED] text-[#0E6B5A] text-xs font-bold inline-flex items-center justify-center shrink-0">{i+1}</span>
              <span className="text-[13px] font-bold">מדרגה {i+1}</span>
              <span className="text-[11px] text-muted-foreground"><bdi dir="ltr">{label}</bdi>{/^\d/.test(label) && (label==="1" ? " משתתף" : " משתתפים")}</span>
            </div>
            {rows.length>1 && <button type="button" aria-label={`מחק מדרגה ${i+1}`} onClick={()=>onRemove(row.id)} className="w-10 h-10 -my-1 grid place-items-center text-[#8C514A] hover:bg-red-50 rounded-lg shrink-0"><Trash2 className="h-4 w-4" /></button>}
          </div>
          <div className="grid grid-cols-2 gap-2 min-w-0">
            <label className="min-w-0 block">
              <span className="block text-[11.5px] font-semibold text-[#374151] mb-1">החל מ- משתתפים</span>
              <Input id={minId} aria-label={`מדרגה ${i+1}: החל מ- משתתפים`} type="number" dir="ltr" inputMode="numeric" min={1} step={1}
                value={row.minParticipants} onChange={e=>onChange(row.id,{minParticipants:e.target.value})} onBlur={()=>onBlur(minId)}
                aria-invalid={minVisible || undefined} aria-describedby={minVisible ? minId+"-message" : undefined}
                className={`min-w-0 h-11 !px-2 rounded-xl text-right scroll-mt-28 ${minVisible?"border !border-destructive":""}`} placeholder="הזינו" />
              {minVisible && <span id={minId+"-message"} className="text-[11px] text-destructive leading-snug block mt-1">{minError.message}</span>}
            </label>
            <label className="min-w-0 block">
              <span className="block text-[11.5px] font-semibold text-[#374151] mb-1">{isPercent?"אחוז הנחה (%)":"מחיר ללקוח (₪)"}</span>
              <Input id={valueId} aria-label={`מדרגה ${i+1}: ${isPercent?"אחוז הנחה":"מחיר ללקוח"}`} type="number" dir="ltr" inputMode="decimal" min={isPercent?1:0.01} max={isPercent?100:undefined} step="any"
                value={value} onChange={e=>onChange(row.id,isPercent?{discount_percentage:e.target.value}:{discounted_price:e.target.value})} onBlur={()=>onBlur(valueId)}
                aria-invalid={valueVisible || undefined} aria-describedby={valueVisible ? valueId+"-message" : undefined}
                className={`min-w-0 h-11 !px-2 rounded-xl text-right scroll-mt-28 ${valueVisible?"border !border-destructive":""}`} placeholder="הזינו" />
              {valueVisible && <span id={valueId+"-message"} className="text-[11px] text-destructive leading-snug block mt-1">{valueError.message}</span>}
            </label>
          </div>
          {i===rows.length-1 && row.maxParticipants!=="" && <div className="flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
            <span>תקרה קיימת: {row.maxParticipants} משתתפים</span><button className="text-[#0E6B5A] font-semibold py-2" type="button" onClick={()=>onChange(row.id,{maxParticipants:""})}>הסר הגבלה</button>
          </div>}
          {savings ? <div className="rounded-xl bg-[#E8F2ED] px-2.5 py-2 flex flex-wrap items-center justify-between gap-1 text-[#123F32]">
            <span className="text-[12px] font-medium">{isPercent?"מחיר ללקוח":"אחוז הנחה"} <bdi dir="ltr" className="font-extrabold">{isPercent?money(savings.price):percent(savings.discountPercent)+"%"}</bdi></span>
            <span className="text-[11px] font-semibold">חיסכון <bdi dir="ltr">{money(savings.savings)}</bdi> ללקוח</span>
          </div> : value && !valueError && <p className="text-[11px] text-muted-foreground">הזינו מחיר מקורי לחישוב החיסכון.</p>}
          {rangeError && showError(rangeId) && <p className="text-[11px] text-destructive">{rangeError.message}</p>}
        </div>;
      })}
    </div>
    <button type="button" onClick={onAdd} className="w-full min-h-11 rounded-xl border border-dashed border-[#82B2A3] text-[13px] font-bold text-[#0E6B5A] inline-flex items-center justify-center gap-1.5 bg-[#F4F9F6]"><Plus className="h-4 w-4"/> הוסף מדרגת מחיר</button>
    {issues.length===0 && <p className="flex gap-1.5 items-center text-[11px] font-medium text-[#0E6B5A]"><CheckCircle2 className="h-3.5 w-3.5"/> כל המדרגות תקינות</p>}
  </section>;
}
