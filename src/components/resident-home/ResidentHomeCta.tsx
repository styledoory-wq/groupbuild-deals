import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Link } from "react-router-dom";
import { MotionHover } from "@/components/motion/MotionHover";
import { Reveal } from "./Reveal";

function setResidentIntent() {
  try {
    sessionStorage.setItem("gb_intent", "resident");
  } catch {
    /* ignore */
  }
}

export function ResidentHomeCta({ signedIn }: { signedIn: boolean }) {
  const { t: tr, dir: localeDir } = useLocale();
  return (
    <section className="px-4 mt-6">
      <Reveal>
        <div
          className="gb-premium-cta rounded-[24px] p-5 text-center text-white"
          style={{
            background:
              "linear-gradient(160deg, rgba(255,255,255,0.12), rgba(255,255,255,0.04)), linear-gradient(135deg, #31594B 0%, #537463 55%, #263F34 100%)",
          }}
        >
          <h2 className="text-[22px] font-extrabold tracking-tight">
            {tr("מוכנים להתחיל לחסוך?")}
          </h2>
          <p className="mt-2 text-[14px] text-white/90 leading-relaxed max-w-[28ch] mx-auto">
            {signedIn
              ? tr("עברו לאזור האישי או מצאו את הקבוצה של הפרויקט שלכם.")
              : tr("הירשמו כדייר או מצאו את הקבוצה של הפרויקט שלכם.")}
          </p>
          <div className="mt-5 space-y-2.5">
            <MotionHover className="w-full">
              <Link
                to={signedIn ? "/resident" : "/auth/resident?mode=signup"}
                onClick={signedIn ? undefined : setResidentIntent}
                className="flex h-[52px] items-center justify-center rounded-2xl bg-white text-[#31594B] font-extrabold text-[15px] shadow-[0_8px_20px_-12px_rgba(0,0,0,0.35)]"
              >
                {signedIn ? tr("לאזור האישי") : tr("הירשם / התחבר כדייר")}
              </Link>
            </MotionHover>
            <MotionHover className="w-full">
              <Link
                to={signedIn ? "/resident/projects" : "/auth/resident?mode=signin"}
                onClick={signedIn ? undefined : setResidentIntent}
                className="flex h-12 items-center justify-center rounded-2xl border border-white/35 text-white font-bold text-[14px]"
              >
                {tr("מצא את הקבוצה שלך")}
              </Link>
            </MotionHover>
          </div>
        </div>
        <p className="mt-4 text-center text-[12px] text-[#8B93A1]">
          {tr("אפשר גם לחפש ספק מיד למעלה — בלי הרשמה")}
        </p>
      </Reveal>
    </section>
  );
}
