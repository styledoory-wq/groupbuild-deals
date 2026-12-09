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
 * Floating glass dock with 3D active tab — used on the Categories pilot screen.
 * Does not replace global BottomNav until design is approved app-wide.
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
          height: "calc(var(--nav-h) + 6px)",
          borderRadius: PREMIUM.radius.xl,
          background: PREMIUM.grad.glass,
          boxShadow: PREMIUM.shadow.dock,
          backdropFilter: "blur(22px) saturate(170%)",
          WebkitBackdropFilter: "blur(22px) saturate(170%)",
          border: "1px solid rgba(255,255,255,0.55)",
        }}
      >
        {items.map(({ to, label, icon: Icon, match }) => {
          const active = match ? match(location.pathname) : location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              onFocus={() => preloadRoute(to)}
              onMouseEnter={() => preloadRoute(to)}
              onPointerDown={() => preloadRoute(to)}
              onTouchStart={() => preloadRoute(to)}
              className={cn(
                "relative flex flex-1 flex-col items-center justify-center gap-1 touch-manipulation transition-transform duration-150",
                "active:scale-[0.96]",
              )}
              style={{ minHeight: "var(--tap)", color: active ? PREMIUM.brand : PREMIUM.muted }}
            >
              <span
                className="relative grid place-items-center"
                style={{
                  width: active ? 46 : 40,
                  height: active ? 36 : 32,
                  borderRadius: 14,
                  background: active ? PREMIUM.grad.brand : "transparent",
                  boxShadow: active ? PREMIUM.shadow.brandActive : "none",
                  color: active ? "#fff" : "inherit",
                  transition: PREMIUM.motion.press,
                }}
              >
                {active && (
                  <span
                    className="pointer-events-none absolute inset-0 rounded-[14px]"
                    style={{ background: PREMIUM.grad.specular, opacity: 0.4 }}
                    aria-hidden
                  />
                )}
                <Icon
                  className="relative z-[1] shrink-0"
                  style={{ width: 21, height: 21 }}
                  strokeWidth={active ? 2.4 : 1.9}
                />
              </span>
              <span
                className={cn(
                  "max-w-full truncate px-0.5 text-[10.5px] leading-none tracking-tight",
                  active ? "font-extrabold" : "font-semibold",
                )}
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
