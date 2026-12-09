/**
 * Premium 3D stage/category icons — WebP first (mobile-tuned), PNG fallback via <picture> optional.
 * Mapped per stage_key and category id so reno/building stages never share unrelated art.
 */

const I3 = "/assets/icons-3d";

/** Prefer WebP; browsers without support still get PNG if used via picture — cards use webp paths. */
export const STAGE_3D_ICON: Record<string, string> = {
  /* —— בנייה חדשה —— */
  "pre-plan": `${I3}/idea-3d.webp`,
  planning: `${I3}/planning-3d.webp`,
  "site-prep": `${I3}/preparation-3d.webp`,
  foundation: `${I3}/construction-3d.webp`,
  envelope: `${I3}/insulation-3d.webp`,
  systems: `${I3}/systems-3d.webp`,
  finishes: `${I3}/interior-3d.webp`,
  outdoor: `${I3}/landscape-3d.webp`,
  handover: `${I3}/handover-3d.webp`,
  turnkey: `${I3}/turnkey-3d.webp`,

  /* —— שיפוץ (מזהים ייעודיים) —— */
  "reno-design": `${I3}/design-plan-3d.webp`,
  "reno-demo": `${I3}/demo-3d.webp`,
  "kitchen-bath": `${I3}/kitchen-bath-3d.webp`,
  electric: `${I3}/electric-3d.webp`,
  plumbing: `${I3}/plumbing-3d.webp`,
  ac: `${I3}/ac-3d.webp`,
  "paint-gypsum": `${I3}/paint-3d.webp`,
  flooring: `${I3}/flooring-3d.webp`,
  "reno-finishes": `${I3}/assembly-3d.webp`,
  "doors-windows": `${I3}/flooring-3d.webp`,

  /* —— בניין משותף —— */
  management: `${I3}/handover-3d.webp`,
  cleaning: `${I3}/assembly-3d.webp`,
  garden: `${I3}/landscape-3d.webp`,
  elevators: `${I3}/elevator-3d.webp`,
  "shared-electric": `${I3}/electric-3d.webp`,
  cctv: `${I3}/cctv-3d.webp`,
  entrance: `${I3}/entrance-3d.webp`,
  facade: `${I3}/insulation-3d.webp`,
  solar: `${I3}/solar-3d.webp`,
  extras: `${I3}/idea-3d.webp`,

  /* —— אחזקה / חוץ —— */
  routine: `${I3}/assembly-3d.webp`,
  "systems-fix": `${I3}/systems-3d.webp`,
  "building-work": `${I3}/construction-3d.webp`,
  design: `${I3}/design-plan-3d.webp`,
  build: `${I3}/construction-3d.webp`,
  plants: `${I3}/landscape-3d.webp`,
  water: `${I3}/plumbing-3d.webp`,
};

