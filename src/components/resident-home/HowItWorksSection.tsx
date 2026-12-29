import { PROJECT_ARTWORK } from "@/lib/catalogArtwork";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { approvedArtwork } from "@/lib/catalogArtwork";

const STEPS = [
  { title: "בוחרים את מה שצריך", text: "מגדירים את הפרויקט או השירות ומחפשים ספקים מתאימים.", art: approvedArtwork("house-floating") },
  { title: "מקבלים ומשווים הצעות", text: "בוחרים הצעה לפי הצורך, התנאים והמחיר.", art: approvedArtwork("entrance-floating") },
  { title: "חוסכים יחד", text: "מצרפים שכנים או חברים ויכולים לקבל מחיר קבוצתי.", art: PROJECT_ARTWORK.building },
];

export function HowItWorksSection() {
  const { t: tr } = useLocale();
  return <section className="px-4 mt-8" aria-labelledby="resident-steps">
    <h2 id="resident-steps" className="text-[23px] font-semibold text-[#153e30] leading-snug">{tr("איך זה עובד?")}</h2>
    <div className="mt-4 grid gap-3 sm:grid-cols-3">
      {STEPS.map(s => <article key={s.title} className="rounded-2xl border border-[#e0ddd2] bg-[#fffefa] p-3 grid grid-cols-[88px_1fr] sm:grid-cols-1 sm:grid-rows-[160px_1fr] items-center sm:items-start gap-3">
        <img src={s.art} alt="" width={144} height={104} loading="lazy" className="w-full h-24 sm:h-40 object-contain" />
        <div><h3 className="text-base font-semibold text-[#153e30]">{tr(s.title)}</h3><p className="mt-1 text-sm leading-relaxed text-[#485c50]">{tr(s.text)}</p></div>
      </article>)}
    </div>
  </section>;
}

