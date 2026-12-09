import { forwardRef, HTMLAttributes, AnchorHTMLAttributes } from "react";
import { Link } from "react-router-dom";
import { MOTION } from "@/lib/designSystem";

type Variant = "default" | "tinted" | "dim";

interface AppCardProps extends HTMLAttributes<HTMLElement> {
  variant?: Variant;
  /** light tint background (when variant=tinted) */
  tint?: string;
  to?: string;
  padded?: boolean;
}

/**
 * Unified card primitive — Premium neumorphic surface.
 */
export const AppCard = forwardRef<HTMLElement, AppCardProps>(function AppCard(
  { variant = "default", tint, to, padded = true, className = "", style, children, ...rest },
  ref,
) {
  const dim = variant === "dim";
  const baseStyle: React.CSSProperties = {
    background:
      variant === "tinted" && tint
        ? `linear-gradient(180deg, var(--card-top) 0%, ${tint} 100%)`
        : "var(--card-gradient)",
    boxShadow: dim
      ? "0 3px 5px rgba(31,56,49,.08), inset 0 1px 2px rgba(255,255,255,.9)"
      : "0 7px 10px -4px rgba(63,52,36,.22), 0 3px 5px rgba(63,52,36,.08), inset 0 2px 3px rgba(255,255,255,.98), inset 0 -3px 4px rgba(105,135,128,.14)",
    border: "1.5px solid rgba(255,255,255,.85)",
    opacity: dim ? 0.62 : 1,
    transition: `transform ${MOTION.base} ${MOTION.ease}, box-shadow ${MOTION.base} ${MOTION.ease}`,
    ...style,
  };

  const cls = `relative rounded-[18px] ${padded ? "p-4" : ""} ${
    to && !dim
      ? "block touch-manipulation active:scale-[0.97] hover:shadow-[0_10px_16px_-6px_rgba(38,75,66,.28)]"
      : ""
  } ${className}`;

  if (to && !dim) {
    const anchorRest = rest as AnchorHTMLAttributes<HTMLAnchorElement>;
    return (
      <Link
        ref={ref as React.Ref<HTMLAnchorElement>}
        to={to}
        className={cls}
        style={baseStyle}
        {...anchorRest}
      >
        {children}
      </Link>
    );
  }

  return (
    <div
      ref={ref as React.Ref<HTMLDivElement>}
      className={cls}
      style={baseStyle}
      {...(rest as HTMLAttributes<HTMLDivElement>)}
    >
      {children}
    </div>
  );
});
