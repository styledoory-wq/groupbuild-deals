import { ResidentMotionScene } from "./ResidentMotion";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { PROJECT_ARTWORK } from "@/lib/catalogArtwork";

export function WhatIsSection() {
  const { t: tr, dir: localeDir } = useLocale();
  return (
    <section className="px-4 mt-6 sm:mt-8" aria-labelledby="resident-about">
      <div className="rounded-3xl border border-[#e0ddd2] bg-[#fffefa] p-5 sm:grid sm:grid-cols-[1.2fr_.8fr] sm:items-center sm:gap-8">
        <div>
          <h2 id="resident-about" className="text-[23px] font-semibold text-[#153e30] leading-snug">{tr("מה זה GroupBuild?")}</h2>
          <p className="mt-3 text-sm text-[#485c50] leading-relaxed">{tr("מקום אחד לכל מה שצריך לבנייה או לשיפוץ, משלב החיפוש ועד קבלת הצעות מחיר. אפשר לפנות לספק גם לבד, או להתאגד עם דיירים נוספים כדי להשיג מחיר קבוצתי.")}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-[#31594b] list-disc list-inside">
            <li>{tr("חיפוש ספקים לפי תחום ואזור")}</li>
            <li>{tr("בקשות מחיר אישיות או קבוצתיות")}</li>
            <li>{tr("ניהול הפרויקט, תקציב ומסמכים")}</li>
          </ul>
        </div>
        <div className="gb-motion-renovation-art" aria-hidden="true">
          <img src={PROJECT_ARTWORK.reno} alt="" width={480} height={480} loading="lazy" />
          <ResidentMotionScene scene="renovation" />
        </div>
      </div>
    </section>
  );
}
