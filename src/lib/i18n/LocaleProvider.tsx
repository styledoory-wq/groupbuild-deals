import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import messages from "./messages.json";
import "./locale.css";

export type Language = "he" | "en" | "ar";
export type Direction = "rtl" | "ltr";
export const LANGUAGE_KEY = "gb:language";
export const languages = [{ value:"he", label:"עברית" }, { value:"en", label:"English" }, { value:"ar", label:"العربية" }] as const;
const dictionary: Record<string, {en:string; ar:string}> = messages;
export function normalizeLanguage(value: unknown): Language {
  return value === "en" || value === "ar" ? value : "he";
}
export function languageDirection(language: Language): Direction { return language === "en" ? "ltr" : "rtl"; }
export function translate(language: Language, source: string): string {
  return language === "he" ? source : dictionary[source]?.[language] ?? source;
}
export function readLanguage(): Language {
  try { return normalizeLanguage(localStorage.getItem(LANGUAGE_KEY)); } catch { return "he"; }
}
type Locale = { language:Language; dir:Direction; t:(source:string)=>string; setLanguage:(language:Language)=>void; };
const LocaleContext = createContext<Locale>({ language:"he",dir:"rtl",t:source=>source,setLanguage:()=>{} });
export function LocaleProvider({children}: {children:ReactNode}) {
  const [language,setValue] = useState<Language>(readLanguage);
  const value = useMemo<Locale>(() => ({language,dir:languageDirection(language),t:source=>translate(language,source),
    setLanguage:next=>{ const safe=normalizeLanguage(next); setValue(safe); try { localStorage.setItem(LANGUAGE_KEY,safe); } catch { /* private browsing */ } }}),[language]);
  useEffect(() => {
    document.documentElement.lang=language;
    document.documentElement.dir=value.dir;
  },[language,value.dir]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
export function useLocale() { return useContext(LocaleContext); }
