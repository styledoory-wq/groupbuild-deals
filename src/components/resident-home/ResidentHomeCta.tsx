import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Link } from "react-router-dom";
import { Reveal } from "./Reveal";

function setResidentIntent() {
  try {
    sessionStorage.setItem("gb_intent", "resident");
  } catch {
    /* ignore */
  }
}

export function ResidentHomeCta({ signedIn }: { signedIn: boolean }) {
  const { t: tr } = useLocale();
  return (
    <section className="px-4 mt-6">
      <Reveal>
        <div
          className="rounded-[24px] border border-[#A89A6D]/55 bg-[#143D30] p-5 text-center text-[#FFFDF7] shadow-[0_5px_14px_#153D3020]"
        >
          <h2 className="text-[22px] font-extrabold tracking-tight">
            {tr("מוכנים להתחיל לחסוך?")}
          </h2>
          <p className="mt-2 text-[14px] text-[#D8E4DB] leading-relaxed max-w-[28ch] mx-auto">
            {signedIn
              ? tr("עברו לאזור האישי או מצאו את הקבוצה של הפרויקט שלכם.")
              : tr("הירשמו כדייר או מצאו את הקבוצה של הפרויקט שלכם.")}
          </p>
          <div className="mt-5 space-y-2.5">
              <Link
                to={signedIn ? "/resident" : "/auth/resident?mode=signup"}
                onClick={signedIn ? undefined : setResidentIntent}
                className="flex h-[52px] items-center justify-center rounded-2xl bg-[#FFF9EC] text-[#143D30] font-bold text-[15px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E6D3A2]"
              >
                {signedIn ? tr("לאזור האישי") : tr("הירשם / התחבר כדייר")}
              </Link>
              <Link
                to={signedIn ? "/resident/projects" : "/auth/resident?mode=signin"}
                onClick={signedIn ? undefined : setResidentIntent}
                className="flex h-12 items-center justify-center rounded-2xl border border-[#C9D8CC]/45 text-[#FFFDF7] font-semibold text-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E6D3A2]"
              >
                {tr("מצא את הקבוצה שלך")}
              </Link>
          </div>
        </div>
        <p className="mt-4 text-center text-[12px] text-[#626C62]">
          {tr("אפשר גם לחפש ספק מיד למעלה — בלי הרשמה")}
        </p>
      </Reveal>
    </section>
  );
}
