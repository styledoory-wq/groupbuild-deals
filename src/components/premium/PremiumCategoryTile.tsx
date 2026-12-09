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
 * Glossy neumorphic category tile — raised white card + shiny 3D icon orb.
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

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "gb-premium-tile group relative w-full overflow-hidden",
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
        border: "1px solid rgba(255,255,255,0.9)",
      }}
    >
      {/* Top-left light bevel */}
      <span
        className="pointer-events-none absolute inset-0"
        style={{
          borderRadius: PREMIUM.radius.lg,
          background: PREMIUM.grad.specular,
          opacity: 0.55,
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
