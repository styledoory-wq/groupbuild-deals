import { cn } from "@/lib/utils";

type Size = "sm" | "md" | "lg";

const SIZE: Record<Size, number> = {
  sm: 34,
  md: 52,
  lg: 60,
};

/**
 * Mock-exact glossy 3D emerald icon (pre-rendered PNG asset).
 */
export function PremiumGlossIcon({
  src,
  size = "md",
  className,
  alt = "",
}: {
  src: string;
  size?: Size;
  className?: string;
  alt?: string;
}) {
  const box = SIZE[size];
  return (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: box + 4, height: box + 4 }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[72%] h-[34%] w-[62%] -translate-x-1/2 rounded-full"
        style={{
          background: "radial-gradient(ellipse, rgba(14,107,90,0.28) 0%, transparent 70%)",
          filter: "blur(3px)",
        }}
      />
      <img
        src={src}
        alt={alt}
        width={box}
        height={box}
        draggable={false}
        className="relative z-[1] select-none object-contain"
        style={{
          width: box,
          height: box,
          filter: "drop-shadow(0 3px 6px rgba(14,107,90,0.28))",
        }}
      />
    </span>
  );
}
