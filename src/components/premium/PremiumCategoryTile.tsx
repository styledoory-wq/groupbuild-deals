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
};

/**
 * Premium 3D category tile for the Categories pilot screen.
 * Soft neumorphic card + embossed brand icon well.
 */
export function PremiumCategoryTile({
  title,
  Icon,
  count,
  countUnit = "ספקים",
  subtitle,
  onClick,
  className,
}: Props) {
  const soon = typeof count === "number" && count === 0;
  const bottom =
    subtitle ??
    (typeof count === "number" ? (soon ? "בקרוב" : `${count} ${countUnit}`) : null);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "gb-premium-tile group relative aspect-[1/1.08] w-full overflow-hidden",
        "flex flex-col items-center justify-center gap-2.5 px-2.5 py-3.5",
        "text-center touch-manipulation",
        className,
      )}
      style={{
        borderRadius: PREMIUM.radius.lg,
        background: PREMIUM.grad.card,
        boxShadow: PREMIUM.shadow.tile,
        transition: PREMIUM.motion.press,
      }}
    >
      <span
        className="pointer-events-none absolute inset-x-3 top-0 h-10 opacity-70"
        style={{ background: PREMIUM.grad.specular, borderRadius: PREMIUM.radius.lg }}
        aria-hidden
      />

      <PremiumIconWell Icon={Icon} size="md" />

      <span
        className="relative z-[1] block max-w-full px-0.5 text-[13px] font-extrabold leading-snug line-clamp-2"
        style={{ color: PREMIUM.ink }}
      >
        {title}
      </span>

      {bottom && (
        <span
          className="relative z-[1] block text-[11px] font-semibold leading-none"
          style={{ color: soon ? PREMIUM.muted : PREMIUM.brand }}
        >
          {bottom}
        </span>
      )}
    </button>
  );
}
