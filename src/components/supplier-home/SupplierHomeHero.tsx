import { Link } from "react-router-dom";
import { UserCircle2, BriefcaseBusiness } from "lucide-react";
import { HeroBrandLockup } from "@/components/marketing/HeroBrandLockup";

function setSupplierIntent() {
  try { sessionStorage.setItem("gb_intent", "supplier"); } catch { /* unavailable storage */ }
}
export function SupplierHomeHero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="gb-entry-hero gb-entry-hero--supplier" dir="rtl">
      <img className="gb-entry-hero__image" src="/assets/catalog-approved/business-floating.webp" alt="" width={640} height={640} {...{fetchpriority: "high"}} decoding="async" />
      <div className="gb-entry-hero__main">
        <header className="flex items-center justify-between gap-3 mb-10">
          <HeroBrandLockup />
          <Link to={signedIn ? "/supplier" : "/auth/supplier?mode=signin"} onClick={signedIn ? undefined : setSupplierIntent} className="gb-premium-surface inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-secondary font-bold text-[13px] shrink-0"><UserCircle2 className="h-4 w-4" />{signedIn ? "אזור הספק" : "התחברות"}</Link>
        </header>
        <div className="gb-entry-hero__headline">
          <span className="gb-entry-hero__eyebrow">GroupBuild לעסקים</span>
          <h1>לידים איכותיים<br /><span>מפרויקטים אמיתיים</span></h1>
          <p>חיבור לדיירים, ועדי בתים ופרויקטים בתחום הבנייה והשיפוצים. הציגו עבודות, נהלו פניות ופרסמו הצעות במקום אחד.</p>
        </div>
        <div className="mt-7 flex flex-col sm:flex-row gap-3 items-start">
          <Link to={signedIn ? "/supplier" : "/auth/supplier?mode=signup"} onClick={signedIn ? undefined : setSupplierIntent} className="gb-gold-surface inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 py-3 font-extrabold text-[15px]"><BriefcaseBusiness className="h-5 w-5" />{signedIn ? "כניסה למרחב הספק" : "הצטרף כספק"}</Link>
          {!signedIn && <Link to="/auth/supplier?mode=signin" onClick={setSupplierIntent} className="inline-flex min-h-12 items-center text-white font-semibold text-[14px] px-4">כבר רשום? התחבר</Link>}
        </div>
      </div>
    </section>
  );
}
