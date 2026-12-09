import { PremiumSearchField } from "@/components/premium";

interface SearchInputProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  sticky?: boolean;
}

/** App-wide search field — Premium glass pill. */
export function SearchInput({
  value,
  onChange,
  placeholder = "חיפוש",
  sticky = false,
}: SearchInputProps) {
  const wrap = sticky ? "sticky z-20 px-4 pt-2 pb-3" : "px-4";
  const stickyStyle: React.CSSProperties = sticky
    ? {
        top: "env(safe-area-inset-top)",
        background: "linear-gradient(180deg, var(--page-bg) 60%, transparent)",
        backdropFilter: "saturate(160%) blur(8px)",
        WebkitBackdropFilter: "saturate(160%) blur(8px)",
      }
    : {};

  return (
    <div className={wrap} style={stickyStyle}>
      <PremiumSearchField value={value} onChange={onChange} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}
