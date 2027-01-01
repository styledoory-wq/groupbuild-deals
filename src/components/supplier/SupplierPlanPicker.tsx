import { Check, ShieldCheck } from "lucide-react";
import { useId } from "react";
import { SUPPLIER_PLANS, type SupplierPlanId } from "@/lib/supplierPlans";
import { cn } from "@/lib/utils";

export function SupplierPlanPicker({ value, onChange, disabled = false }: {
  value: SupplierPlanId; onChange: (plan: SupplierPlanId) => void; disabled?: boolean;
}) {
  const name = useId();
  return (
    <fieldset dir="rtl" disabled={disabled} className="min-w-0 space-y-3">
      <legend className="sr-only">בחירת העדפת מסלול</legend>
      <div className="rounded-2xl border border-emerald-900/10 bg-emerald-50/60 p-3 flex items-start gap-2 text-sm text-emerald-950">
        <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
        <p>ההרשמה ללא תשלום וללא כרטיס אשראי. בחירת מסלול היא הבעת עניין בלבד; המחירים וההטבות מתוכננים להפעלה עתידית.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {SUPPLIER_PLANS.map(plan => {
          const selected = value === plan.id;
          const premium = plan.id === "premium";
          return (
            <label key={plan.id} className={cn(
              "relative flex min-w-0 cursor-pointer flex-col gap-3 rounded-2xl border-2 p-4 transition-colors focus-within:ring-2 focus-within:ring-emerald-700 focus-within:ring-offset-2",
              premium ? "bg-[#123F32] text-white" : "bg-white text-[#162822]",
              selected ? "border-[#0E6B5A] ring-1 ring-[#0E6B5A]" : premium ? "border-[#123F32]" : "border-[#E3E8E5]",
              disabled && "opacity-70 cursor-not-allowed"
            )}>
              <input className="sr-only" type="radio" name={name} value={plan.id} checked={selected} onChange={() => onChange(plan.id)} />
              <div className="flex items-start justify-between gap-2">
                <div><p className="text-lg font-extrabold">{plan.name}</p><p className={cn("text-xs mt-1", premium ? "text-white/80" : "text-muted-foreground")}>{plan.description}</p></div>
                <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2", selected ? "border-[#0E6B5A] bg-[#0E6B5A] text-white" : premium ? "border-white/60" : "border-[#CDD7D1]")}>{selected && <Check size={15}/>}</span>
              </div>
              <div>
                <p className="flex items-baseline gap-1"><b className="text-3xl tabular-nums" dir="ltr">₪{plan.monthly}</b><span className="text-xs">/ חודש</span></p>
                <p className="mt-1 text-sm font-semibold">{plan.commission}% עמלת הצלחה</p>
              </div>
              <ul className={cn("space-y-2 border-t pt-3 text-sm", premium ? "border-white/20 text-white/90" : "border-[#E3E8E5]")}>
                {plan.benefits.map(benefit => <li key={benefit} className="flex items-start gap-2"><Check size={16} className={cn("mt-0.5 shrink-0", premium ? "text-emerald-200" : "text-[#0E6B5A]")} aria-hidden="true"/><span>{benefit}</span></li>)}
              </ul>
              <span className={cn("mt-auto rounded-xl py-2 text-center text-sm font-bold", selected ? "bg-[#0E6B5A] text-white" : premium ? "bg-white/10 text-white" : "bg-[#F2F5F3] text-[#123F32]")}>{selected ? "נבחר" : "בחירת מסלול"}</span>
            </label>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">המחירים לפני מע״מ. עמלת ההצלחה המוצעת תחושב על עסקאות שנסגרו דרך GroupBuild בלבד. אין שינוי בחיובים או בתנאי החשבון הקיימים בשלב זה.</p>
    </fieldset>
  );
}
