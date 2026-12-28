import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Calculator, Users, Eye, LayoutGrid } from "lucide-react";

const BENEFITS = [
  { icon: LayoutGrid, title: "ספקים ותחומים", text: "כל אנשי המקצוע במקום אחד." },
  { icon: Users, title: "כוח מיקוח", text: "ביקוש משותף עשוי להוזיל את המחיר." },
  { icon: Calculator, title: "ניהול תקציב", text: "מעקב אחר הוצאות ושלבי העבודה." },
  { icon: Eye, title: "שקיפות", text: "תנאים, הצעות והתקדמות הקבוצה." },
];

export function BenefitsSection() {
  const { t: tr, dir: localeDir } = useLocale();
  return <section className="px-4 mt-8" aria-labelledby="resident-tools">
    <h2 id="resident-tools" className="text-[23px] font-semibold text-[#153e30] leading-snug">{tr("כלים שעושים סדר בפרויקט")}</h2>
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {BENEFITS.map(({icon: Icon, title, text}) => <article key={title} className="rounded-2xl border border-[#e0ddd2] bg-[#fffefa] p-4">
        <Icon size={22} strokeWidth={1.8} className="mb-3 text-[#31594b]" aria-hidden="true" />
        <h3 className="text-base font-semibold text-[#153e30]">{tr(title)}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[#485c50]">{tr(text)}</p>
      </article>)}
    </div>
  </section>;
}
