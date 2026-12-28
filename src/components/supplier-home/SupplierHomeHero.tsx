import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Link } from "react-router-dom";
import { BriefcaseBusiness } from "lucide-react";
import { LandingArtwork } from "@/components/marketing/LandingArtwork";
import { LandingPhotoHeader } from "@/components/marketing/LandingPhotoHeader";
import "@/styles/landing-photo.css";

function setSupplierIntent() {
  try { sessionStorage.setItem("gb_intent", "supplier"); } catch { /* unavailable storage */ }
}
export function SupplierHomeHero({ signedIn }: { signedIn: boolean }) {
  const { t: tr, dir: localeDir } = useLocale();
  return (
    <section className="gb-photo-landing gb-photo-landing--business" dir={localeDir}>
      <div className="gb-photo-scene">
        <LandingArtwork className="gb-photo-backdrop" src="/marketing/supplier-hero-bg.jpg" alt="" width={1280} height={853} fetchPriority="high" decoding="async" />
        <div className="gb-photo-models" aria-hidden="true"><LandingArtwork className="gb-photo-model gb-photo-model--business" src="/assets/catalog-approved/business-floating.webp" fetchPriority="high" alt="" width="480" height="480" /></div>
        <LandingPhotoHeader signedIn={signedIn} role="supplier" onIntent={setSupplierIntent} />
      </div>
      <div className="gb-photo-intro">
        <p className="gb-photo-role">{tr("GroupBuild לעסקים")}</p>
        <h1>{tr("יותר פרויקטים.")}<br /><span>{tr("יותר הזדמנויות.")}</span></h1>
        <p>{tr("הציגו את העסק, קבלו פניות מלקוחות ופרסמו הצעות אישיות וקבוצתיות.")}</p>
        <div className="gb-photo-business-actions">
          <Link to={signedIn ? "/supplier" : "/auth/supplier?mode=signup"} onClick={signedIn ? undefined : setSupplierIntent} className="gb-photo-auth"><BriefcaseBusiness size={18} />{signedIn ? tr("כניסה למרחב הספק") : tr("הצטרפות לעסקים")}</Link>
          {!signedIn && <Link to="/auth/supplier?mode=signin" onClick={setSupplierIntent} className="gb-photo-secondary">{tr("כבר רשומים? התחברות")}</Link>}
        </div>
      </div>
    </section>
  );
}
