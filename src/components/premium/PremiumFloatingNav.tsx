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
};

/**
 * Spec-exact floating dock (GPT recovery CSS).
 */
function PremiumFloatingNavImpl({ items }: { items: PremiumNavItem[] }) {
  const location = useLocation();

  return (
    <nav dir="rtl" aria-label="ניווט" className="gb-dock lg:hidden">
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
            className={cn("gb-dock-item", active && "active")}
          >
            <Icon strokeWidth={active ? 2.2 : 1.8} />
            <span>{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}

export const PremiumFloatingNav = memo(PremiumFloatingNavImpl);
