import { Globe } from "lucide-react";
import { languages, useLocale, type Language } from "@/lib/i18n/LocaleProvider";

export function LanguageSelect({compact=false, header=false}: {compact?:boolean;header?:boolean}) {
  const {language,setLanguage,t,dir}=useLocale();
  if (header) return <label className="gb-photo-language" title={t("בחירת שפה")}>
    <Globe size={18} aria-hidden="true"/>
    <span aria-hidden="true" lang={language} dir={dir}>{languages.find(item=>item.value===language)?.label}</span>
    <select value={language} onChange={e=>setLanguage(e.target.value as Language)} aria-label={t("בחירת שפה")}>
      {languages.map(item=><option key={item.value} value={item.value} lang={item.value} dir={item.value==="en"?"ltr":"rtl"}>{item.label}</option>)}
    </select>
  </label>;
  return <div dir={dir} className={compact ? "relative shrink-0" : "rounded-2xl border border-[#dedfd4] bg-[#fffdf8] p-3.5"}>
    <label className={compact ? "inline-flex items-center gap-1.5 rounded-full border border-[#dedfd4] bg-[#fffdf8] px-2.5 py-2 text-[#244f3b]" : "flex items-center gap-3 text-[#244f3b]"}>
      <Globe className="shrink-0" size={18} aria-hidden/>
      {!compact && <span className="flex-1 font-semibold text-sm">{t("שפת תצוגה")}</span>}
      <select value={language} onChange={e=>setLanguage(e.target.value as Language)} aria-label={t("בחירת שפה")}
        className="min-h-8 max-w-full bg-transparent text-[13px] font-semibold text-[#244f3b] outline-none focus-visible:ring-2 focus-visible:ring-[#31594b]">
        {languages.map(item=><option key={item.value} value={item.value} lang={item.value} dir={item.value==="en"?"ltr":"rtl"}>{item.label}</option>)}
      </select>
    </label>
    {!compact && language !== "he" && <p className="mt-2 text-xs text-[#59685c]">{t("חלק מהמסכים והתוכן עדיין מוצגים בעברית.")}</p>}
  </div>;
}
