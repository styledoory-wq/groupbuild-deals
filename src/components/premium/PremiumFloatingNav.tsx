import { useLocale } from "@/lib/i18n/LocaleProvider";
import { memo, useMemo } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { preloadRoute } from "@/lib/routePreload";

export type PremiumNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Custom matcher. Must be exclusive across items for a given path. */
  match?: (path: string) => boolean;
  badge?: number;
};

/**
 * Pick exactly one active tab: prefer custom matchers, then longest matching prefix.
 * Role/home roots only win on exact path.
 */
export function resolveActiveNavIndex(pathname: string, items: PremiumNavItem[]): number {
  // 1) Custom matchers that return true — pick the longest `to` among them
  let best = -1;
  let bestLen = -1;
  items.forEach((item, i) => {
    if (!item.match) return;
    if (!item.match(pathname)) return;
    const len = item.to.length;
    if (len > bestLen) {
      bestLen = len;
      best = i;
    }
  });
  if (best >= 0) return best;

  // 2) Fallback: longest prefix, but exact-only for short roots
  const roots = new Set(["/", "/home", "/resident", "/supplier", "/admin"]);
  items.forEach((item, i) => {
    const exact = pathname === item.to || pathname === `${item.to}/`;
    const nested = !roots.has(item.to) && (pathname === item.to || pathname.startsWith(`${item.to}/`));
    if (!exact && !nested) return;
    const len = item.to.length;
    if (len > bestLen) {
      bestLen = len;
      best = i;
    }
  });
  return best;
}

/**
 * Spec floating dock — single active tab from Router pathname only.
 * Never rely on NavLink's default `.active` (it double-marks home + nested).
 */
function PremiumFloatingNavImpl({
  items,
  residentDock = false,
  supplierDock = false,
  "aria-label": ariaLabel = "ניווט",
}: {
  items: PremiumNavItem[];
  residentDock?: boolean;
  supplierDock?: boolean;
  "aria-label"?: string;
}) {
  const { t: tr, dir: localeDir } = useLocale();
  const location = useLocation();
  const cols = Math.min(Math.max(items.length, 3), 5);
  const activeIndex = useMemo(
    () => resolveActiveNavIndex(location.pathname, items),
    [location.pathname, items],
  );

  const nav = (
    <nav
      dir={localeDir}
      aria-label={tr(ariaLabel)}
      className={cn("gb-dock lg:hidden", residentDock ? "gb-dock--resident" : supplierDock ? "gb-dock--supplier" : "[.keyboard-open_&]:translate-y-[120%] [.keyboard-open_&]:pointer-events-none")}
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {items.map(({ to, label, icon: Icon, badge }, index) => {
        const active = index === activeIndex;
        const translatedLabel = tr(label);
        // Render the Hebrew project's two words with an explicit gap, independent
        // of the font's space glyph and Safari's text sizing.
        const compactProjectLabel = residentDock && translatedLabel === "הפרויקט שלי";
        return (
          <Link
            key={to}
            to={to}
            data-nav={to}
            aria-current={active ? "page" : undefined}
            aria-label={compactProjectLabel ? translatedLabel : undefined}
            onFocus={() => preloadRoute(to)}
            onMouseEnter={() => preloadRoute(to)}
            onPointerDown={() => preloadRoute(to)}
            className={cn("gb-dock-item", active && "is-active")}
          >
            <span className="relative inline-grid place-items-center">
              <Icon strokeWidth={active ? 2.2 : 1.8} />
              {typeof badge === "number" && badge > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C1483C] text-white text-[9.5px] font-bold flex items-center justify-center leading-none tabular-nums">
                  {badge > 99 ? "99+" : badge}
                </span>
              )}
            </span>
            <span className={cn("gb-dock-label", compactProjectLabel && "gb-dock-label--he-project")}>
              {compactProjectLabel ? <><span>הפרויקט</span>{" "}<span>שלי</span></> : translatedLabel}
            </span>
          </Link>
        );
      })}
    </nav>
  );
  // Portal the resident and supplier docks out of route/scroll/paint containers so it stays viewport-fixed on iOS.
  return (residentDock || supplierDock) && typeof document !== "undefined" ? createPortal(nav, document.body) : nav;
}

export const PremiumFloatingNav = memo(PremiumFloatingNavImpl);
