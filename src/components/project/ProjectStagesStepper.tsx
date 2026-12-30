import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Check } from "lucide-react";

const URBANIST = "'Heebo', system-ui, sans-serif";
const BRAND = "#0E6B5A";

export type StepperStage = {
  key: string;
  num: number;
  short: string;
};

interface Props {
  stages: StepperStage[];
  /** Index of the currently active stage. */
  currentIdx: number;
  /** Stages with index < doneBeforeIdx are rendered as completed (✓). Defaults to currentIdx. */
  doneBeforeIdx?: number;
  /** Explicit completed stages, when task-level completion is available. */
  completedKeys?: string[];
  onSelect?: (idx: number) => void;
  /** Compact variant shrinks the circles + label — used on the dashboard card. */
  compact?: boolean;
  className?: string;
}

/**
 * Shared numbered-circle stepper used by ProjectManagement and the resident
 * dashboard "My Project" card. Keeps a single source of truth for the visual.
 */
export function ProjectStagesStepper({
  stages,
  currentIdx,
  doneBeforeIdx,
  completedKeys,
  onSelect,
  compact = false,
  className = "",
}: Props) {
  const { t: tr, dir } = useLocale();
  const doneBefore = doneBeforeIdx ?? currentIdx;
  return (
    <div
      className={`gb-project-panel rounded-2xl ${compact ? "p-2" : "p-3"} overflow-hidden ${className}`}
    >
      <div className={`grid gap-y-2 gap-x-1 ${stages.length === 6 ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-4 sm:grid-cols-8"}`}>
        {stages.map((s, i) => {
          const isCurrent = i === currentIdx;
          const isDone = completedKeys ? completedKeys.includes(s.key) : i < doneBefore;
          const circleBase = compact
            ? isCurrent
              ? "w-8 h-8 text-[12px] ring-4 ring-[#0E6B5A]/15"
              : "w-7 h-7 text-[11px]"
            : isCurrent
              ? "w-8 h-8 text-[13px] ring-2 ring-[#0E6B5A]/15"
              : "w-7 h-7 text-[12px]";
          const isInteractive = !!onSelect;
          const Node: "button" | "div" = isInteractive ? "button" : "div";
          return (
            <Node
              key={s.key}
              type={isInteractive ? "button" : undefined}
              onClick={
                isInteractive
                  ? (e: React.MouseEvent) => {
                      e.stopPropagation();
                      onSelect!(i);
                    }
                  : undefined
              }
              aria-current={isCurrent ? "step" : undefined}
              data-complete={isDone ? "true" : undefined}
              className="flex flex-col items-center justify-center gap-1 min-h-12 px-0.5 py-1"
            >
              <div
                className={`flex items-center justify-center rounded-full font-semibold ${circleBase} ${
                  isDone ? "text-white" : isCurrent ? "text-white" : "text-gray-400 bg-gray-100"
                }`}
                style={{
                  background: isDone || isCurrent ? BRAND : undefined,
                  fontFamily: URBANIST,
                }}
              >
                {isDone ? <Check className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} /> : s.num}
              </div>
              <div
                className={`${compact ? "text-[9.5px]" : "text-[10.5px]"} font-medium text-center leading-tight ${
                  isCurrent ? "text-[#0E6B5A]" : "text-gray-500"
                }`}
              >
                {tr(s.short)}
              </div>
            </Node>
          );
        })}
      </div>
    </div>
  );
}
