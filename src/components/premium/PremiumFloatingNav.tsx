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
 * Floating glass dock — raised glossy active tab with surrounding illumination.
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
          height: "calc(var(--nav-h) + 10px)",
          borderRadius: PREMIUM.radius.xl,
          background: "linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.74) 100%)",
          boxShadow: PREMIUM.shadow.dock,
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
          border: "1.5px solid rgba(255,255,255,0.75)",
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
                "relative flex flex-1 flex-col items-center justify-center gap-1 touch-manipulation transition-transform duration-150",
                "active:scale-[0.96]",
              )}
              style={{ minHeight: "var(--tap)", color: active ? "#FFFFFF" : PREMIUM.muted }}
            >
              <span
                className="relative grid place-items-center overflow-visible"
                style={{
                  width: active ? 50 : 40,
                  height: active ? 40 : 32,
                  borderRadius: 15,
                  background: active ? PREMIUM.grad.brand : "transparent",
                  boxShadow: active
                    ? `${PREMIUM.shadow.brandActive}, 0 0 0 2px rgba(52,168,142,0.35), 0 0 22px 6px rgba(52,168,142,0.4)`
                    : "none",
                  color: active ? "#fff" : "inherit",
                  transition: PREMIUM.motion.press,
                  transform: active ? "translateY(-3px)" : undefined,
                }}
              >
                {active && (
                  <>
                    <span
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                      style={{ background: PREMIUM.grad.specular, opacity: 0.55, borderRadius: 15 }}
                      aria-hidden
                    />
                    <span
                      className="pointer-events-none absolute left-[16%] top-[10%] h-[34%] w-[52%] rounded-full"
                      style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.75), transparent)" }}
                      aria-hidden
                    />
                  </>
                )}
                <Icon
                  className="relative z-[1] shrink-0"
                  style={{ width: 21, height: 21 }}
                  strokeWidth={active ? 2.45 : 1.9}
                />
              </span>
              <span
                className={cn(
                  "max-w-full truncate px-0.5 text-[10.5px] leading-none tracking-tight",
                  active ? "font-extrabold" : "font-semibold",
                )}
                style={{ color: active ? PREMIUM.brand : undefined }}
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