/** Category id → dedicated 3D icon (inner pages / search hits) */
export const CATEGORY_3D_ICON: Record<string, string> = {
  "sc-arch": `${I3}/design-plan-3d.webp`,
  "sc-interior": `${I3}/interior-3d.webp`,
  "sc-engineers": `${I3}/planning-3d.webp`,
  "sc-consultants": `${I3}/planning-3d.webp`,
  "sc-surveyors": `${I3}/design-plan-3d.webp`,
  "sc-permits": `${I3}/planning-3d.webp`,
  "sc-supervision": `${I3}/handover-3d.webp`,
  "sc-kitchen": `${I3}/kitchen-bath-3d.webp`,
  "sc-bath": `${I3}/kitchen-bath-3d.webp`,
  "sc-plumb": `${I3}/plumbing-3d.webp`,
  "sc-gas": `${I3}/plumbing-3d.webp`,
  "sc-elec": `${I3}/electric-3d.webp`,
  "sc-lighting": `${I3}/electric-3d.webp`,
  "sc-climate": `${I3}/ac-3d.webp`,
  "sc-smart": `${I3}/electric-3d.webp`,
  "sc-networks": `${I3}/electric-3d.webp`,
  "sc-solar": `${I3}/solar-3d.webp`,
  "sc-floor": `${I3}/flooring-3d.webp`,
  "sc-parquet": `${I3}/flooring-3d.webp`,
  "sc-doors": `${I3}/entrance-3d.webp`,
  "sc-windows": `${I3}/entrance-3d.webp`,
  "sc-aluminum": `${I3}/entrance-3d.webp`,
  "sc-paint": `${I3}/paint-3d.webp`,
  "sc-gypsum": `${I3}/paint-3d.webp`,
  "sc-cladding": `${I3}/insulation-3d.webp`,
  "sc-closets": `${I3}/assembly-3d.webp`,
  "sc-carpentry": `${I3}/assembly-3d.webp`,
  "sc-garden": `${I3}/landscape-3d.webp`,
  "sc-irrigation": `${I3}/landscape-3d.webp`,
  "sc-hardscape": `${I3}/landscape-3d.webp`,
  "sc-outdoor-kitchen": `${I3}/kitchen-bath-3d.webp`,
  "sc-pools": `${I3}/plumbing-3d.webp`,
  "sc-fences": `${I3}/insulation-3d.webp`,
  "sc-cleaning": `${I3}/assembly-3d.webp`,
  "sc-post-cleaning": `${I3}/assembly-3d.webp`,
  "sc-security": `${I3}/cctv-3d.webp`,
  "sc-fire": `${I3}/cctv-3d.webp`,
  "sc-skeleton": `${I3}/construction-3d.webp`,
  "sc-envelope": `${I3}/insulation-3d.webp`,
  "sc-waterproof": `${I3}/insulation-3d.webp`,
  "sc-roofing": `${I3}/insulation-3d.webp`,
  "sc-contractors": `${I3}/construction-3d.webp`,
  "sc-earthworks": `${I3}/preparation-3d.webp`,
  "sc-drilling": `${I3}/demo-3d.webp`,
  "sc-heavy": `${I3}/demo-3d.webp`,
  "sc-inspection": `${I3}/handover-3d.webp`,
  "sc-form-4": `${I3}/handover-3d.webp`,
  "sc-services": `${I3}/assembly-3d.webp`,
  "sc-supplies": `${I3}/assembly-3d.webp`,
  "sc-tools": `${I3}/assembly-3d.webp`,
  "d-planning": `${I3}/design-plan-3d.webp`,
  "d-construction": `${I3}/construction-3d.webp`,
  "d-systems": `${I3}/systems-3d.webp`,
  "d-finishes": `${I3}/interior-3d.webp`,
  "d-outdoor": `${I3}/landscape-3d.webp`,
  "d-furniture": `${I3}/assembly-3d.webp`,
  "d-maintenance": `${I3}/assembly-3d.webp`,
  "d-materials": `${I3}/construction-3d.webp`,
};

const KEYWORD_3D: Array<{ match: RegExp; src: string }> = [
  { match: /דלת|חלון|אלומינ|תריס|כניס/i, src: `${I3}/entrance-3d.webp` },
  { match: /פרקט|ריצוף|קרמיק|פורצלן|אריח/i, src: `${I3}/flooring-3d.webp` },
  { match: /מטבח|אמבט|סניטר|מקלחת|כיור/i, src: `${I3}/kitchen-bath-3d.webp` },
  { match: /חשמל|תאורה|בית חכם|שקע|תקשורת/i, src: `${I3}/electric-3d.webp` },
  { match: /אינסטל|צנרת|גז|ברז|מים|ביוב/i, src: `${I3}/plumbing-3d.webp` },
  { match: /מיזוג|מזגן|אוורור/i, src: `${I3}/ac-3d.webp` },
  { match: /צבע|טיח|גבס|רולר/i, src: `${I3}/paint-3d.webp` },
  { match: /הריס|פירוק|הכנה|הריסה/i, src: `${I3}/demo-3d.webp` },
  { match: /גינ|חוץ|השקי|פרגול/i, src: `${I3}/landscape-3d.webp` },
  { match: /מצלמ|אבטח|אזעק/i, src: `${I3}/cctv-3d.webp` },
  { match: /סולאר|אנרגי/i, src: `${I3}/solar-3d.webp` },
  { match: /מעלית/i, src: `${I3}/elevator-3d.webp` },
  { match: /נגר|ארון|ריהוט|הרכבה|גמר/i, src: `${I3}/assembly-3d.webp` },
  { match: /שלד|בני|קבלן|בטון/i, src: `${I3}/construction-3d.webp` },
  { match: /תכנון|אדריכל|מהנדס|היתר|עיצוב|תוכנית/i, src: `${I3}/design-plan-3d.webp` },
  { match: /איטום|מעטפת|רטיבות/i, src: `${I3}/insulation-3d.webp` },
  { match: /מסירה|אכלוס|מפתח/i, src: `${I3}/handover-3d.webp` },
  { match: /ניק|אחזק/i, src: `${I3}/assembly-3d.webp` },
];

