import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { GlobalSearchBar } from "@/components/public/GlobalSearchBar";
import { LandingPhotoHeader } from "@/components/marketing/LandingPhotoHeader";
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
  return (
    <section className="gb-photo-landing" dir="rtl">
      <div className="gb-photo-scene">
        <img className="gb-photo-backdrop" src="/marketing/resident-hero-bg.jpg" alt="" width={1280} height={853} fetchPriority="high" decoding="async" />
        <div className="gb-photo-models" aria-hidden="true">
          <img className="gb-photo-model gb-photo-model--finished" src="/assets/catalog-approved/house-floating.webp" alt="" width="480" height="480" />
          <img className="gb-photo-model gb-photo-model--build" src={PROJECT_ARTWORK.new} alt="" width="480" height="480" />
        </div>
        <LandingPhotoHeader signedIn={signedIn} role="resident" onIntent={setResidentIntent} />
      </div>
      <div className="gb-photo-intro">
        <h1>בונים ומשפצים.<br /><span>מתקדמים ביחד.</span></h1>
        <p>בעלי מקצוע לכל שלב, כוח קנייה ומסמכי הפרויקט – במקום אחד.</p>
        <div className="gb-photo-search"><GlobalSearchBar variant="landing" placeholder="חפשו בעלי מקצוע, מוצרים ושירותים" /></div>
      </div>
      <div className="gb-photo-project-section">
        <h2>מה הפרויקט שלכם?</h2>
        <div className="gb-photo-project-grid">
          {projects.map(p => (
            <Link key={p.id} to="/categories" onClick={() => { try { localStorage.setItem("gb:projectType", p.id); } catch { /* unavailable storage */ } }} className="gb-photo-project">
              <img src={PROJECT_ARTWORK[p.id]} alt="" width={480} height={480} decoding="async" />
              <strong>{p.title}<ChevronLeft size={16} aria-hidden="true" /></strong>
            </Link>
          ))}
        </div>
      </div>
      <div className="gb-photo-together"><div><span>הכוח של ביחד</span></div><h2>יותר אנשים. יותר כוח קנייה.</h2></div>
    </section>
  );
}
