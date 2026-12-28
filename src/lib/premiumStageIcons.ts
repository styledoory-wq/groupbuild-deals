import categoryArtwork from './catalogArtworkMap.json';
import { NEW_BUILD_ARTWORK, approvedArtwork } from './catalogArtwork';
import approved from './approvedCatalogArtwork.json';

/** All production catalog artwork is checked into this repository. */
const url = (name: string) => `/assets/catalog-realistic/${name}.webp`;
export const DEFAULT_CATALOG_ICON = url('supplies');
const stageNames: Record<string, string> = {
  'reno-design': 'planning', 'reno-demo': 'demolition', 'kitchen-bath': 'kitchen-bath',
  electric: 'electrical', plumbing: 'plumbing', ac: 'aircon', 'paint-gypsum': 'paint',
  flooring: 'flooring', 'reno-finishes': 'carpentry', 'doors-windows': 'windows',
  management: 'management', cleaning: 'cleaning', garden: 'garden', elevators: 'elevator',
  'shared-electric': 'lighting', cctv: 'security', entrance: 'entrance', facade: 'building',
  solar: 'solar', extras: 'maintenance', routine: 'cleaning', 'systems-fix': 'systems',
  'building-work': 'foundation', design: 'planning', build: 'outdoor', plants: 'irrigation', water: 'pool',
};
export const STAGE_3D_ICON: Readonly<Record<string, string>> = {
  ...NEW_BUILD_ARTWORK,
  ...Object.fromEntries(Object.entries(stageNames).map(([id, name]) => [id, url(name)])),
  ...Object.fromEntries(Object.entries(approved.stages).map(([id, name]) => [id, approvedArtwork(name)])),
};
export const CATEGORY_3D_ICON: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.entries(categoryArtwork).map(([id, name]) => [id, url(name)])),
  ...Object.fromEntries(Object.entries(approved.categories).map(([id, name]) => [id, approvedArtwork(name)])),
};

// Future catalog records still receive a relevant subject before the next artwork refresh.
// Exact current category IDs above always take precedence over these label fallbacks.
const rules: Array<[RegExp, string]> = [
  [/נגישות|accessibility/i, 'accessibility'], [/בטיחות.*אש|גילוי.*אש|כיבוי|ספרינקלר/i, 'fire'],
  [/בטיחות|safety/i, 'safety'], [/קרקע|גאוטכני|גיאוטכני|soil/i, 'soil'],
  [/אקוסט|acoustic/i, 'acoustic'], [/בני[יה]+ ירוקה|קיימות/i, 'green-building'],
  [/תרמי|תרמית|thermal/i, 'thermal'], [/השקי|ממטר/i, 'irrigation'],
  [/בריכ/i, 'pool'], [/מזרק/i, 'fountain'], [/גדר|שער/i, 'fence'],
  [/פרגול|מטבח חוץ|ברביקיו/i, 'pergola'], [/פיתוח חוץ|שביל/i, 'outdoor'],
  [/גינ|צמח|שתיל/i, 'garden'], [/ניקיון לאחר|ניקיון אחרי/i, 'post-cleaning'],
  [/ניקיון|ניקוי|פוליש/i, 'cleaning'], [/חזית/i, 'building'], [/ניהול|ועד בית/i, 'management'],
  [/מעלית|מעליות/i, 'elevator'], [/סולאר|אנרגי/i, 'solar'], [/מצלמ|אבטח|אזעק|אינטרקום/i, 'security'],
  [/איטום|רטיבות/i, 'waterproofing'], [/גגות|רעפ/i, 'roofing'], [/פרקט|דק/i, 'parquet'],
  [/ריצוף|קרמיק|אריח/i, 'flooring'], [/דלת|כניס/i, 'doors'], [/חלון|אלומינ/i, 'windows'],
  [/תריס/i, 'shutters'], [/מטבח/i, 'kitchen'], [/מקלחו[נן]/i, 'shower'],
  [/אמבט|מקלחת|סניטר/i, 'bathroom'], [/טעינ.*רכב/i, 'ev-charging'],
  [/חשמל|שקע/i, 'electrical'], [/תאורה/i, 'lighting'], [/בית חכם/i, 'smart-home'],
  [/תקשורת|רשת/i, 'network'], [/גז/i, 'gas'], [/אינסטל|צנרת|ברז|ביוב/i, 'plumbing'],
  [/מיזוג|מזגן|אוורור/i, 'aircon'], [/צבע|טיח/i, 'paint'], [/גבס/i, 'gypsum'],
  [/טפט/i, 'wallpaper'], [/חיפוי/i, 'cladding'], [/הריס|פירוק/i, 'demolition'],
  [/נגר/i, 'carpentry'], [/ארון|ארונות/i, 'closet'], [/ריהוט|ריהיטים|ספ[הו]/i, 'sofa'],
  [/חדר שינה|מיט[הו]/i, 'bedroom'], [/קידוח/i, 'drilling'], [/עפר|חפיר/i, 'excavation'],
  [/קבלן/i, 'supervision'], [/שלד|בטון|ממ[״"]ד/i, 'foundation'],
  [/תכנון|אדריכל|עיצוב/i, 'planning'], [/מהנדס/i, 'engineer'], [/מדיד|מודד/i, 'surveyor'],
  [/היתר|רישוי/i, 'permits'], [/פיקוח|בדק/i, 'inspection'], [/מסירה|אכלוס|מפתח/i, 'handover'],
  [/כלי עבודה|הרכבה/i, 'tools'], [/אחזקה|תחזוקה|תיקונ/i, 'maintenance'],
];
export const PROJECT_BADGE_SVG = {
  new: '/assets/icons-ui/badge-home.svg', reno: '/assets/icons-ui/badge-renovation.svg', building: '/assets/icons-ui/badge-building.svg',
} as const;
export function premiumStageImage(stageKey: string): string {
  return Object.prototype.hasOwnProperty.call(STAGE_3D_ICON, stageKey) ? STAGE_3D_ICON[stageKey] : DEFAULT_CATALOG_ICON;
}
export function premiumCategoryImage(categoryId?: string | null, label?: string | null): string {
  const id = (categoryId ?? '').trim();
  if (Object.prototype.hasOwnProperty.call(CATEGORY_3D_ICON, id)) return CATEGORY_3D_ICON[id];
  if (Object.prototype.hasOwnProperty.call(STAGE_3D_ICON, id)) return STAGE_3D_ICON[id];
  for (const [match, name] of rules) if (match.test(label ?? '')) return url(name);
  return DEFAULT_CATALOG_ICON;
}

/** Responsive variants exist for generated and retained source artwork alike. */
export function catalogImageSrcSet(src: string): string | undefined {
  return src.startsWith('/assets/catalog-realistic/')
    ? `${src.replace(/\.webp$/, '-320.webp')} 320w, ${src} 640w`
    : undefined;
}
