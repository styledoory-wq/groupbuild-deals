import type { LucideIcon } from "lucide-react";
import { iconForStage } from "@/lib/categoryIcons";

import hammerImg from "@/assets/premium-icons/hammer.png";
import rulerImg from "@/assets/premium-icons/ruler.png";
import lightbulbImg from "@/assets/premium-icons/lightbulb.png";
import zapImg from "@/assets/premium-icons/zap.png";
import layersImg from "@/assets/premium-icons/layers.png";
import gridImg from "@/assets/premium-icons/grid.png";
import keyImg from "@/assets/premium-icons/key.png";
import treesImg from "@/assets/premium-icons/trees.png";
import sofaImg from "@/assets/premium-icons/sofa.png";
import houseImg from "@/assets/premium-icons/house.png";
import rollerImg from "@/assets/premium-icons/roller.png";
import buildingImg from "@/assets/premium-icons/building.png";

/** Glossy 3D emerald assets for Categories pilot (mock-matched). */
const STAGE_IMG: Record<string, string> = {
  "pre-plan": lightbulbImg,
  planning: rulerImg,
  "site-prep": hammerImg,
  foundation: gridImg,
  envelope: layersImg,
  systems: zapImg,
  finishes: sofaImg,
  outdoor: treesImg,
  handover: keyImg,
  turnkey: houseImg,
  "reno-design": rulerImg,
  "reno-demo": hammerImg,
  "kitchen-bath": sofaImg,
  electric: zapImg,
  plumbing: layersImg,
  ac: lightbulbImg,
  "paint-gypsum": rollerImg,
  flooring: gridImg,
  "reno-finishes": sofaImg,
  management: keyImg,
  cleaning: sofaImg,
  garden: treesImg,
  elevators: buildingImg,
  "shared-electric": zapImg,
  cctv: gridImg,
  entrance: keyImg,
  facade: buildingImg,
  solar: lightbulbImg,
};

export const PROJECT_TYPE_IMG = {
  new: houseImg,
  reno: rollerImg,
  building: buildingImg,
} as const;

export function premiumStageImage(stageKey: string): string | null {
  return STAGE_IMG[stageKey] ?? null;
}

/** Fallback Lucide when no asset — rare. */
export function premiumStageFallback(stageKey: string): LucideIcon {
  return iconForStage(stageKey);
}
