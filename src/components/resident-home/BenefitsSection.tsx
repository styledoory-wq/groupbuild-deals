import { ShieldCheck, Users, Eye, LayoutGrid } from "lucide-react";
import { Reveal } from "./Reveal";

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: "ספקים מאומתים",
    text: "רק ספקים שעברו בדיקה ופרופיל מלא.",
  },
  {
    icon: Users,
    title: "כוח מיקוח",
    text: "כמה דיירים = מחיר טוב יותר לכולם.",
  },
  {
    icon: Eye,
    title: "שקיפות מלאה",
    text: "רואים מחיר, תנאים והתקדמות הקבוצה.",
  },
  {
    icon: LayoutGrid,
    title: "נוחות מרבית",
    text: "חיפוש, הצטרפות וניהול — הכל במקום אחד.",
  },
];

export function BenefitsSection() {
  return (
    <section className="px-4 mt-6">
      <Reveal>
        <div className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-[#EAE5DC] text-[#31594B] text-[11px] font-extrabold mb-2.5">
          יתרונות
        </div>
        <h2 className="text-[22px] font-extrabold text-[#0B1220] tracking-tight leading-snug">
          למה דיירים אוהבים את זה
        </h2>
        <p className="mt-2 text-[14px] text-[#5B6573] leading-relaxed">
          ארבעה דברים שמרגישים מיד.
        </p>
      </Reveal>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {BENEFITS.map((b, i) => {
          const Icon = b.icon;
          return (
            <Reveal key={b.title} delayMs={80 * (i + 1)}>
              <article className="h-full min-h-[148px] p-4 rounded-[20px] gb-premium-surface">
                <div className="h-9 w-9 rounded-[14px] bg-[#EAE5DC] text-[#31594B] flex items-center justify-center mb-3">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
                </div>
                <h3 className="text-[14px] font-extrabold text-[#0B1220]">{b.title}</h3>
                <p className="mt-1.5 text-[12.5px] text-[#5B6573] leading-snug">{b.text}</p>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
