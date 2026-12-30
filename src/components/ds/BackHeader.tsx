import { useLocale } from "@/lib/i18n/LocaleProvider";
import { ReactNode } from "react";
import { useSmartBack } from "@/lib/backNavigation";
import { ChevronRight } from "lucide-react";

interface BackHeaderProps {
  title: string;
  subtitle?: string;
  /** Optional element rendered on the left side of the header (icons, buttons). */
  right?: ReactNode;
  /** Custom back handler. Defaults to smart back. Pass `false` to hide the back button. */
  onBack?: (() => void) | false;
  /** Route to land on when there is no history (deep link / push / share entry). */
  backTo?: string;
}

/**
 * Unified sticky header — Premium glass on page background.
 */
export function BackHeader({ title, subtitle, right, onBack, backTo }: BackHeaderProps) {
  const { t: tr } = useLocale();
  const smartBack = useSmartBack(backTo);
  const handleBack = () => {
    if (typeof onBack === "function") onBack();
    else smartBack();
  };
  return (
    <header
      className="sticky top-0 z-30 border-b border-white/60"
      style={{
        paddingTop: "env(safe-area-inset-top)",
        background: "rgba(247,243,236,0.94)",
        backdropFilter: "blur(18px) saturate(140%)",
        WebkitBackdropFilter: "blur(18px) saturate(140%)",
        boxShadow: "0 4px 12px rgba(38,75,66,0.06)",
      }}
    >
      <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-2">
        {onBack !== false ? (
          <button
            onClick={handleBack}
            className="h-11 w-11 -me-2 shrink-0 rounded-full flex items-center justify-center active:scale-95 transition-transform duration-150 touch-manipulation"
            style={{
              color: "var(--text-primary)",
              background: "var(--card-gradient)",
              boxShadow:
                "0 4px 8px rgba(38,75,66,.14), inset 0 1px 2px rgba(255,255,255,.95)",
              border: "1px solid rgba(255,255,255,.85)",
            }}
            aria-label={tr("חזרה")}
          >
            <ChevronRight className="h-[18px] w-[18px] ltr:rotate-180" strokeWidth={2.2} />
          </button>
        ) : (
          <div className="w-11 shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <div
            className="text-[16px] font-extrabold tracking-tight truncate"
            style={{ color: "var(--text-primary)" }}
            role="heading"
            aria-level={2}
          >
            {title}
          </div>
          {subtitle && (
            <p className="text-[12px] font-medium truncate" style={{ color: "var(--text-secondary)" }}>
              {subtitle}
            </p>
          )}
        </div>
        {right && <div className="shrink-0 flex items-center gap-1">{right}</div>}
      </div>
    </header>
  );
}
