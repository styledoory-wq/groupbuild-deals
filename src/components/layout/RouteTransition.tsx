import { ReactNode, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * Lightweight route behavior.
 * IMPORTANT: do NOT key by pathname — that remounts the whole route tree on
 * every navigation, causing visible refreshes, duplicate effects, layout
 * jumps and slow transitions on mobile.
 *
 * Instead we reset scroll and play a short compositor-only enter animation
 * (opacity + translateY) via the Web Animations API — no remount, no reflow,
 * no bundle cost, 60fps.
 *
 * Primary bottom-nav tab switches skip the animation so tab taps feel instant.
 */

const PRIMARY_TABS = [
  // Guest discovery tabs (public paths)
  "/",
  "/home",
  "/categories",
  "/search",
  "/deals",
  // Signed-in resident tabs
  "/resident",
  "/resident/deals",
  "/resident/categories",
  "/resident/search",
  "/resident/profile",
  "/resident/my-offers",
  "/supplier",
  "/supplier/leads",
  "/supplier/offers",
  "/supplier/revenue",
  "/supplier/account",
  "/supplier/scan",
  "/supplier/redemptions",
  "/admin",
  "/admin/suppliers",
  "/admin/deals",
  "/admin/leads",
  "/admin/payments",
  "/admin/projects",
  "/admin/stats",
] as const;

function isExactPrimaryTab(pathname: string) {
  return (PRIMARY_TABS as readonly string[]).includes(pathname);
}

function tabSection(pathname: string): string | null {
  // Longest-prefix match among primary tabs (so /resident/deals wins over /resident).
  let best: string | null = null;
  for (const tab of PRIMARY_TABS) {
    if (pathname === tab || pathname.startsWith(`${tab}/`)) {
      if (!best || tab.length > best.length) best = tab;
    }
  }
  return best;
}

export function RouteTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  const prevPath = useRef(pathname);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });

    const from = prevPath.current;
    prevPath.current = pathname;

    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Bottom-nav peer taps: no fade — content should appear immediately.
    if (isExactPrimaryTab(from) && isExactPrimaryTab(pathname)) return;
    // Same section drill-down/back (e.g. categories → category id): keep it snappy.
    if (tabSection(from) && tabSection(from) === tabSection(pathname)) {
      const anim = el.animate(
        [
          { opacity: 0.92, transform: "translate3d(0, 4px, 0)" },
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
        ],
        { duration: 120, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "none" },
      );
      return () => anim.cancel();
    }

    const anim = el.animate(
      [
        { opacity: 0, transform: "translate3d(0, 6px, 0)" },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      { duration: 160, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "none" },
    );
    return () => anim.cancel();
  }, [pathname]);

  return (
    <div ref={ref} className="route-transition">
      {children}
    </div>
  );
}
