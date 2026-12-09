import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { PremiumGlossIcon } from "./PremiumGlossIcon";
import { PremiumSculptIcon } from "./PremiumSculptIcon";

type Size = "sm" | "md" | "lg";

/**
 * Project-type emblem: white neumorphic disc + glossy 3D icon (mock).
 */
export function PremiumIconWell({
  Icon,
  iconSrc,
  size = "md",
  active: _active = false,
  className,
  variant = "emblem",
}: {
  Icon: LucideIcon;
  iconSrc?: string | null;
  size?: Size;
  active?: boolean;
  className?: string;
  variant?: "emblem" | "bare";
}) {
  const inner =
    iconSrc != null ? (
      <PremiumGlossIcon src={iconSrc} size={size === "lg" ? "md" : "sm"} />
    ) : (
      <PremiumSculptIcon Icon={Icon} size={size === "lg" ? "md" : "sm"} />
    );

  if (variant === "bare") {
    return <span className={className}>{inner}</span>;
  }

  const box = size === "sm" ? 40 : size === "lg" ? 52 : 44;
  return (
    <span
      aria-hidden
      className={cn("relative grid shrink-0 place-items-center overflow-visible rounded-full", className)}
      style={{
        width: box,
        height: box,
        background: "linear-gradient(145deg, #FFFFFF 0%, #F3F6F9 55%, #E6ECF2 100%)",
        boxShadow:
          "6px 8px 14px rgba(163,177,198,0.4), -4px -4px 10px rgba(255,255,255,0.95), inset 0 1px 0 rgba(255,255,255,1)",
        border: "1px solid rgba(255,255,255,0.95)",
      }}
    >
      {inner}
    </span>
  );
}
