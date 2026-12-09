import { Search, X } from "lucide-react";
import { PREMIUM } from "@/lib/premiumDesign";

/**
 * Frosted glass search pill — exact mock: translucent bar over the hero photo.
 * Focus / press → soft emerald surrounding illumination.
 */
export function PremiumSearchField({
  value,
  onChange,
  placeholder = "חפש שירות, ספק או מוצר...",
  "aria-label": ariaLabel = "חיפוש",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  "aria-label"?: string;
}) {
  return (
    <label
      className="gb-premium-btn-lit relative flex h-[54px] w-full items-center gap-3 px-3.5 transition-[box-shadow] duration-200 focus-within:shadow-[0_0_0_2px_rgba(52,168,142,0.45),0_0_22px_6px_rgba(52,168,142,0.28),0_20px_44px_-16px_rgba(15,23,42,0.2)]"
      style={{
        borderRadius: PREMIUM.radius.pill,
        background: "linear-gradient(180deg, rgba(255,255,255,0.90) 0%, rgba(255,255,255,0.62) 100%)",
        boxShadow: PREMIUM.shadow.glass,
        backdropFilter: "blur(22px) saturate(180%)",
        WebkitBackdropFilter: "blur(22px) saturate(180%)",
        border: "1.5px solid rgba(255,255,255,0.78)",
      }}
    >
      <span
        className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full"
        style={{
          background: PREMIUM.grad.iconOrb,
          boxShadow: `${PREMIUM.shadow.iconGlow}, inset 0 1px 2px rgba(255,255,255,0.55)`,
          color: "#fff",
        }}
        aria-hidden
      >
        <span
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ background: PREMIUM.grad.specular }}
        />
        <Search size={18} strokeWidth={2.3} className="relative z-[1]" />
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        dir="rtl"
        className="w-full border-0 bg-transparent text-right text-[14.5px] font-semibold outline-none placeholder:font-medium placeholder:text-[#94A3B8]"
        style={{ color: PREMIUM.ink }}
      />
      {value ? (
        <button
          type="button"
          aria-label="נקה"
          onClick={() => onChange("")}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full active:scale-90 transition-transform"
          style={{
            background: PREMIUM.surfaceAlt,
            color: PREMIUM.muted,
            boxShadow: PREMIUM.shadow.neuIn,
          }}
        >
          <X size={14} strokeWidth={2.4} />
        </button>
      ) : null}
    </label>
  );
}
