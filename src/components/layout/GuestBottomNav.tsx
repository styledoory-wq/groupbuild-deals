import { memo } from "react";
import { Home, LayoutGrid, Search, Tag, User, type LucideIcon } from "lucide-react";
import { IS_RESIDENTS_BUILD, IS_SUPPLIERS_BUILD } from "@/config/appMode";
import { PremiumFloatingNav, type PremiumNavItem } from "@/components/premium";

/**
 * Guest / anonymous floating dock — Premium 3D.
 */
const HOME_PATH = IS_RESIDENTS_BUILD || IS_SUPPLIERS_BUILD ? "/" : "/home";

const items: PremiumNavItem[] = [
  { to: HOME_PATH, label: "בית", icon: Home, match: (p) => p === "/" || p === "/home" },
  { to: "/deals", label: "עסקאות", icon: Tag, match: (p) => p.startsWith("/deals") || p.startsWith("/resident/deals") },
  {
    to: "/categories",
    label: "קטגוריות",
    icon: LayoutGrid,
    match: (p) => p.startsWith("/categories") || p.startsWith("/resident/categories"),
  },
  { to: "/search", label: "חיפוש", icon: Search, match: (p) => p.startsWith("/search") || p.startsWith("/resident/search") },
  { to: "/auth", label: "פרופיל", icon: User as LucideIcon, match: (p) => p.startsWith("/auth") },
];

function GuestBottomNavImpl() {
  return <PremiumFloatingNav items={items} aria-label="ניווט אורח" />;
}

export const GuestBottomNav = memo(GuestBottomNavImpl);
