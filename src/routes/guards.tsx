import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useApp } from "@/store/AppStore";
import { getPreviewRole } from "@/lib/previewMode";
import { isAdminEmail } from "@/lib/auth";
import { setPendingReturnUrl, isSafeReturnUrl } from "@/lib/returnUrl";
import { IS_RESIDENTS_BUILD, IS_SUPPLIERS_BUILD } from "@/config/appMode";
import { isShowcase } from "@/lib/showcase";
import { ErrorState } from "@/components/ds";
import { StartupLoading } from "@/components/StartupLoading";

const roleHome = (role: "resident" | "supplier" | "admin") => {
  // Role homes that don't exist in a single-role build would render the 404
  // screen (e.g. an admin tapping a supplier CTA inside the suppliers app).
  if (IS_SUPPLIERS_BUILD) return role === "supplier" ? "/supplier" : "/";
  if (IS_RESIDENTS_BUILD) return role === "resident" ? "/resident" : "/";
  if (role === "admin") return "/admin";
  return role === "supplier" ? "/supplier" : "/resident";
};


const authRouteFor = (role: "resident" | "supplier"): string => {
  if (IS_RESIDENTS_BUILD) return "/auth/resident";
  if (IS_SUPPLIERS_BUILD) return "/auth/supplier";
  return role === "supplier" ? "/auth/supplier" : "/auth/resident";
};

/** Save the current location so /auth can bounce the user back after signin. */
function useCaptureReturnUrl(active: boolean) {
  const loc = useLocation();
  useEffect(() => {
    if (!active) return;
    const target = `${loc.pathname}${loc.search}${loc.hash}`;
    if (isSafeReturnUrl(target)) setPendingReturnUrl(target);
  }, [active, loc.pathname, loc.search, loc.hash]);
}

export function RequireRole({
  role,
  children,
}: {
  role: "resident" | "supplier";
  children: React.ReactNode;
}) {
  const { user, authReady, identityReady, identityError } = useApp();
  const notSignedIn = authReady && !user && !identityError;
  useCaptureReturnUrl(notSignedIn);
  // Showcase (App Store screenshots) — render demo screens without a session.
  if (isShowcase()) return <>{children}</>;
  if (!authReady) return <StartupLoading />;
  if (identityError) return <ErrorState title="לא הצלחנו לאמת את החשבון" description="בדקו את החיבור ונסו שוב." onRetry={() => window.location.reload()} />;
  if (!user) return <Navigate to={authRouteFor(role)} replace />;
  if (identityReady === false) return <StartupLoading />;
  const previewRole = getPreviewRole();
  if (isAdminEmail(user.email) || user.role === "admin") {
    if (previewRole === role) return <>{children}</>;
    // Single-role app builds have no /admin route — keep admins inside the app.
    if (IS_SUPPLIERS_BUILD || IS_RESIDENTS_BUILD) return <>{children}</>;
    return <Navigate to="/admin" replace />;
  }

  if (user.role !== role) return <Navigate to={roleHome(user.role)} replace />;
  return <>{children}</>;
}

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { user, authReady, identityReady, identityError } = useApp();
  const notSignedIn = authReady && !user && !identityError;
  useCaptureReturnUrl(notSignedIn);
  if (isShowcase()) return <>{children}</>;
  if (!authReady) return <StartupLoading />;
  if (identityError) return <ErrorState title="לא הצלחנו לאמת את החשבון" description="בדקו את החיבור ונסו שוב." onRetry={() => window.location.reload()} />;
  if (!user) return <Navigate to={authRouteFor(location.pathname.startsWith("/supplier") ? "supplier" : "resident")} replace />;
  return <>{children}</>;
}
