import { useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { PREMIUM } from "@/lib/premiumDesign";
import { PremiumIconWell } from "./PremiumIconWell";

type Props = {
  title: string;
  Icon: LucideIcon;
  count?: number;
  countUnit?: string;
  subtitle?: string;
  onClick?: () => void;
  className?: string;
  /** Wide "featured" tile (e.g. turnkey contractor) */
  wide?: boolean;
};

/**
 * Exact-mock neumorphic category tile.
 * Press → surrounding emerald illumination (like the selected project ring).
 */
export function PremiumCategoryTile({
  title,
  Icon,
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
          ? "col-span-2 flex flex-row items-center gap-4 px-5 py-4 text-right min-h-[96px]"
          : "aspect-[1/1.08] flex flex-col items-center justify-center gap-2.5 px-2.5 py-3.5 text-center",
        "touch-manipulation",
        className,
      )}
      style={{
        borderRadius: PREMIUM.radius.lg,
        background: PREMIUM.grad.card,
        boxShadow: PREMIUM.shadow.neuOut,
        transition: PREMIUM.motion.press,
        border: "1px solid rgba(255,255,255,0.95)",
      }}
    >
      <span
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          borderRadius: PREMIUM.radius.lg,
          background: PREMIUM.grad.specular,
          opacity: 0.5,
        }}
        aria-hidden
      />

      <PremiumIconWell Icon={Icon} size={wide ? "lg" : "md"} />

      <span className={cn("relative z-[1] min-w-0", wide ? "flex-1" : "block max-w-full px-0.5")}>
        <span
          className={cn(
            "block font-extrabold leading-snug",
            wide ? "text-[16px]" : "text-[13px] line-clamp-2",
          )}
          style={{ color: PREMIUM.ink }}
        >
          {title}
        </span>
        {bottom && (
          <span
            className={cn("mt-1 block font-semibold leading-none", wide ? "text-[12.5px]" : "text-[11px]")}
            style={{ color: soon ? PREMIUM.muted : PREMIUM.brand }}
          >
            {bottom}
          </span>
        )}
      </span>
    </button>
  );
}
