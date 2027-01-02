import { useId, useLayoutEffect, useRef } from "react";
import { CalendarDays, X } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

export function GrowingOfferTextarea({ value, onChange, placeholder, label }: {
  value: string; onChange: (value: string) => void; placeholder: string; label: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      // scrollHeight includes padding, but not borders.
      el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    };
    fit();
    let width = el.clientWidth;
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => {
      if (width !== el.clientWidth) { width = el.clientWidth; fit(); }
    }) : null;
    observer?.observe(el);
    document.fonts?.ready.then(() => { if (el.isConnected) fit(); });
    return () => observer?.disconnect();
  }, [value]);
  return <Textarea ref={ref} aria-label={label} dir="rtl" value={value} onChange={e => onChange(e.target.value)}
    placeholder={placeholder} rows={3}
    className="min-h-[96px] w-full min-w-0 max-w-full resize-none overflow-hidden rounded-xl leading-relaxed shadow-none ring-1 ring-black/[0.06] bg-white" />;
}

/** Keep the OS date picker while formatting the visible date consistently in RTL. */
export function OfferDateField({ label, value, min, onChange }: {
  label: string; value: string; min: string; onChange: (value: string) => void;
}) {
  const id = useId();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split("-").reverse().join("/") : "";
  const isPast = !!value && value < min;
  return <div className="min-w-0">
    <label htmlFor={id} className="block mb-1.5 text-[12px] font-semibold text-[#374151]">{label}</label>
    <div className="relative flex items-center gap-1 rounded-xl border border-[#D9C9AE] bg-white min-w-0 overflow-hidden focus-within:ring-2 focus-within:ring-[#0E6B5A]/40">
      <div className="relative flex min-w-0 flex-1 items-center justify-between gap-2 h-12 px-3">
        <span aria-hidden="true" dir="ltr" className={`font-medium tabular-nums ${date ? "text-foreground" : "text-muted-foreground"}`}>{date || "DD/MM/YYYY"}</span>
        <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-[#0E6B5A]" />
        <input id={id} type="date" dir="ltr" min={min} value={value}
          onChange={e => onChange(e.target.value)} aria-invalid={isPast || undefined}
          onClick={e => { try { e.currentTarget.showPicker?.(); } catch { /* Native input still handles touch/keyboard. */ } }}
          className="absolute inset-0 h-full w-full min-w-0 max-w-full opacity-0 cursor-pointer p-0 border-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full" />
      </div>
      {value && <button type="button" onClick={() => onChange("")} aria-label={`נקה ${label}`} className="shrink-0 grid place-items-center h-11 w-10 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>}
    </div>
    {isPast && <p className="mt-1 text-[11px] text-destructive" role="status">התאריך מוקדם מהתאריך המותר — בחרו תאריך חדש או נקו את השדה.</p>}
  </div>;
}