export const PROJECT_BADGE_SVG = {
  new: "/assets/icons-ui/badge-home.svg",
  reno: "/assets/icons-ui/badge-renovation.svg",
  building: "/assets/icons-ui/badge-building.svg",
} as const;

export function premiumStageImage(stageKey: string): string | null {
  return STAGE_3D_ICON[stageKey] ?? null;
}

/** Resolve 3D icon for a category id and/or Hebrew label. */
export function premiumCategoryImage(categoryId?: string | null, label?: string | null): string | null {
  const id = (categoryId ?? "").trim();
  if (id && CATEGORY_3D_ICON[id]) return CATEGORY_3D_ICON[id];
  if (id && STAGE_3D_ICON[id]) return STAGE_3D_ICON[id];

  if (id) {
    const tokens = id.toLowerCase().split(/[-_./]/);
    if (tokens.some((t) => ["door", "doors", "win", "window", "windows", "aluminum", "entrance"].includes(t)))
      return `${I3}/entrance-3d.webp`;
    if (tokens.some((t) => ["floor", "parquet", "tile"].includes(t))) return `${I3}/flooring-3d.webp`;
    if (tokens.some((t) => ["kitchen", "kit", "bath"].includes(t))) return `${I3}/kitchen-bath-3d.webp`;
    if (tokens.some((t) => ["plumb", "gas", "water"].includes(t))) return `${I3}/plumbing-3d.webp`;
    if (tokens.some((t) => ["elec", "electric", "light", "smart", "network"].includes(t))) return `${I3}/electric-3d.webp`;
    if (tokens.some((t) => ["climate", "ac"].includes(t))) return `${I3}/ac-3d.webp`;
    if (tokens.some((t) => ["paint", "gypsum", "clad"].includes(t))) return `${I3}/paint-3d.webp`;
    if (tokens.some((t) => ["demo", "drill", "heavy", "earth"].includes(t))) return `${I3}/demo-3d.webp`;
    if (tokens.some((t) => ["garden", "outdoor", "hardscape", "plant"].includes(t))) return `${I3}/landscape-3d.webp`;
    if (tokens.some((t) => ["sec", "security", "fire", "cctv"].includes(t))) return `${I3}/cctv-3d.webp`;
    if (tokens.some((t) => ["solar"].includes(t))) return `${I3}/solar-3d.webp`;
    if (tokens.some((t) => ["elev"].includes(t))) return `${I3}/elevator-3d.webp`;
    if (tokens.some((t) => ["closet", "carp", "fur", "assembl"].includes(t))) return `${I3}/assembly-3d.webp`;
    if (tokens.some((t) => ["skel", "construct", "cont"].includes(t))) return `${I3}/construction-3d.webp`;
    if (tokens.some((t) => ["arch", "plan", "eng", "design"].includes(t))) return `${I3}/design-plan-3d.webp`;
    if (tokens.some((t) => ["clean", "mnt"].includes(t))) return `${I3}/assembly-3d.webp`;
  }

  const text = (label ?? "").trim();
  if (text) {
    for (const rule of KEYWORD_3D) {
      if (rule.match.test(text)) return rule.src;
    }
  }
  return `${I3}/planning-3d.webp`;
}
