import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";

/** Presentation scope only. Route guards and all application state stay outside it. */
export function ReferenceFrame({ children }: { children: ReactNode }) {
  const { dir, language } = useLocale();
  const { pathname } = useLocation();
  const workspace = pathname.startsWith("/admin") ? "admin"
    : pathname.startsWith("/supplier") ? "supplier"
    : pathname.startsWith("/resident") || pathname.startsWith("/committee") ? "resident" : "public";
  return <div className="gb-reference-app" data-workspace={workspace} dir={workspace === "admin" ? "rtl" : dir} lang={workspace === "admin" ? "he" : language}>{children}</div>;
}
