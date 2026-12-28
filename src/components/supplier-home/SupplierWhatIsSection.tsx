import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Reveal } from "@/components/resident-home/Reveal";

export function SupplierWhatIsSection() {
  const { t: tr, dir: localeDir } = useLocale();
  return (
    <section className="relative z-20 px-5 -mt-[72px] sm:-mt-[88px]">
      {/* eager: card overlaps the hero and must be sharp on first paint */}
      <Reveal eager>
        <div className="rounded-[28px] gb-premium-surface p-5 lg:p-9">
          <div className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-[#EAE5DC] text-[#31594B] text-[11px] font-extrabold mb-2.5">
            {tr("למה זה משתלם לספקים")}
          </div>
          <h2 className="text-[22px] lg:text-[30px] font-extrabold text-[#0B1220] tracking-tight leading-snug">
            {tr("מה זה GroupBuild בשבילכם?")}
          </h2>
          <p className="mt-2 text-[14px] text-[#5B6573] leading-relaxed">
            {tr("לקוחות יכולים לפנות אליכם ישירות או להתאגד לרכישה קבוצתית. אתם בוחרים את תחומי השירות, אזורי הפעילות וההצעות שלכם.")}
          </p>

          <div
            className="mt-4 rounded-[22px] p-4 lg:p-6 text-white space-y-2.5 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-4 shadow-[0_12px_28px_-16px_rgba(14,107,90,0.45)]"
            style={{ background: "linear-gradient(135deg, #31594B 0%, #537463 55%, #789386 100%)" }}
          >
            {[
              "דיירים וועדים בפרויקטים אמיתיים",
              "ביקוש משותף לקטגוריה שלכם",
              "לידים חמים עם כוונת רכישה",
            ].map((label, i) => (
              <div key={label} className="flex items-center gap-2.5 text-[14px] font-bold">
                <span className="h-7 w-7 rounded-[10px] bg-white/15 inline-flex items-center justify-center text-[12px]">
                  {i + 1}
                </span>
                {tr(label)}
              </div>
            ))}
            <p className="text-[12px] font-semibold text-white/80 pr-9 pt-1 lg:col-span-3 lg:pr-0 lg:pt-3">
              {tr("פניות לפי תחום ואזור פעילות")}
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
