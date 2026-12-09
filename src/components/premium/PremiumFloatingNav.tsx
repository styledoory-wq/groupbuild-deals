import { memo } from "react";
import { NavLink, useLocation } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { preloadRoute } from "@/lib/routePreload";

export type PremiumNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  match?: (path: string) => boolean;
  badge?: number;
};

function isActivePath(pathname: string, to: string, match?: (path: string) => boolean) {
  if (match) return match(pathname);
  const roleRoots = new Set(["/resident", "/supplier", "/admin"]);
  if (roleRoots.has(to) || to === "/" || to === "/home") {
    return pathname === to || pathname === `${to}/`;
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}

/**
 * Spec-exact floating dock — used app-wide.
 */
function PremiumFloatingNavImpl({
  items,
  "aria-label": ariaLabel = "ניווט",
}: {
  items: PremiumNavItem[];
  "aria-label"?: string;
}) {
  const location = useLocation();
  const cols = Math.min(Math.max(items.length, 3), 5);

  return (
    <nav
      dir="rtl"
      aria-label={ariaLabel}
      className="gb-dock lg:hidden [.keyboard-open_&]:translate-y-[120%] [.keyboard-open_&]:pointer-events-none"
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {items.map(({ to, label, icon: Icon, match, badge }) => {
        const active = isActivePath(location.pathname, to, match);
        return (
          <NavLink
            key={to}
            to={to}
            data-nav={to}
            onFocus={() => preloadRoute(to)}
            onMouseEnter={() => preloadRoute(to)}
            onPointerDown={() => preloadRoute(to)}
            onTouchStart={() => preloadRoute(to)}
            className={cn("gb-dock-item", active && "active")}
          >
            <span className="relative inline-grid place-items-center">
              <Icon strokeWidth={active ? 2.2 : 1.8} />
              {typeof badge === "number" && badge > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C1483C] text-white text-[9.5px] font-bold flex items-center justify-center leading-none tabular-nums">
                  {badge > 99 ? "99+" : badge}
                </span>
              )}
            </span>
            <span>{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export const PremiumFloatingNav = memo(PremiumFloatingNavImpl);
