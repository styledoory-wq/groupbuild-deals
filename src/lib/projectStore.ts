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
