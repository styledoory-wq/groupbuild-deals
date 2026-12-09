import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { PREMIUM } from "@/lib/premiumDesign";

type Size = "sm" | "md" | "lg";

const SIZE: Record<Size, { box: number; icon: number; radius: number }> = {
  sm: { box: 40, icon: 18, radius: 14 },
  md: { box: 52, icon: 24, radius: 18 },
  lg: { box: 64, icon: 28, radius: 22 },
};

/**
 * Soft-3D brand icon well — embossed mint tile with specular highlight.
 */
export function PremiumIconWell({
  Icon,
  size = "md",
  active = false,
  className,
}: {
  Icon: LucideIcon;
  size?: Size;
  active?: boolean;
  className?: string;
}) {
  const s = SIZE[size];
  return (
    <span
      aria-hidden
      className={cn("relative grid shrink-0 place-items-center", className)}
      style={{
        width: s.box,
        height: s.box,
        borderRadius: s.radius,
        background: active ? PREMIUM.grad.brand : PREMIUM.grad.iconWell,
        boxShadow: active ? PREMIUM.shadow.brandActive : PREMIUM.shadow.tile,
        color: active ? "#FFFFFF" : PREMIUM.brand,
      }}
    >
      {/* Specular shine */}
      <span
        className="pointer-events-none absolute inset-0"
        style={{
          borderRadius: s.radius,
          background: PREMIUM.grad.specular,
          opacity: active ? 0.35 : 0.7,
        }}
      />
      <Icon
        size={s.icon}
        strokeWidth={active ? 2.2 : 1.85}
        className="relative z-[1]"
        style={{ color: "inherit", stroke: "currentColor" }}
      />
    </span>
  );
}
