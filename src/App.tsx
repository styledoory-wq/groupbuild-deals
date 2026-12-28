import { LocaleProvider, useLocale } from "@/lib/i18n/LocaleProvider";
import { Suspense, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { lazy } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider, useApp } from "@/store/AppStore";
import { RouteTransition } from "@/components/layout/RouteTransition";
import { SplashScreen } from "@/components/SplashScreen";
import { preloadRoleRoutes } from "@/lib/routePreload";
import { prefetchResidentTabs } from "@/lib/prefetchTabs";
import { TermsAcceptanceGate } from "./components/terms/TermsAcceptanceGate";
import { PreviewModeBanner } from "./components/PreviewModeBanner";
import { GuestGateProvider } from "./hooks/useGuestGate";
import { ConfirmDialogProvider } from "@/components/ui/confirm-dialog";
import { ReferenceFrame } from "@/components/layout/ReferenceFrame";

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

const SuspenseFallback = () => {
  const { t } = useLocale();
  return (
    <div role="status" aria-live="polite" className="min-h-[100dvh] flex flex-col items-center justify-center gap-3 bg-[var(--page-bg,#F7F5F0)] text-[#153e30]">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#dce4db] border-t-[#31594b]" aria-hidden="true"/>
      <span className="text-sm font-medium">{t("טוען…")}</span>
    </div>
  );
};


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

const AppSplash = () => {
  const { authReady } = useApp();
  const { pathname } = useLocation();
  // Public pages don't require authentication to display their content.
  if (["/", "/home", "/residents", "/suppliers"].includes(pathname.replace(/\/$/, "") || "/")) return null;
  return <SplashScreen ready={authReady} minDurationMs={0} />;
};

const LocalizedSonner = () => { const { dir } = useLocale(); return <Sonner position="top-center" dir={dir} />; };

const App = () => (
  <LocaleProvider>
  <QueryClientProvider client={queryClient}>
    <AppProvider>
      <TooltipProvider>
        <Toaster />
        <LocalizedSonner />
        <HelmetProvider>
          <BrowserRouter>
            <ReferenceFrame>
            <ConfirmDialogProvider>
              <AppSplash />
              <PreviewModeBanner />
              <PreloadImportantRoutes />
              <TermsAcceptanceGate>
                <GuestGateProvider>
                  <Suspense fallback={<SuspenseFallback />}>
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
