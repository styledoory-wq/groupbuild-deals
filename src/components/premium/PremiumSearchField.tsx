import { Search, X } from "lucide-react";

/**
 * Spec-exact frosted glass search (GPT recovery CSS).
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
    <label className="gb-search">
      <Search size={18} strokeWidth={1.8} aria-hidden />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        dir="rtl"
      />
      {value ? (
        <button
          type="button"
          aria-label="נקה"
          onClick={() => onChange("")}
          className="shrink-0 text-[#657278] active:opacity-70"
        >
          <X size={14} strokeWidth={2.2} />
        </button>
      ) : null}
    </label>
  );
}
