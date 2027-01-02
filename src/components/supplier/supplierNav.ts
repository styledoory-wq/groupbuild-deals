import { SHOW_SUPPLIER_PRICING } from "@/lib/supplierMembership";
import {
  BarChart3, Briefcase, Home, Inbox, LifeBuoy, Bell, PencilLine, Star, TicketCheck,
  TrendingUp, Ticket, User, Users, Wallet, Layers3, type LucideIcon,
} from "lucide-react";

export type SupplierNavItem = { to: string; label: string; icon: LucideIcon };

/** One source for the supplier side menu, desktop sidebar and account hub. */
export const SUPPLIER_NAV: { title: string; items: SupplierNavItem[] }[] = [
  {
    title: "פעילות",
    items: [
      { to: "/supplier", label: "בית", icon: Home },
      { to: "/supplier/leads", label: "לידים", icon: Users },
      { to: "/supplier/demand-inbox", label: "ביקושים פתוחים", icon: Inbox },
      { to: "/supplier/offers", label: "הצעות", icon: Briefcase },
    ],
  },
  {
    title: "כספים",
    items: [
      { to: "/supplier/revenue", label: "הכנסות", icon: TrendingUp },
      { to: "/supplier/redemptions", label: "מימושים", icon: Ticket },
      { to: "/supplier/deposits", label: "פיקדונות", icon: Wallet },
      { to: "/supplier/scan", label: "מימוש שובר", icon: TicketCheck },
    ],
  },
  {
    title: "העסק",
    items: [
      { to: "/supplier/profile/edit", label: "פרופיל העסק", icon: PencilLine },
      { to: "/supplier/reviews", label: "ביקורות", icon: Star },
      { to: "/supplier/analytics", label: "נתונים וביצועים", icon: BarChart3 },
    ],
  },
  {
    title: "חשבון ועזרה",
    items: [
      { to: "/supplier/account", label: "חשבון", icon: User },
      { to: "/supplier/plans", label: SHOW_SUPPLIER_PRICING ? "מסלולים ותמחור" : "מצב המנוי", icon: Layers3 },
      { to: "/settings/notifications", label: "התראות", icon: Bell },
      { to: "/support", label: "תמיכה", icon: LifeBuoy },
    ],
  },
];

export const isSupplierNavActive = (pathname: string, to: string) =>
  to === "/supplier" ? pathname === "/supplier" || pathname === "/supplier/" : pathname === to || pathname.startsWith(`${to}/`);
