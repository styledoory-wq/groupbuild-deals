import { LanguageSelect } from "@/components/LanguageSelect";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { IS_WEB_BUILD } from "@/config/appMode";

export function LandingPhotoHeader({ signedIn, role, onIntent, menuExtra }: { signedIn: boolean; role: "resident" | "supplier"; onIntent: () => void; menuExtra?: ReactNode }) {
  const { t: tr } = useLocale();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); menuButtonRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);
  const home = role === "resident" ? "/resident" : "/supplier";
  const auth = `/auth/${role}?mode=signin`;
  return <header ref={headerRef} className="gb-photo-header">
    <div className="gb-photo-header__brand">
      <button ref={menuButtonRef} type="button" className="gb-photo-menu-button" aria-expanded={open} aria-controls="gb-landing-menu" aria-label={open ? tr("סגירת תפריט") : tr("פתיחת תפריט")} onClick={() => setOpen(v => !v)}>{open ? <X size={22} /> : <Menu size={22} />}</button>
      <Link to={IS_WEB_BUILD ? (role === "resident" ? "/residents" : "/suppliers") : "/"} className="gb-photo-brand" aria-label="GroupBuild"><img src="/brand/groupbuild-mark.png" alt="" width="36" height="36" /><span>GroupBuild</span></Link>
    </div>
    <div className="gb-photo-header__actions">
      <LanguageSelect header />
      <Link to={signedIn ? home : auth} onClick={signedIn ? undefined : onIntent} className="gb-photo-auth">{signedIn ? tr("האזור האישי") : tr("הרשמה / התחברות")}</Link>
    </div>
    {open && <nav id="gb-landing-menu" aria-label={tr("תפריט ראשי")} className="gb-photo-menu" onClick={event => { if (event.target instanceof Element && event.target.closest("a")) setOpen(false); }}>
      <Link to={signedIn ? home : `/auth/${role}?mode=signup`} onClick={signedIn ? undefined : onIntent}>{signedIn ? tr("האזור האישי") : tr("הרשמה")}</Link>
      {!signedIn && <Link to={`/auth/${role}?mode=signin`} onClick={onIntent}>{tr("התחברות")}</Link>}
      {role === "resident" && <><Link to="/categories">{tr("תחומים ובעלי מקצוע")}</Link><Link to="/deals">{tr("עסקאות")}</Link><Link to="/guides/index.html">{tr("מדריכים")}</Link></>}
      {IS_WEB_BUILD && <Link to={role === "resident" ? "/suppliers" : "/residents"}>{role === "resident" ? tr("GroupBuild לעסקים") : tr("GroupBuild לדיירים")}</Link>}
      {menuExtra}
      <Link to="/support">{tr("עזרה ותמיכה")}</Link>
    </nav>}
  </header>;
}
