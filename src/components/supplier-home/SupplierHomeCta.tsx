import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Link } from "react-router-dom";
import { MotionHover } from "@/components/motion/MotionHover";
import { Reveal } from "@/components/resident-home/Reveal";

function setSupplierIntent() {
  try {
    sessionStorage.setItem("gb_intent", "supplier");
  } catch {
    /* ignore */
  }
}

export function SupplierHomeCta({ signedIn }: { signedIn: boolean }) {
  const { t: tr, dir: localeDir } = useLocale();
  return (
    <section className="px-6 mt-9 lg:mt-16 mb-8 lg:mb-16">
      <Reveal>
        <div
          className="rounded-[28px] p-5 lg:p-10 text-center text-white shadow-[0_18px_40px_-18px_rgba(14,107,90,0.55)]"
          style={{
            background:
              "linear-gradient(160deg, rgba(255,255,255,0.12), rgba(255,255,255,0.04)), linear-gradient(135deg, #31594B 0%, #537463 55%, #263F34 100%)",
          }}
        >
          <h2 className="text-[22px] lg:text-[30px] font-extrabold tracking-tight">
            {tr("מוכנים לקבל לידים?")}
          </h2>
          <p className="mt-2 text-[14px] text-white/90 leading-relaxed max-w-[28ch] mx-auto">
            {signedIn
              ? tr("עברו למרחב הספק — פרסמו הצעה והתחילו לקבל פניות.")
              : tr("ההרשמה חינם. תוך דקות בונים פרופיל ומתחילים לקבל פניות.")}
          </p>
          <div className="mt-5 space-y-2.5 sm:space-y-0 sm:flex sm:justify-center sm:gap-3 sm:max-w-lg sm:mx-auto">
            <MotionHover className="w-full sm:flex-1">
              <Link
                to={signedIn ? "/supplier" : "/auth/supplier?mode=signup"}
                onClick={signedIn ? undefined : setSupplierIntent}
                className="flex h-[52px] items-center justify-center rounded-2xl bg-white text-[#31594B] font-extrabold text-[15px] shadow-[0_8px_20px_-12px_rgba(0,0,0,0.35)]"
              >
                {signedIn ? tr("לאזור הספק") : tr("הצטרף כספק")}
              </Link>
            </MotionHover>
            {!signedIn && (
              <MotionHover className="w-full sm:flex-1">
                <Link
                  to="/auth/supplier?mode=signin"
                  onClick={setSupplierIntent}
                  className="flex h-12 items-center justify-center rounded-2xl border border-white/35 text-white font-bold text-[14px]"
                >
                  {tr("כבר רשום? התחבר")}
                </Link>
              </MotionHover>
            )}
          </div>
        </div>
        <p className="mt-4 text-center text-[12px] text-[#8B93A1]">
          {tr("רשת ספקים מאומתת · לידים מפרויקטים אמיתיים")}
        </p>
      </Reveal>
    </section>
  );
}
