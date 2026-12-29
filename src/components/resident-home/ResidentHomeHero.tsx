import { ResidentMotionScene, ResidentMotionToggle } from "./ResidentMotion";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { GlobalSearchBar } from "@/components/public/GlobalSearchBar";
import { LandingArtwork } from "@/components/marketing/LandingArtwork";
import { LandingPhotoHeader } from "@/components/marketing/LandingPhotoHeader";
import { preloadRoute } from "@/lib/routePreload";
import { PROJECT_ARTWORK } from "@/lib/catalogArtwork";
import "@/styles/landing-photo.css";

function setResidentIntent() {
  try { sessionStorage.setItem("gb_intent", "resident"); } catch { /* unavailable storage */ }
}
const projects = [
  { id: "new", title: "בנייה חדשה" },
  { id: "reno", title: "שיפוץ" },
  { id: "building", title: "בניין משותף" },
] as const;

export function ResidentHomeHero({ signedIn }: { signedIn: boolean }) {
  const { t: tr, dir: localeDir } = useLocale();
  return (
    <section className="gb-photo-landing" dir={localeDir}>
      <div className="gb-photo-scene gb-photo-scene--resident">
        <div className="gb-photo-models" aria-hidden="true">
          <LandingArtwork className="gb-photo-model gb-photo-model--finished" src="/assets/catalog-approved/house-floating.webp" alt="" width="480" height="480" />
          <LandingArtwork className="gb-photo-model gb-photo-model--build" src={PROJECT_ARTWORK.new} fetchPriority="high" alt="" width="480" height="480" />
        </div>
        <ResidentMotionScene scene="hero" />
        <LandingPhotoHeader signedIn={signedIn} role="resident" onIntent={setResidentIntent} menuExtra={<ResidentMotionToggle />} />
      </div>
      <div className="gb-photo-intro">
        <h1>{tr("בונים ומשפצים.")}<br /><span>{tr("מתקדמים ביחד.")}</span></h1>
        <p>{tr("בעלי מקצוע לכל שלב, כוח קנייה ומסמכי הפרויקט – במקום אחד.")}</p>
        <div className="gb-photo-search"><GlobalSearchBar variant="landing" placeholder={tr("חפשו בעלי מקצוע, מוצרים ושירותים")} /></div>
      </div>
      <div className="gb-photo-project-section">
        <h2>{tr("מה הפרויקט שלכם?")}</h2>
        <div className="gb-photo-project-grid">
          {projects.map(p => (
            <Link key={p.id} to="/categories" onPointerDown={() => preloadRoute("/categories")} onFocus={() => preloadRoute("/categories")} onMouseEnter={() => preloadRoute("/categories")} onClick={() => { try { localStorage.setItem("gb:projectType", p.id); } catch { /* unavailable storage */ } }} className="gb-photo-project">
              <LandingArtwork src={PROJECT_ARTWORK[p.id]} alt="" width={480} height={480} decoding="async" />
              <strong>{tr(p.title)}<ChevronLeft size={16} aria-hidden="true" /></strong>
            </Link>
          ))}
        </div>
      </div>
      <div className="gb-photo-together"><div><span>{tr("הכוח של ביחד")}</span></div><h2>{tr("יותר אנשים. יותר כוח קנייה.")}</h2></div>
    </section>
  );
}
