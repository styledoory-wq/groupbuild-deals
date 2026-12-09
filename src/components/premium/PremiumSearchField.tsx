import { Search, X } from "lucide-react";
import { PREMIUM } from "@/lib/premiumDesign";

/**
 * Exact mock search: opaque white glass pill + hairline gray magnifier (RTL-right).
 */
export function PremiumSearchField({
  value,
  onChange,
  placeholder = "...חפש שירות, ספק או מוצר",
  "aria-label": ariaLabel = "חיפוש",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  "aria-label"?: string;
}) {
  return (
    <label
      className="gb-premium-btn-lit relative flex h-[48px] w-full items-center gap-2.5 px-4 transition-[box-shadow] duration-200 focus-within:shadow-[0_0_0_2px_rgba(52,168,142,0.35),0_0_16px_3px_rgba(52,168,142,0.18)]"
      style={{
        borderRadius: PREMIUM.radius.pill,
        background: "rgba(255,255,255,0.94)",
        boxShadow: "0 10px 24px -12px rgba(15,23,42,0.16), inset 0 1px 0 rgba(255,255,255,1)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        border: "1px solid rgba(255,255,255,0.85)",
      }}
    >
      <Search
        size={18}
        strokeWidth={1.75}
        className="shrink-0"
        style={{ color: "#94A3B8" }}
        aria-hidden
      />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        dir="rtl"
        className="w-full border-0 bg-transparent text-right text-[14px] font-medium outline-none placeholder:font-medium placeholder:text-[#94A3B8]"
        style={{ color: PREMIUM.ink }}
      />
      {value ? (
        <button
          type="button"
          aria-label="נקה"
          onClick={() => onChange("")}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full active:scale-90 transition-transform"
          style={{ color: PREMIUM.muted }}
        >
          <X size={14} strokeWidth={2.4} />
        </button>
      ) : null}
    </label>
  );
}
