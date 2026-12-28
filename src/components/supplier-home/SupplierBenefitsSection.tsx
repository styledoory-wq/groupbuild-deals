import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Target, Building2, ShieldCheck, TrendingUp } from "lucide-react";
import { Reveal } from "@/components/resident-home/Reveal";

const BENEFITS = [
  {
    icon: Target,
    title: "לידים איכותיים",
    text: "פניות מדיירים עם כוונת רכישה — לא לידים קרים.",
    tint: "bg-[#EAE5DC] text-[#31594B]",
  },
  {
    icon: Building2,
    title: "פרויקטים בהיקף",
    text: "ועדי בית ושכונות חדשות עם ביקוש מרוכז.",
    tint: "bg-[#EEE9E1] text-[#31594B]",
  },
  {
    icon: ShieldCheck,
    title: "רשת מאומתת",
    text: "פרופיל מקצועי שמציג אתכם באמון מול דיירים.",
    tint: "bg-[#EAE5DC] text-[#31594B]",
  },
  {
    icon: TrendingUp,
    title: "יותר עבודה",
    text: "חשיפה מתמשכת להצעות שלכם בלי קמפיינים יקרים.",
    tint: "bg-[#F3E6CA] text-[#846332]",
  },
];

export function SupplierBenefitsSection() {
  const { t: tr, dir: localeDir } = useLocale();
  return (
    <section className="px-6 mt-9 lg:mt-16">
      <Reveal>
        <div className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-[#EAE5DC] text-[#31594B] text-[11px] font-extrabold mb-2.5">
          {tr("יתרונות")}
        </div>
        <h2 className="text-[22px] font-extrabold text-[#0B1220] tracking-tight leading-snug">
          {tr("למה ספקים מצטרפים")}
        </h2>
        <p className="mt-2 text-[14px] text-[#5B6573] leading-relaxed">
          {tr("ארבעה דברים שמרגישים מיד.")}
        </p>
      </Reveal>

      <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-5">
        {BENEFITS.map((b, i) => {
          const Icon = b.icon;
          return (
            <Reveal key={b.title} delayMs={80 * (i + 1)}>
              <article className="h-full min-h-[148px] p-4 rounded-[20px] gb-premium-surface">
                <div className={`h-9 w-9 rounded-[14px] flex items-center justify-center mb-3 ${b.tint}`}>
                  <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
                </div>
                <h3 className="text-[14px] font-extrabold text-[#0B1220]">{tr(b.title)}</h3>
                <p className="mt-1.5 text-[12.5px] text-[#5B6573] leading-snug">{tr(b.text)}</p>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
