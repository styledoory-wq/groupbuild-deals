import { LocaleProvider, useLocale } from "@/lib/i18n/LocaleProvider";
import { Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { lazy } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider, useApp } from "@/store/AppStore";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { StartupLoading } from "@/components/StartupLoading";
import { preloadRoleRoutes } from "@/lib/routePreload";
import { prefetchResidentTabs } from "@/lib/prefetchTabs";
import { TermsAcceptanceGate } from "./components/terms/TermsAcceptanceGate";
import { PreviewModeBanner } from "./components/PreviewModeBanner";
import { GuestGateProvider } from "./hooks/useGuestGate";
import { ConfirmDialogProvider } from "@/components/ui/confirm-dialog";
import { ReferenceFrame } from "@/components/layout/ReferenceFrame";
import { watchWebBuildUpdates } from "@/lib/webBuildUpdate";

import { publicRoutes } from "@/routes/PublicRoutes";
import { residentRoutes } from "@/routes/ResidentRoutes";
import { supplierRoutes } from "@/routes/SupplierRoutes";
import { adminRoutes } from "@/routes/AdminRoutes";
import {
  includesAdminRoutes,
  includesResidentRoutes,
  includesSupplierRoutes,
} from "@/config/appMode";

const NotFound = lazy(() => import("./pages/NotFound.tsx"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      retry: 1,
    },
  },
});

const PreloadImportantRoutes = () => {
  const { user, authReady } = useApp();
  const { pathname } = useLocation();
  const role = user?.role;
  const workspace = pathname.startsWith("/resident") ? "resident" : pathname.startsWith("/supplier") ? "supplier" : pathname.startsWith("/admin") ? "admin" : null;
  useEffect(() => {
    if (!authReady || !workspace) return;
    // No bulk downloads on landing/login pages or metered/slow connections.
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? "")) return;
    let cancelled = false;
    let idleId: number | undefined;
    const warm = () => {
      if (cancelled) return;
      if (workspace === "resident" && includesResidentRoutes) {
        void prefetchResidentTabs(() => cancelled);
      }
      if (role === workspace) void preloadRoleRoutes(role, () => cancelled);
    };
    // Allow first paint and foreground fetches to settle before warming anything.
    const timer = window.setTimeout(() => {
      if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(warm, { timeout: 2500 });
      else warm();
    }, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (idleId !== undefined) window.cancelIdleCallback?.(idleId);
    };
  }, [authReady, role, workspace]);
  return null;
};

const LocalizedSonner = () => { const { dir } = useLocale(); return <Sonner position="top-center" dir={dir} />; };

const WebBuildUpdateMonitor = () => {
  useEffect(() => watchWebBuildUpdates(), []);
  return null;
};

const App = () => (
  <LocaleProvider>
  <QueryClientProvider client={queryClient}>
    <AppProvider>
      <TooltipProvider>
        <Toaster />
        <LocalizedSonner />
        <WebBuildUpdateMonitor />
        <HelmetProvider>
          <BrowserRouter>
            <ReferenceFrame>
            <ConfirmDialogProvider>
              <PreviewModeBanner />
              <PreloadImportantRoutes />
              <TermsAcceptanceGate>
                <GuestGateProvider>
                  <Suspense fallback={<StartupLoading />}>
                    <RouteTransition>
                      <Routes>
                        {publicRoutes}
                        {includesResidentRoutes && residentRoutes}
                        {includesSupplierRoutes && supplierRoutes}
                        {includesAdminRoutes && adminRoutes}
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </RouteTransition>
                  </Suspense>
                </GuestGateProvider>
              </TermsAcceptanceGate>
            </ConfirmDialogProvider>
            </ReferenceFrame>
          </BrowserRouter>

        </HelmetProvider>
      </TooltipProvider>
    </AppProvider>
  </QueryClientProvider>
  </LocaleProvider>
);

export default App;
