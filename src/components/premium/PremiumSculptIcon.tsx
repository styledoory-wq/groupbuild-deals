import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Size = "sm" | "md" | "lg";

const SIZE: Record<Size, { box: number; icon: number }> = {
  sm: { box: 36, icon: 26 },
  md: { box: 52, icon: 40 },
  lg: { box: 60, icon: 46 },
};

/**
 * Sculpted emerald 3D glyph — solid object look (matches mock icons),
 * NOT a glossy orb with white line-art.
 */
export function PremiumSculptIcon({
  Icon,
  size = "md",
  className,
}: {
  Icon: LucideIcon;
  size?: Size;
  className?: string;
}) {
  const s = SIZE[size];
  return (
    <span
      aria-hidden
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: s.box, height: s.box }}
    >
      {/* Soft under-glow on the card */}
      <span
        className="pointer-events-none absolute left-1/2 top-[70%] h-[40%] w-[70%] -translate-x-1/2 rounded-full"
        style={{
          background: "radial-gradient(ellipse, rgba(14,107,90,0.28) 0%, transparent 72%)",
          filter: "blur(3px)",
        }}
      />

      {/* Depth / extrusion layers */}
      <Icon
        size={s.icon}
        strokeWidth={2.35}
        className="absolute"
        style={{
          color: "#042F28",
          stroke: "#042F28",
          transform: "translate(1.6px, 2.4px)",
          opacity: 0.45,
        }}
      />
      <Icon
        size={s.icon}
        strokeWidth={2.35}
        className="absolute"
        style={{
          color: "#5ED4B0",
          stroke: "#5ED4B0",
          transform: "translate(-0.8px, -1.1px)",
          opacity: 0.85,
          filter: "drop-shadow(0 0 0.5px rgba(255,255,255,0.7))",
        }}
      />
      <Icon
        size={s.icon}
        strokeWidth={2.35}
        className="relative z-[1]"
        style={{
          color: "#0E6B5A",
          stroke: "#0E6B5A",
          fill: "rgba(14,107,90,0.18)",
          filter:
            "drop-shadow(0 1px 0 rgba(255,255,255,0.35)) drop-shadow(0 4px 8px rgba(14,107,90,0.28))",
        }}
      />
    </span>
  );
}
