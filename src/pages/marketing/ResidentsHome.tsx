import { advertisedDiscountLabel, getAdvertisedDiscount } from "@/lib/advertisedDiscount";
import { useLandingArtworkReady } from "@/hooks/useLandingArtworkReady";
import { StartupLoading } from "@/components/StartupLoading";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ChevronLeft, Sparkles, Tag } from "lucide-react";
import { Seo } from "@/components/seo/Seo";
import { useApp } from "@/store/AppStore";
import { usePublicDeals, type PublicDeal } from "@/hooks/usePublicDeals";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/ui/PullToRefreshIndicator";
import { HomeDealSkeletonList } from "@/components/ui/HomeDealSkeleton";
import { LandingSafeTop } from "@/components/marketing/LandingSafeTop";
import { ResidentMotionProvider } from "@/components/resident-home/ResidentMotion";
import { ResidentHomeHero } from "@/components/resident-home/ResidentHomeHero";
import { WhatIsSection } from "@/components/resident-home/WhatIsSection";
import { HowItWorksSection } from "@/components/resident-home/HowItWorksSection";
import { BenefitsSection } from "@/components/resident-home/BenefitsSection";
import { ResidentHomeCta } from "@/components/resident-home/ResidentHomeCta";
import { Reveal } from "@/components/resident-home/Reveal";
import { cn } from "@/lib/utils";
import { BottomNav } from "@/components/layout/BottomNav";
import { IS_WEB_BUILD } from "@/config/appMode";

/**
 * Residents Home — premium discovery entry point at "/".
 * Hero + search first; scroll-reveal marketing sections; live featured deals.
 * Guests and signed-in residents share this screen.
 */
