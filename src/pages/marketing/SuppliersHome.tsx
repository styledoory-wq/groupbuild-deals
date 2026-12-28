import { useLandingArtworkReady } from "@/hooks/useLandingArtworkReady";
import { StartupLoading } from "@/components/StartupLoading";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Link } from "react-router-dom";
import { Seo } from "@/components/seo/Seo";
import { useApp } from "@/store/AppStore";
import { LandingSafeTop } from "@/components/marketing/LandingSafeTop";
import { SupplierHomeHero } from "@/components/supplier-home/SupplierHomeHero";
import { SupplierWhatIsSection } from "@/components/supplier-home/SupplierWhatIsSection";
import { SupplierHowItWorksSection } from "@/components/supplier-home/SupplierHowItWorksSection";
import { SupplierBenefitsSection } from "@/components/supplier-home/SupplierBenefitsSection";
import { SupplierHomeCta } from "@/components/supplier-home/SupplierHomeCta";

/**
 * Suppliers opening experience — same visual language as ResidentsHome,
 * with supplier-specific value props and CTAs (no resident search).
 */
export default function SuppliersHome() {
  const { t: tr, dir: localeDir } = useLocale();
  const { user } = useApp();
  const signedIn = !!user && user.role === "supplier";

  const artworkReady = useLandingArtworkReady("supplier");
  if (!artworkReady) return <StartupLoading />;

  return (
    <div
      dir={localeDir}
      className="min-h-[100dvh] w-full flex justify-center text-[#0B1220] overflow-x-hidden"
      style={{ background: "var(--page-bg)" }}
    >
      <Seo
        title="GroupBuild לספקים — לידים חמים מפרויקטים אמיתיים"
        description="הצטרפו לרשת הספקים של GroupBuild וקבלו פניות מדיירים וועדי בית שמתאגדים לקנייה קבוצתית."
        path="/suppliers"
      />

      <LandingSafeTop />

      <div
        className="relative w-full max-w-screen-sm md:max-w-3xl lg:max-w-6xl flex flex-col"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 28px)" }}
      >
        <SupplierHomeHero signedIn={signedIn} />
        <SupplierWhatIsSection />
        <SupplierHowItWorksSection />
        <section className="px-5 mt-8 lg:mt-12" aria-labelledby="supplier-tools-title">
          <h2 id="supplier-tools-title" className="text-[22px] font-bold mb-3 text-[var(--text-primary)]">{tr("מרחב עסקי שנותן יותר")}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { title: "דף העסק שלכם", description: "הציגו את התמחות העסק, העבודות ואזורי הפעילות שלכם.", path: "/supplier/profile/edit", action: "ניהול דף העסק" },
              { title: "הצעות וכלי שיווק", description: "פרסמו הצעות אישיות וקבוצתיות ונהלו אותן במקום אחד.", path: "/supplier/offers", action: "ניהול הצעות" },
              { title: "פניות ולקוחות", description: "עקבו אחר פניות והתקדמות מול לקוחות.", path: "/supplier/leads", action: "למרכז הפניות" },
            ].map(tool => (
              <article key={tool.path} className="gb-premium-surface rounded-2xl p-4 flex flex-col gap-2">
                <h3 className="font-bold text-[16px]">{tr(tool.title)}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed flex-1">{tr(tool.description)}</p>
                {signedIn && <Link to={tool.path} className="min-h-11 inline-flex items-center text-sm font-bold text-[var(--brand-primary)]">{tr(tool.action)}</Link>}
              </article>
            ))}
          </div>
        </section>
        <SupplierBenefitsSection />
        <SupplierHomeCta signedIn={signedIn} />
      </div>
    </div>
  );
}
