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
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setShow(true), 180);
    return () => window.clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div
      role="status"
      aria-label="טוען"
      className="fixed top-0 inset-x-0 z-[80] pointer-events-none"
    >
      <div className="h-[2px] w-full overflow-hidden">
        <div
          className="h-full"
          style={{
            width: "40%",
            background: "linear-gradient(90deg, transparent, #C9A961, transparent)",
            animation: "gb-route-progress 1.1s ease-in-out infinite",
          }}
        />
      </div>
      <style>{`
        @keyframes gb-route-progress {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(350%); }
        }
      `}</style>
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
  // Heroes paint via LQIP — splash only waits for session check.
  return <SplashScreen ready={authReady} minDurationMs={320} />;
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
