import { memo } from "react";
import {
  Home,
  Tag,
  User,
  Briefcase,
  Users,
  ShieldCheck,
  TrendingUp,
  LayoutGrid,
  ClipboardList,
  CreditCard,
  type LucideIcon,
} from "lucide-react";
import { DesktopSidebar } from "./DesktopSidebar";
import { useAdminAttention } from "@/hooks/useAdminAttention";
import { useApp } from "@/store/AppStore";
import { GuestBottomNav } from "./GuestBottomNav";
import { PremiumFloatingNav, type PremiumNavItem } from "@/components/premium";
import type { Role } from "@/types";

/** Related screens that keep a supplier tab highlighted. */
const SUPPLIER_TAB_ALIASES: Record<string, string[]> = {
  "/supplier/leads": ["/supplier/demand-inbox"],
  "/supplier/revenue": ["/supplier/redemptions", "/supplier/deposits"],
  "/supplier/account": ["/supplier/profile", "/supplier/analytics", "/supplier/reviews"],
};

const items: Record<Role, { to: string; label: string; icon: LucideIcon; badgeKey?: "suppliers" | "deals" | "leads" | "total" }[]> = {
  resident: [
    { to: "/resident", label: "בית", icon: Home },
    { to: "/resident/categories", label: "תחומים", icon: LayoutGrid },
    { to: "/resident/deals", label: "עסקאות", icon: Tag },
    { to: "/resident/project-management", label: "הפרויקט שלי", icon: ClipboardList },
    { to: "/resident/profile", label: "פרופיל", icon: User },
  ],
  supplier: [
    { to: "/supplier", label: "בית", icon: Home },
    { to: "/supplier/leads", label: "לידים", icon: Users },
    { to: "/supplier/offers", label: "הצעות", icon: Briefcase },
    { to: "/supplier/revenue", label: "הכנסות", icon: TrendingUp },
    { to: "/supplier/account", label: "חשבון", icon: User },
  ],
  admin: [
    { to: "/admin", label: "בית", icon: Home, badgeKey: "total" },
    { to: "/admin/suppliers", label: "ספקים", icon: ShieldCheck, badgeKey: "suppliers" },
    { to: "/admin/deals", label: "הצעות", icon: Tag, badgeKey: "deals" },
    { to: "/admin/leads", label: "לידים", icon: Users, badgeKey: "leads" },
    { to: "/admin/payments", label: "תשלומים", icon: CreditCard },
  ],
};

function BottomNavImpl({ role }: { role: Role }) {
  const { user, authReady } = useApp();
  const { data: attention } = useAdminAttention();

  if (role === "resident" && authReady && !user) {
    return <GuestBottomNav />;
  }

  const badgeFor = (key?: "suppliers" | "deals" | "leads" | "total"): number => {
    if (role !== "admin" || !attention || !key) return 0;
    if (key === "suppliers") return attention.pendingSuppliers;
    if (key === "deals") return attention.dealsNoImage;
    if (key === "leads") return attention.openLeads;
    return attention.total;
  };

  const navItems: PremiumNavItem[] = items[role].map(({ to, label, icon, badgeKey }) => ({
    to,
    label,
    icon,
    badge: badgeFor(badgeKey) || undefined,
    match:
      to === "/resident/categories"
        ? (p: string) => p.startsWith("/resident/search") || p === to || p.startsWith(`${to}/`)
        : to === `/${role}`
        ? (p: string) => p === to || p === `${to}/`
        : (p: string) => [to, ...(SUPPLIER_TAB_ALIASES[to] ?? [])].some((base) => p === base || p.startsWith(`${base}/`)),
  }));

  return (
    <>
      <DesktopSidebar role={role} />
      <PremiumFloatingNav items={navItems} residentDock={role === "resident"} supplierDock={role === "supplier"} />
    </>
  );
}

export const BottomNav = memo(BottomNavImpl);
