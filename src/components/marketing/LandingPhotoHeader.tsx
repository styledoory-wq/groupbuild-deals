import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { IS_WEB_BUILD } from "@/config/appMode";

export function LandingPhotoHeader({ signedIn, role, onIntent }: { signedIn: boolean; role: "resident" | "supplier"; onIntent: () => void }) {
  const [open, setOpen] = useState(false);
  const home = role === "resident" ? "/resident" : "/supplier";
  const auth = `/auth/${role}?mode=signup`;
  return <header className="gb-photo-header">
    <div className="gb-photo-header__brand">
      <button type="button" className="gb-photo-menu-button" aria-expanded={open} aria-controls="gb-landing-menu" aria-label={open ? "סגירת תפריט" : "פתיחת תפריט"} onClick={() => setOpen(v => !v)}>{open ? <X size={22} /> : <Menu size={22} />}</button>
      <Link to={IS_WEB_BUILD ? (role === "resident" ? "/residents" : "/suppliers") : "/"} className="gb-photo-brand" aria-label="GroupBuild"><img src="/brand/groupbuild-mark.png" alt="" width="36" height="36" /><span>GroupBuild</span></Link>
    </div>
    <Link to={signedIn ? home : auth} onClick={signedIn ? undefined : onIntent} className="gb-photo-auth">{signedIn ? "האזור האישי" : "הרשמה / התחברות"}</Link>
    {open && <nav id="gb-landing-menu" aria-label="תפריט ראשי" className="gb-photo-menu">
      <Link to={signedIn ? home : auth} onClick={signedIn ? undefined : onIntent}>{signedIn ? "האזור האישי" : "הרשמה"}</Link>
      {!signedIn && <Link to={`/auth/${role}?mode=signin`} onClick={onIntent}>התחברות</Link>}
      {role === "resident" && <><Link to="/categories">תחומים ובעלי מקצוע</Link><Link to="/deals">עסקאות</Link><Link to="/guides/index.html">מדריכים</Link></>}
      {IS_WEB_BUILD && <Link to={role === "resident" ? "/suppliers" : "/residents"}>{role === "resident" ? "GroupBuild לעסקים" : "GroupBuild לדיירים"}</Link>}
      <Link to="/support">עזרה ותמיכה</Link>
    </nav>}
  </header>;
}
