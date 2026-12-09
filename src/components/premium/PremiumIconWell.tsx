import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { PREMIUM } from "@/lib/premiumDesign";

type Size = "sm" | "md" | "lg";

const SIZE: Record<Size, { box: number; icon: number }> = {
  sm: { box: 42, icon: 18 },
  md: { box: 56, icon: 24 },
  lg: { box: 68, icon: 28 },
};

/**
 * Glossy emerald 3D icon orb — plastic sheen + specular highlight + soft glow.
 * Matches the shiny reference icons (not flat line-art).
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
      style={{ width: s.box + 8, height: s.box + 8 }}
    >
      {/* Soft under-glow */}
      <span
        className="pointer-events-none absolute left-1/2 top-[58%] h-[42%] w-[70%] -translate-x-1/2 rounded-full"
        style={{
          background: "radial-gradient(ellipse, rgba(14,107,90,0.35) 0%, transparent 70%)",
          filter: "blur(4px)",
        }}
      />

      <span
        className="relative grid place-items-center overflow-hidden rounded-full"
        style={{
          width: s.box,
          height: s.box,
          background: PREMIUM.grad.iconOrb,
          boxShadow: active
            ? PREMIUM.shadow.brandActive
            : `${PREMIUM.shadow.iconGlow}, inset 0 2px 3px rgba(255,255,255,0.55), inset 0 -3px 6px rgba(5,54,46,0.45)`,
          color: "#FFFFFF",
        }}
      >
        {/* Specular glass shine */}
        <span
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{ background: PREMIUM.grad.specular }}
        />
        {/* Top highlight oval */}
        <span
          className="pointer-events-none absolute left-[18%] top-[12%] h-[28%] w-[48%] rounded-full"
          style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 100%)",
            filter: "blur(0.5px)",
          }}
        />
        <Icon
          size={s.icon}
          strokeWidth={2.15}
          className="relative z-[1]"
          style={{
            color: "#FFFFFF",
            stroke: "#FFFFFF",
            filter: "drop-shadow(0 1px 1px rgba(5,54,46,0.35))",
          }}
        />
      </span>
    </span>
  );
}
