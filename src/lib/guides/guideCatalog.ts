import index from "./index.json";
import { getStagesLite } from "@/lib/projectStagesLite";
import type { ProjectSummary } from "@/lib/projectStore";

export type GuideMeta = { title: string; summary: string; kind: "stage" | "topic"; categoryId: string | null };
type CategoryGuide = { guideId: string; anchor: string | null };
export const GUIDE_META = index.guides as Record<string, GuideMeta>;
export const GUIDE_TAXONOMY = index.taxonomy as Record<string, { name: string; parent_id: string | null }>;
const CATEGORY_GUIDES = index.categories as Record<string, CategoryGuide>;
const has = (object: object, key: string) => Object.prototype.hasOwnProperty.call(object, key);
export const guidePath = (id = "index", anchor?: string | null) => `/guides/${encodeURIComponent(id)}.html${anchor ? "#" + encodeURIComponent(anchor) : ""}`;
export function guideForCategory(categoryId?: string | null) {
  if (!categoryId || !has(CATEGORY_GUIDES, categoryId)) return null;
  const entry = CATEGORY_GUIDES[categoryId];
  const category = GUIDE_TAXONOMY[categoryId];
  const meta = GUIDE_META[entry.guideId];
  return {
    path: guidePath(entry.guideId, entry.anchor),
    title: `מדריך: ${category.name}`,
    summary: meta?.summary ?? "מדריכים לבחירת ספקים, מוצרים והצעות לרכישה קבוצתית.",
    guideId: entry.guideId,
  };
}

export function guideForStage(key: string) {
  const aliases: Record<string, string> = { "doors-windows": "flooring", routine: "management", "systems-fix": "systems", "building-work": "foundation", design: "outdoor", build: "outdoor", plants: "garden", water: "outdoor" };
  const id = aliases[key] ?? key;
  if (!has(GUIDE_META, id)) return null;
  const meta = GUIDE_META[id];
  return { path: guidePath(id), title: meta.title, summary: meta.summary, guideId: id };
}

// ProjectManagement's real stage keys, not the preview's mock state or labels.
const stageGuide: Record<string, string> = {
  planning: "planning", structure: "foundation", envelope: "envelope", systems: "systems",
  finishes: "finishes", outdoor: "outdoor", qa: "handover", done: "handover",
  "reno-plan": "reno-design", "reno-demo": "reno-demo", "reno-systems": "systems",
  "reno-kitchen-bath": "kitchen-bath", "reno-floor-paint": "paint-gypsum", "reno-handoff": "reno-finishes",
  "ext-plan": "planning", "ext-structure": "foundation", "ext-envelope": "envelope",
  "ext-systems": "finishes", "ext-handoff": "handover",
  "mamad-plan": "planning", "mamad-structure": "foundation", "mamad-door": "envelope", "mamad-finish": "handover",
  "com-needs": "management", "com-quotes": "management", "com-select": "management", "com-exec": "management", "com-handoff": "management",
  "ps-request": "extras", "ps-quotes": "extras", "ps-exec": "extras", "ps-review": "extras",
};
const focusedTopics: Array<[RegExp, string]> = [
  [/צבע|צביע|טיח/, "sc-paint"], [/גבס/, "sc-gypsum"],
  [/מיזוג|מזגן/, "sc-climate"], [/אינסטלציה|צנרת|ברז/, "sc-plumb"],
  [/חשמל/, "sc-elec"], [/תאורה/, "sc-lighting"], [/מטבח/, "sc-kitchen"],
  [/אמבטיה|רחצה|מקלחת/, "sc-bath"], [/ריצוף|קרמיקה/, "sc-floor"], [/פרקט/, "sc-parquet"],
  [/חיפוי/, "sc-cladding"], [/דלת/, "sc-doors"], [/חלון|חלונות/, "sc-windows"],
  [/מעלית|מעליות/, "sc-mnt-systems"], [/ניקיון/, "sc-cleaning"], [/גינה|גינון/, "sc-garden"],
  [/איטום|רטיבות/, "sc-waterproof"], [/מצלמ|אבטחה/, "sc-security"],
];
export function guideForProject(project: ProjectSummary) {
  if (!project.hasProject || !project.info.projectType) return null;
  const type = project.info.projectType;
  // One-service and committee projects can be about a specific topic rather than a construction journey.
  if (type === "point_service" || type === "committee" || type === "renovation") {
    const text = [project.info.name, project.info.subtitle].filter(Boolean).join(" ");
    const matches = focusedTopics.filter(([pattern]) => pattern.test(text));
    // Do not guess when a title covers multiple trades.
    if (matches.length === 1) {
      const match = guideForCategory(matches[0][1]);
      if (match && (type !== "renovation" || project.stageIdx === 3 || project.stageIdx === 4)) return match;
    }
  }
  if (!["new_build", "renovation", "extension", "mamad", "committee", "point_service"].includes(type)) return null;
  const stages = getStagesLite(type);
  const stageKey = stages[project.stageIdx]?.key;
  const id = stageKey ? stageGuide[stageKey] : undefined;
  const meta = id ? GUIDE_META[id] : undefined;
  return id && meta ? { path: guidePath(id), title: meta.title, summary: meta.summary, guideId: id } : null;
}
