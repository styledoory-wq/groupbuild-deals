import { Link } from "react-router-dom";
import { UserCircle2 } from "lucide-react";
import { GlobalSearchBar } from "@/components/public/GlobalSearchBar";
import { HeroBrandLockup } from "@/components/marketing/HeroBrandLockup";
import { PROJECT_ARTWORK } from "@/lib/catalogArtwork";

const QUICK_CHIPS = [
  { label: "דלתות", q: "דלתות" }, { label: "מזגן", q: "מזגן" },
  { label: "חשמלאי", q: "חשמלאי" }, { label: "ריצוף", q: "ריצוף" },
];
function setResidentIntent() {
  try { sessionStorage.setItem("gb_intent", "resident"); } catch { /* unavailable storage */ }
}
const projects = [
  { id: "new", title: "בנייה חדשה", subtitle: "מהרעיון ועד המפתח" },
  { id: "reno", title: "שיפוץ", subtitle: "משדרגים את הבית" },
  { id: "building", title: "בניין משותף", subtitle: "מטפלים בבניין יחד" },
] as const;

export function ResidentHomeHero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="gb-entry-hero" dir="rtl">
      <img className="gb-entry-hero__image" src={PROJECT_ARTWORK.new} alt="" width={640} height={640} {...{fetchpriority: "high"}} decoding="async" />
      <div className="gb-entry-hero__main">
        <header className="flex items-center justify-between gap-3 mb-8">
          <HeroBrandLockup />
          <Link to={signedIn ? "/resident" : "/auth/resident?mode=signin"} onClick={signedIn ? undefined : setResidentIntent} className="gb-premium-surface inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-secondary text-[13px] font-bold min-h-11 shrink-0">
            {signedIn && <UserCircle2 className="h-4 w-4" />}{signedIn ? "האזור האישי" : "התחברות"}
          </Link>
        </header>
        <div className="gb-entry-hero__headline">
          <span className="gb-entry-hero__eyebrow">בונים. משפצים. חוסכים יחד.</span>
          <h1>כוח הקנייה של כולם<br /><span>לחיסכון בבית ובבניין</span></h1>
          <p>חיפוש בעלי מקצוע, קבלת הצעות מחיר וניהול הפרויקט. אפשר לפנות לספק לבד או להתאגד עם השכנים לרכישה קבוצתית.</p>
        </div>
        <div className="gb-entry-hero__search">
          <GlobalSearchBar variant="hero" placeholder="איזה ספק או שירות אתם מחפשים היום?" />
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK_CHIPS.map(c => <Link key={c.label} to={`/search?q=${encodeURIComponent(c.q)}`} className="inline-flex min-h-11 items-center px-4 rounded-full border border-white/30 text-[13px] font-semibold text-white bg-white/10">{c.label}</Link>)}
          </div>
        </div>
        {!signedIn && <Link to="/auth/resident?mode=signup" onClick={setResidentIntent} className="gb-gold-surface inline-flex min-h-12 items-center justify-center rounded-2xl px-6 py-3 mt-5 font-bold text-[15px]">הצטרפות לדיירים</Link>}
      </div>
      <div className="gb-entry-projects">
        {projects.map(p => (
          <Link key={p.id} to="/resident/categories" onClick={() => { try { localStorage.setItem("gb:projectType", p.id); } catch { /* unavailable storage */ } }} className="gb-entry-project">
            <img src={PROJECT_ARTWORK[p.id]} alt="" width={130} height={130} decoding="async" />
            <strong>{p.title}</strong><span>{p.subtitle}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
