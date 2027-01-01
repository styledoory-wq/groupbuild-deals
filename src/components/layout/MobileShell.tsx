import { useLocale } from "@/lib/i18n/LocaleProvider";
import { ReactNode, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { IS_SUPPLIERS_BUILD } from "@/config/appMode";


import { useApp } from "@/store/AppStore";


/**
 * Adaptive shell.
 *
 * Renders `children` EXACTLY ONCE and switches chrome (header, padding,
 * container width) via responsive Tailwind classes. Rendering children twice
 * caused duplicate <h1>, duplicate analytics events, and 2× data fetching.
 *
 * MOBILE (<lg): full-bleed column capped at --app-max-w, safe-area padding,
 * BottomNav floats over content.
 *
 * DESKTOP (≥lg): fixed top header + 1200px content area, padded around a
 * right-anchored 248px sidebar (rendered by BottomNav).
 */
export function MobileShell({ children, className }: { children: ReactNode; className?: string }) {
  const { t: tr, dir: localeDir } = useLocale();
  const { user } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [headerQuery, setHeaderQuery] = useState("");
  const searchPath = IS_SUPPLIERS_BUILD ? "/search" : "/resident/search";
  // Supplier screens drop the resident catalog search and point alerts at their own settings.
  const supplierWorkspace = user?.role === "supplier" && (pathname === "/supplier" || pathname.startsWith("/supplier/") || pathname === "/settings/notifications" || pathname === "/support");

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = headerQuery.trim();
    if (!term) return;
    navigate(`${searchPath}?q=${encodeURIComponent(term)}`);
  };

  return (
    <div
      className="gb-app-shell min-h-screen min-h-[100dvh] relative"
      style={{ overscrollBehavior: "none", backgroundColor: "var(--page-bg)" }}
    >
      {/* Desktop top header — sits to the LEFT of the right sidebar (248px).
          For guests we render a minimal header (logo + sign-in) instead of the personal chrome. */}
      {user ? (
        <header
          dir={localeDir}
          className={cn("hidden lg:flex fixed top-0 left-0 h-14 bg-card border-b border-[#DED7CC] z-[70] items-center px-6 gap-6", supplierWorkspace && "sp-desktop-top")}
          style={{ insetInlineStart: 248 }}
        >
          {supplierWorkspace ? <div className="flex-1" /> : <form className="flex-1 max-w-xl" role="search" onSubmit={submitSearch}>
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280] pointer-events-none" />
              <input
                type="search"
                dir={localeDir}
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                enterKeyHint="search"
                aria-label={tr("חיפוש באתר")}
                placeholder={tr("חיפוש...")}
                className="[&::-webkit-search-cancel-button]:appearance-none w-full h-9 rounded-full bg-[#F3EFE8] border border-transparent pr-9 pl-4 text-[13px] text-[#1F2937] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#31594B] focus:bg-white transition"
              />
            </div>
            <button type="submit" className="sr-only">{tr("חפש")}</button>
          </form>}
          <div className="flex items-center gap-3">
            <Link
              to={supplierWorkspace ? "/settings/notifications" : "/resident/notifications"}
              className="h-11 w-11 rounded-full hover:bg-[#F3EFE8] flex items-center justify-center text-[#1F2937]"
              aria-label={tr("התראות")}
            >
              <Bell className="h-[18px] w-[18px]" />
            </Link>

            <div className="h-9 w-9 rounded-full bg-[#31594B] text-white flex items-center justify-center text-[12px] font-bold">
              {(user?.name ?? "?").slice(0, 1)}
            </div>
          </div>
        </header>
      ) : (
        <header
          dir={localeDir}
          className="hidden lg:flex fixed top-0 left-0 right-0 h-14 bg-card border-b border-[#DED7CC] z-[70] items-center px-6 gap-6"
        >
          <Link to="/" className="font-extrabold text-[#31594B] text-[16px] tracking-tight">GroupBuild</Link>
          <div className="flex-1" />
          <Link
            to="/auth/resident?mode=signin"
            className="text-[#31594B] font-semibold text-[13px] border border-[#31594B]/25 px-4 py-1.5 rounded-full hover:bg-[#31594B]/5 transition-colors"
          >
            {tr("התחברות")}
          </Link>
        </header>
      )}

      {/* Single content container — mobile styling by default, desktop overrides via lg: */}
      <main
        dir={localeDir}
        className={cn(
          // Mobile
          "flex justify-center min-h-screen min-h-[100dvh] overflow-x-hidden",
          // Desktop resets: no flex-center, pad below fixed header
          "lg:block lg:pt-14 lg:overflow-visible",
        )}
      >
        <div
          className={cn(
            // Mobile column
            "gb-app-shell__content w-full max-w-[var(--app-max-w)] min-h-screen min-h-[100dvh] relative z-10 overflow-x-hidden",
            "pt-[env(safe-area-inset-top)]",
            "pb-[calc(env(safe-area-inset-bottom)+var(--dock-height)+20px)]",
            // Desktop overrides
            "lg:max-w-[1200px] lg:mx-auto lg:px-6 lg:py-6 lg:min-h-0 lg:overflow-visible lg:pt-0 lg:pb-0",
            className,
          )}
        >
          {children}
        </div>
      </main>

    </div>
  );
}