export default function ResidentsHome() {
  const { t: tr, dir: localeDir } = useLocale();
  const { user } = useApp();
  const signedIn = user?.role === "resident";
  const { data: deals, isLoading, isError, refetch } = usePublicDeals(4);
  const qc = useQueryClient();
  const ptr = usePullToRefresh(async () => {
    await Promise.all([refetch(), qc.invalidateQueries({ queryKey: ["public-deals"] })]);
  });

  const artworkReady = useLandingArtworkReady("resident");
  if (!artworkReady) return <StartupLoading />;

  return (
    <div
      dir={localeDir}
      className="min-h-[100dvh] w-full flex justify-center text-[#0B1220] overflow-x-hidden"
      style={{ background: "var(--page-bg)" }}
    >
      <Seo
        title="GroupBuild — כוח קנייה קבוצתי לדיירים"
        description="התאגדות דיירים לרכישה קבוצתית — חיפוש ספקים, הצעות משתלמות וחיסכון בבית ובבניין."
        path="/residents"
      />
      <PullToRefreshIndicator {...ptr} />

      <LandingSafeTop />

      <div
        className="relative w-full max-w-[1200px] flex flex-col"
        style={{ paddingBottom: IS_WEB_BUILD ? "calc(env(safe-area-inset-bottom) + 24px)" : "calc(env(safe-area-inset-bottom) + var(--dock-height) + 24px)" }}
      >
        <ResidentMotionProvider>
          <ResidentHomeHero signedIn={signedIn} />
          <WhatIsSection />
          <HowItWorksSection />
        </ResidentMotionProvider>
        <BenefitsSection />
        <ResidentHomeCta signedIn={signedIn} />

        {/* Featured deals — real data */}
        <Reveal className="px-4 mt-7 pb-4">
          <div className="flex justify-between items-end mb-4">
            <h2 className="text-lg font-bold text-[#0B1220]">{tr("מבצעים לחברי הקהילה")}</h2>
            {deals && deals.length > 0 && (
              <Link
                to="/deals"
                className="text-[#31594B] text-[11px] font-bold uppercase tracking-wider flex items-center gap-0.5"
              >
                {tr("צפה בהכל")}
                <ChevronLeft className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {isLoading && <HomeDealSkeletonList count={2} />}
          {!isLoading && isError && <DealsErrorState />}
          {!isLoading && !isError && (!deals || deals.length === 0) && <DealsEmptyState />}
          {!isLoading && !isError && deals && deals.length > 0 && (
            <div className="space-y-3">
              {deals.map((d) => (
                <DealCard key={d.id} deal={d} />
              ))}
            </div>
          )}
        </Reveal>
        <div className="px-5 pb-8 text-center"><Link to="/guides/index.html" className="text-sm font-semibold underline text-[#31594B]">{tr("מדריכי בנייה ושיפוצים של GroupBuild")}</Link></div>
      </div>
      {!IS_WEB_BUILD && <BottomNav role="resident" />}
    </div>
  );
}

function DealCard({ deal }: { deal: PublicDeal }) {
  const { t: tr } = useLocale();
  const region = deal.service_areas?.[0];
  const discount = advertisedDiscountLabel(deal, tr);
  const conditional = getAdvertisedDiscount(deal)?.conditional;
  return (
    <Link
      to={`/deals/${deal.id}`}
      className="block gb-premium-surface rounded-2xl overflow-hidden"
    >
      <div
        className={cn(
          "h-40 relative bg-cover bg-center",
          !deal.cover_image_url && "bg-gradient-to-br from-[#E8EFEB] via-[#D8E7DF] to-[#C8DDCF]",
        )}
        style={deal.cover_image_url ? { backgroundImage: `url("${deal.cover_image_url}")` } : undefined}
      >
        {discount && (
          <div className="absolute top-3 end-3 bg-[#F5E5B9] text-[#173C30] border border-[#D9C78F] text-[13px] font-extrabold px-3 py-1.5 rounded-full shadow-sm">
            {discount}
          </div>
        )}
        {region && (
          <div className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-sm text-[#31594B] text-[10.5px] font-semibold px-2.5 py-1 rounded-md">
            {region}
          </div>
        )}
      </div>
      <div className="p-4 flex justify-between items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-[#173C30] line-clamp-2 text-[14.5px]">{deal.title}</h3>
          <p className="text-xs text-stone-500 mt-0.5 truncate">{deal.supplier.business_name}</p>
          {conditional && discount && <p className="text-[11px] text-[#52695A] mt-1">{tr("בהתאם לכמות המצטרפים")}</p>}
        </div>
        <div className="text-[#143D30] bg-[#143D30]/10 px-2 py-2 rounded-xl shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold">
          {tr("לפרטים")}<ChevronLeft className="h-4 w-4 rtl:rotate-0 ltr:rotate-180" />
        </div>
      </div>
    </Link>
  );
}

function DealsEmptyState() {
  return (
    <div className="gb-premium-surface rounded-2xl p-8 text-center">
      <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-[#31594B]/10 text-[#31594B] mb-3">
        <Sparkles className="h-6 w-6" />
      </div>
      <h3 className="font-bold text-[#0B1220] text-[15px] mb-1">אין דילים פעילים כרגע</h3>
      <p className="text-[12.5px] text-stone-500 leading-relaxed max-w-xs mx-auto mb-4">
        אנחנו מוסיפים דילים קבוצתיים חדשים כל הזמן. בינתיים אפשר לעיין בקטגוריות ובספקים שלנו.
      </p>
      <Link
        to="/categories"
        className="inline-flex items-center gap-1.5 bg-[#31594B] text-white font-bold text-[12.5px] px-5 py-2 rounded-xl hover:opacity-95"
      >
        עיינו בקטגוריות
        <ChevronLeft className="h-4 w-4" />
      </Link>
    </div>
  );
}

function DealsErrorState() {
  return (
    <div className="gb-premium-surface rounded-2xl p-6 text-center">
      <div className="inline-flex items-center justify-center h-10 w-10 rounded-xl bg-stone-100 text-stone-500 mb-2">
        <Tag className="h-5 w-5" />
      </div>
      <p className="text-[13px] text-stone-600 font-semibold">לא הצלחנו לטעון את הדילים</p>
      <p className="text-[11.5px] text-stone-400 mt-1">נסו לרענן את המסך.</p>
    </div>
  );
}
