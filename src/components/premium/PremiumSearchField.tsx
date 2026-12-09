import { Search, X } from "lucide-react";
import { PREMIUM } from "@/lib/premiumDesign";

/**
 * Glass + soft-3D search field for premium surfaces.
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
      className="relative flex h-[54px] w-full items-center gap-3 px-5"
      style={{
        borderRadius: PREMIUM.radius.pill,
        background: PREMIUM.grad.glass,
        boxShadow: PREMIUM.shadow.glass,
        backdropFilter: "blur(18px) saturate(160%)",
        WebkitBackdropFilter: "blur(18px) saturate(160%)",
        border: "1px solid rgba(255,255,255,0.55)",
      }}
    >
      <span
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
        style={{
          background: PREMIUM.grad.iconWell,
          boxShadow: PREMIUM.shadow.neuOut,
          color: PREMIUM.brand,
        }}
        aria-hidden
      >
        <Search size={18} strokeWidth={2.1} />
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        dir="rtl"
        className="w-full border-0 bg-transparent text-right text-[14.5px] font-medium outline-none placeholder:font-medium"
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
