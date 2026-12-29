import { IS_RESIDENTS_BUILD, IS_SUPPLIERS_BUILD } from "@/config/appMode";
import { RESIDENT_HERO_BG, SUPPLIER_HERO_BG } from "@/lib/heroBackgrounds";
import { PROJECT_ARTWORK } from "@/lib/catalogArtwork";
import { residentMotionPosters } from "@/components/resident-home/motionAssets";

export type LandingRole = "resident" | "supplier";
const artwork: Record<LandingRole, string[]> = {
  resident: [RESIDENT_HERO_BG, PROJECT_ARTWORK.new, "/assets/catalog-approved/house-floating.webp", PROJECT_ARTWORK.reno, PROJECT_ARTWORK.building, ...residentMotionPosters],
  supplier: [SUPPLIER_HERO_BG, "/assets/catalog-approved/business-floating.webp"],
};
const runs = new Map<LandingRole, Promise<void>>();
const settled = new Set<LandingRole>();

export function resolveEntryRole(pathname = window.location.pathname): LandingRole | null {
  const path = pathname.replace(/\/$/, "") || "/";
  if (path === "/suppliers") return "supplier";
  if (path === "/residents") return "resident";
  if (path === "/" || path === "/home") {
    if (IS_SUPPLIERS_BUILD) return "supplier";
    if (IS_RESIDENTS_BUILD || path === "/home") return "resident";
  }
  return null;
}
export function resolveEntryHeroSrc(pathname = window.location.pathname): string | null {
  const role = resolveEntryRole(pathname);
  return role ? artwork[role][0] : null;
}
export function isLandingArtworkReady(role: LandingRole) {
  return settled.has(role);
}
function decodeArtwork(src: string) {
  return new Promise<void>(resolve => {
    const img = new Image();
    img.fetchPriority = "high";
    let finished = false;
    let decoding = false;
    const finish = () => { if (!finished) { finished = true; resolve(); } };
    img.onerror = finish;
    const loaded = () => {
      if (decoding || finished) return;
      decoding = true;
      if (typeof img.decode === "function") void img.decode().then(finish, finish);
      else finish();
    };
    img.onload = loaded;
    img.src = src;
    if (img.complete && img.naturalWidth > 0) loaded();
  });
}

/** One bounded readiness check per landing, never a thumbnail swap or data wait. */
export function warmLandingArtwork(role: LandingRole, budgetMs = role === "resident" ? 4000 : 1800): Promise<void> {
  const previous = runs.get(role);
  if (previous) return previous;
  let timeout: ReturnType<typeof setTimeout>;
  const pending = Promise.race([
    Promise.all(artwork[role].map(decodeArtwork)),
    new Promise<void>(resolve => { timeout = setTimeout(resolve, budgetMs); }),
  ]).then(() => {
    clearTimeout(timeout);
    settled.add(role);
  });
  runs.set(role, pending);
  return pending;
}
export function prefetchEntryHero(pathname = window.location.pathname): Promise<void> {
  const role = resolveEntryRole(pathname);
  return role ? warmLandingArtwork(role) : Promise.resolve();
}
