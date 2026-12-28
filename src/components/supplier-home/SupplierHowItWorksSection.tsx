import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Reveal } from "@/components/resident-home/Reveal";

const STEPS = [
  {
    n: "1",
    title: "נרשמים ומאשרים פרופיל",
    text: "פרטי העסק, תחומים ואזורי פעילות — תוך דקות.",
  },
  {
    n: "2",
    title: "מפרסמים הצעה",
    text: "הצעה קבוצתית ברורה לדיירים בפרויקטים רלוונטיים.",
  },
  {
    n: "3",
    title: "מקבלים לידים וסוגרים",
    text: "פניות מגיעות אליכם — עם מעקב סטטוס וקשר ישיר.",
  },
];

export function SupplierHowItWorksSection() {
  const { t: tr, dir: localeDir } = useLocale();
  return (
    <section className="px-6 mt-9 lg:mt-16">
      <Reveal>
        <div className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-[#EAE5DC] text-[#31594B] text-[11px] font-extrabold mb-2.5">
          {tr("3 צעדים")}
        </div>
        <h2 className="text-[22px] font-extrabold text-[#0B1220] tracking-tight leading-snug">
          {tr("איך זה עובד לספקים?")}
        </h2>
        <p className="mt-2 text-[14px] text-[#5B6573] leading-relaxed">
          {tr("פשוט, מהיר, בלי סיבוכים.")}
        </p>
      </Reveal>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delayMs={80 * (i + 1)}>
            <article className="grid grid-cols-[44px_1fr] gap-3 p-3.5 rounded-[20px] gb-premium-surface">
              <div className="h-11 w-11 rounded-2xl bg-[#EAE5DC] text-[#31594B] font-extrabold text-[16px] flex items-center justify-center">
                {s.n}
              </div>
              <div>
                <h3 className="text-[15px] font-extrabold text-[#0B1220]">{tr(s.title)}</h3>
                <p className="mt-1 text-[13px] text-[#5B6573] leading-snug">{tr(s.text)}</p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
