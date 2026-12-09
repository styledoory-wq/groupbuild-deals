import { memo } from "react";
import { NavLink, useLocation } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { preloadRoute } from "@/lib/routePreload";
import { PREMIUM } from "@/lib/premiumDesign";

export type PremiumNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  match?: (path: string) => boolean;
};

/**
 * Floating nearly-opaque white dock — raised green active square (exact mock).
 */
function PremiumFloatingNavImpl({ items }: { items: PremiumNavItem[] }) {
  const location = useLocation();

  return (
    <nav
      dir="rtl"
      aria-label="ניווט"
      className="lg:hidden fixed bottom-0 left-1/2 z-[90] w-[min(100%,480px)] -translate-x-1/2 px-3"
      style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}
    >
      <div
        className="flex items-stretch justify-between gap-0.5 px-1.5"
        style={{
          height: "calc(var(--nav-h) + 8px)",
          borderRadius: 28,
          background: "rgba(255,255,255,0.97)",
          boxShadow: "0 16px 36px -14px rgba(15,23,42,0.22), 0 4px 12px -6px rgba(14,107,90,0.1)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid rgba(255,255,255,0.9)",
        }}
      >
        {items.map(({ to, label, icon: Icon, match }) => {
          const active = match
            ? match(location.pathname)
            : location.pathname === to || location.pathname.startsWith(`${to}/`);
          return (
            <NavLink
              key={to}
              to={to}
              onFocus={() => preloadRoute(to)}
              onMouseEnter={() => preloadRoute(to)}
              onPointerDown={() => preloadRoute(to)}
              onTouchStart={() => preloadRoute(to)}
              className={cn(
                "relative flex flex-1 flex-col items-center justify-center gap-1 touch-manipulation",
                "active:scale-[0.96]",
              )}
              style={{ minHeight: "var(--tap)", color: active ? "#FFFFFF" : "#9CA3AF" }}
            >
              <span
                className="relative grid place-items-center"
                style={{
                  width: active ? 46 : 36,
                  height: active ? 36 : 28,
                  borderRadius: 14,
                  background: active ? PREMIUM.grad.brand : "transparent",
                  boxShadow: active
                    ? "0 8px 18px -6px rgba(14,107,90,0.5), 0 0 16px 2px rgba(52,168,142,0.35), inset 0 1px 0 rgba(255,255,255,0.35)"
                    : "none",
                  color: active ? "#fff" : "inherit",
                  transition: PREMIUM.motion.press,
                }}
              >
                {active && (
                  <span
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    style={{
                      borderRadius: 14,
                      background: "linear-gradient(125deg, rgba(255,255,255,0.4) 0%, transparent 45%)",
                    }}
                    aria-hidden
                  />
                )}
                <Icon
                  className="relative z-[1] shrink-0"
                  style={{ width: 20, height: 20 }}
                  strokeWidth={active ? 2.3 : 1.75}
                />
              </span>
              <span
                className={cn(
                  "max-w-full truncate px-0.5 text-[10px] leading-none tracking-tight",
                  active ? "font-extrabold" : "font-semibold",
                )}
                style={{ color: active ? PREMIUM.brand : "#9CA3AF" }}
              >
                {label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export const PremiumFloatingNav = memo(PremiumFloatingNavImpl);
