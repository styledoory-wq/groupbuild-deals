import type { ProjectRow } from "@/lib/projectData";

/** Shared dashboard read model. Cloud data is authoritative. */
export type ProjectProgress = {
  tasksDone: number;
  tasksTotal: number;
  stageIdx: number;
  stagesCount: number;
  currentStageTitle: string;
  updatedAt: number;
};

export type LocalProjectInfo = {
  name?: string;
  subtitle?: string;
  manager?: string;
  targetDate?: string;
  groupSavings?: number;
  projectType?: string;
  coverImage?: string;
};
export type LocalBudgetItem = { id: string; label: string; planned: number; actual: number; catId?: string; category?: string; date?: string; note?: string };

export type ProjectSummary = {
  hasProject: boolean;
  info: LocalProjectInfo;
  budgetTotal: number;
  budgetUsed: number;
  budgetOverPct: number;
  tasksDone: number;
  tasksTotal: number;
  progressPct: number;
  groupSavings: number;
  stageIdx: number;
  stagesCount: number;
  currentStageTitle: string;
};

/** Convert only an authorized server snapshot (or isolated demo) to the dashboard model. */
export function summarizeProject(row?: Pick<ProjectRow, "info" | "budget" | "budget_total" | "progress"> | null): ProjectSummary {
  const info = (row?.info && typeof row.info === "object" && !Array.isArray(row.info) ? row.info : {}) as LocalProjectInfo;
  const budget = (Array.isArray(row?.budget) ? row.budget : []) as LocalBudgetItem[];
  const progress = (row?.progress && typeof row.progress === "object" && !Array.isArray(row.progress) ? row.progress : null) as ProjectProgress | null;
  const totalPlanned = budget.reduce((s, b) => s + (b.planned || 0), 0);
  const explicitTotal = Number(row?.budget_total || 0);
  const budgetTotal = explicitTotal > 0 ? explicitTotal : totalPlanned;
  const budgetUsed = budget.reduce((s, b) => s + (b.actual || 0), 0);
  const budgetOverPct = budgetUsed > budgetTotal && budgetTotal > 0
    ? Math.round(((budgetUsed - budgetTotal) / budgetTotal) * 100) : 0;
  const tasksDone = progress?.tasksDone ?? 0;
  const tasksTotal = progress?.tasksTotal ?? 0;
  const progressPct = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0;
  const groupSavings = Number(info.groupSavings || 0);
  return {
    hasProject: !!(info.name || info.projectType),
    info,
    budgetTotal,
    budgetUsed,
    budgetOverPct,
    tasksDone,
    tasksTotal,
    progressPct,
    groupSavings,
    stageIdx: progress?.stageIdx ?? 0,
    stagesCount: progress?.stagesCount ?? 0,
    currentStageTitle: progress?.currentStageTitle ?? "",
  } as ProjectSummary;
}

/** A single small raster thumbnail travels with the existing private project snapshot. */
const MAX_PROJECT_COVER_LENGTH = 80_000;
export function projectCover(value: unknown): string | undefined {
  return typeof value === "string" && value.length <= MAX_PROJECT_COVER_LENGTH &&
    /^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : undefined;
}

/** Decode device photos, strip metadata, and bound the size of the shared JSON field. */
export async function prepareProjectCover(file: File): Promise<string> {
  if (file.size > 25 * 1024 * 1024 || (file.type && !file.type.startsWith("image/")) ||
      /svg/i.test(file.type) || /\.svgz?$/i.test(file.name)) throw new Error("invalid_photo");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("invalid_photo"));
      img.src = url;
    });
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("invalid_photo");
    const canvas = document.createElement("canvas");
    for (const [side, quality] of [[720, .80], [640, .72], [480, .65], [360, .55]]) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("invalid_photo");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const value = canvas.toDataURL("image/jpeg", quality);
      if (projectCover(value)) return value;
    }
    throw new Error("photo_too_large");
  } finally {
    URL.revokeObjectURL(url);
  }
}
