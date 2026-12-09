import { useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { PREMIUM } from "@/lib/premiumDesign";
import { PremiumGlossIcon } from "./PremiumGlossIcon";
import { PremiumSculptIcon } from "./PremiumSculptIcon";

type Props = {
  title: string;
  Icon: LucideIcon;
  iconSrc?: string | null;
  count?: number;
  countUnit?: string;
  subtitle?: string;
  onClick?: () => void;
  className?: string;
  wide?: boolean;
};

/**
 * Soft neumorphic category tile — glossy 3D PNG icons when available.
 * Surrounding emerald illumination on press.
 */
export function PremiumCategoryTile({
  title,
  Icon,
  iconSrc,
  count,
  countUnit = "ספקים",
  subtitle,
  onClick,
  className,
  wide = false,
}: Props) {
  const soon = typeof count === "number" && count === 0;
  const bottom =
    subtitle ??
    (typeof count === "number" ? (soon ? "בקרוב" : `${count} ${countUnit}`) : null);
  const litTimer = useRef<number | null>(null);

  const flashLit = (el: HTMLButtonElement) => {
    el.dataset.lit = "true";
    if (litTimer.current) window.clearTimeout(litTimer.current);
    litTimer.current = window.setTimeout(() => {
      delete el.dataset.lit;
    }, 420);
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        flashLit(e.currentTarget);
        onClick?.();
      }}
      onPointerDown={(e) => flashLit(e.currentTarget)}
      className={cn(
        "gb-premium-tile group relative w-full overflow-visible",
        wide
          ? "flex min-h-[92px] flex-row items-center gap-4 px-5 py-4 text-right"
          : "aspect-square flex flex-col items-center justify-center gap-1.5 px-2 py-3 text-center",
        "touch-manipulation",
        className,
      )}
      style={{
        borderRadius: 22,
        background: "linear-gradient(160deg, #FFFFFF 0%, #F8FAFC 100%)",
        boxShadow: PREMIUM.shadow.neuOut,
        transition: PREMIUM.motion.press,
        border: "1px solid rgba(255,255,255,0.95)",
      }}
    >
      <span
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          borderRadius: 22,
          background: "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, transparent 42%)",
        }}
        aria-hidden
      />

      {iconSrc ? (
        <PremiumGlossIcon src={iconSrc} size={wide ? "lg" : "md"} />
      ) : (
        <PremiumSculptIcon Icon={Icon} size={wide ? "lg" : "md"} />
      )}

      <span className={cn("relative z-[1] min-w-0", wide ? "flex-1" : "block max-w-full px-0.5")}>
        <span
          className={cn(
            "block font-extrabold leading-snug",
            wide ? "text-[15px]" : "text-[12.5px] line-clamp-2",
          )}
          style={{ color: PREMIUM.ink }}
        >
          {title}
        </span>
        {bottom && (
          <span
            className={cn("mt-1 block font-medium leading-none", wide ? "text-[12px]" : "text-[11px]")}
            style={{ color: PREMIUM.muted }}
          >
            {bottom}
          </span>
        )}
      </span>
    </button>
  );
}
