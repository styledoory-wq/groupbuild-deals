import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Reveal } from "@/components/resident-home/Reveal";

export function SupplierWhatIsSection() {
  const { t: tr, dir: localeDir } = useLocale();
  return (
    <section className="relative z-20 px-5 -mt-[72px] sm:-mt-[88px]">
      {/* eager: card overlaps the hero and must be sharp on first paint */}
      <Reveal eager>
        <div className="gb-supplier-landing-card p-5 lg:p-9">
          <h2 className="text-[22px] lg:text-[30px] font-extrabold text-[#0B1220] tracking-tight leading-snug">
            {tr("מה זה GroupBuild בשבילכם?")}
          </h2>
          <p className="mt-2 text-[14px] text-[#5B6573] leading-relaxed">
            {tr("לקוחות יכולים לפנות אליכם ישירות או להתאגד לרכישה קבוצתית. אתם בוחרים את תחומי השירות, אזורי הפעילות וההצעות שלכם.")}
          </p>

          <div
            className="gb-supplier-landing-proof"
          >
            {[
              "דיירים וועדים בפרויקטים אמיתיים",
              "ביקוש משותף לקטגוריה שלכם",
              "לידים חמים עם כוונת רכישה",
            ].map((label) => (
              <div key={label} className="flex items-center gap-2.5 text-[14px] font-bold">
                <span className="h-7 w-7 rounded-[10px] bg-[#e8efeb] text-[#234b3a] inline-flex items-center justify-center text-[14px]" aria-hidden="true">
                  ✓
                </span>
                {tr(label)}
              </div>
            ))}
            <p className="text-[12px] font-semibold text-muted-foreground pt-1 lg:col-span-3 lg:pt-3">
              {tr("פניות לפי תחום ואזור פעילות")}
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
