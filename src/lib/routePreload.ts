import type { Role } from "@/types";
import { includesAdminRoutes, includesResidentRoutes, includesSupplierRoutes } from "@/config/appMode";

type PreloadFn = () => Promise<unknown>;

// Inline literal checks (not the imported flags) so Rollup can statically drop
// the `import()` calls of route groups that this build does not ship.
const MODE = import.meta.env.VITE_APP_MODE;
const WANTS_RESIDENT = MODE !== "suppliers";
const WANTS_SUPPLIER = MODE !== "residents";
const WANTS_ADMIN = MODE !== "residents" && MODE !== "suppliers";

const routePreloads: Record<string, PreloadFn> = {
  ...(WANTS_RESIDENT
    ? {
        // Warm common workspace chunks on navigation intent or after the first paint.
        "/": () => Promise.resolve(),
        "/home": () => Promise.resolve(),
        "/categories": () => import("@/pages/resident/CategoriesList"),
        "/search": () => import("@/pages/resident/Search"),
        "/deals": () => import("@/pages/resident/DealsList"),
        "/resident": () => import("@/pages/resident/ResidentDashboard"),
        "/resident/deals": () => import("@/pages/resident/DealsList"),
        "/resident/search": () => import("@/pages/resident/Search"),
        "/resident/my-offers": () => import("@/pages/resident/MyOffers"),
        "/resident/profile": () => import("@/pages/resident/ResidentProfile"),
        "/resident/categories": () => import("@/pages/resident/CategoriesList"),
        "/resident/categories/stages": () => import("@/pages/resident/CategoryStages"),
        "/resident/projects": () => import("@/pages/resident/ProjectsList"),
        "/resident/deposits": () => import("@/pages/resident/MyDeposits"),
        "/resident/project-management": () => import("@/pages/resident/ProjectManagement"),
        "/resident/documents": () => import("@/pages/resident/MyDocuments"),
        "/resident/my-vouchers": () => import("@/pages/resident/MyVouchers"),
        "/resident/notifications": () => import("@/pages/resident/Notifications"),
      }
    : {}),

  ...(WANTS_SUPPLIER
    ? {
        "/supplier": () => import("@/pages/supplier/SupplierDashboard"),
        "/supplier/offers": () => import("@/pages/supplier/SupplierOffers"),
        "/supplier/scan": () => import("@/pages/supplier/SupplierScan"),
        "/supplier/redemptions": () => import("@/pages/supplier/SupplierRedemptions"),
        "/supplier/leads": () => import("@/pages/supplier/SupplierLeads"),
        "/supplier/revenue": () => import("@/pages/supplier/SupplierRevenue"),
        "/supplier/account": () => import("@/pages/supplier/SupplierAccount"),
        "/supplier/reviews": () => import("@/pages/supplier/SupplierReviews"),
      }
    : {}),

  ...(WANTS_ADMIN
    ? {
        "/admin": () => import("@/pages/admin/AdminDashboard"),
        "/admin/projects": () => import("@/pages/admin/AdminProjects"),
        "/admin/suppliers": () => import("@/pages/admin/AdminDbSuppliers"),
        "/admin/deals": () => import("@/pages/admin/AdminDeals"),
        "/admin/stats": () => import("@/pages/admin/AdminStats"),
      }
    : {}),
};


const roleRoutes: Record<Role, string[]> = {
  resident: [
    "/resident",
    "/resident/deals",
    "/resident/search",
    "/resident/my-offers",
    "/resident/profile",
    "/resident/categories",
    "/resident/project-management",
    "/resident/documents",
  ],
  supplier: [
    "/supplier",
    "/supplier/offers",
    "/supplier/leads",
    "/supplier/revenue",
    "/supplier/account",
    "/supplier/scan",
    "/supplier/redemptions",
  ],
  admin: ["/admin", "/admin/projects", "/admin/suppliers", "/admin/deals", "/admin/stats"],
};

const warmed = new Map<string, Promise<unknown>>();

function warm(key: string): Promise<unknown> {
  const existing = warmed.get(key);
  if (existing) return existing;
  const pending = routePreloads[key]().catch(() => { warmed.delete(key); });
  warmed.set(key, pending);
  return pending;
}

export function preloadRoute(to: string): Promise<unknown> | undefined {
  // Skip routes not bundled into the current build.
  if (to.startsWith("/admin") && !includesAdminRoutes) return;
  if (to.startsWith("/supplier") && !includesSupplierRoutes) return;
  if (to.startsWith("/resident") && !includesResidentRoutes) return;

  const exact = routePreloads[to];
  if (exact) {
    return warm(to);
  }

  const prefix = Object.keys(routePreloads)
    .filter((route) => route !== "/" && to.startsWith(`${route}/`))
    .sort((a, b) => b.length - a.length)[0];

  if (prefix) {
    return warm(prefix);
  }
}

export async function preloadRoleRoutes(role: Role, cancelled: () => boolean = () => false) {
  // Sequential imports avoid parsing multiple heavy modules during a foreground tap.
  for (const route of roleRoutes[role]) {
    if (cancelled()) break;
    await preloadRoute(route);
    await new Promise(resolve => setTimeout(resolve, 80));
  }
}
