import { useEffect, useState } from "react";
import { isLandingArtworkReady, warmLandingArtwork, type LandingRole } from "@/lib/prefetchEntryHero";

export function useLandingArtworkReady(role: LandingRole) {
  const [ready, setReady] = useState(() => isLandingArtworkReady(role));
  useEffect(() => {
    let active = true;
    void warmLandingArtwork(role).then(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [role]);
  return ready || isLandingArtworkReady(role);
}
