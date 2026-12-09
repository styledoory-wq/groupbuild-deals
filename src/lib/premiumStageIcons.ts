/** GPT recovery spec — 3D WebP/PNG assets for Categories pilot */

export const STAGE_3D_ICON: Record<string, string> = {
  "pre-plan": "/assets/icons-3d/idea-3d.png",
  planning: "/assets/icons-3d/planning-3d.png",
  "site-prep": "/assets/icons-3d/preparation-3d.png",
  foundation: "/assets/icons-3d/construction-3d.png",
  envelope: "/assets/icons-3d/insulation-3d.png",
  systems: "/assets/icons-3d/systems-3d.png",
  finishes: "/assets/icons-3d/interior-3d.png",
  outdoor: "/assets/icons-3d/landscape-3d.png",
  handover: "/assets/icons-3d/handover-3d.png",
  turnkey: "/assets/icons-3d/turnkey-3d.png",
  "reno-design": "/assets/icons-3d/planning-3d.png",
  "reno-demo": "/assets/icons-3d/preparation-3d.png",
  "kitchen-bath": "/assets/icons-3d/interior-3d.png",
  electric: "/assets/icons-3d/systems-3d.png",
  plumbing: "/assets/icons-3d/insulation-3d.png",
  ac: "/assets/icons-3d/idea-3d.png",
  "paint-gypsum": "/assets/icons-3d/preparation-3d.png",
  flooring: "/assets/icons-3d/construction-3d.png",
  "reno-finishes": "/assets/icons-3d/interior-3d.png",
  management: "/assets/icons-3d/handover-3d.png",
  cleaning: "/assets/icons-3d/interior-3d.png",
  garden: "/assets/icons-3d/landscape-3d.png",
  elevators: "/assets/icons-3d/turnkey-3d.png",
  "shared-electric": "/assets/icons-3d/systems-3d.png",
  cctv: "/assets/icons-3d/construction-3d.png",
  entrance: "/assets/icons-3d/handover-3d.png",
  facade: "/assets/icons-3d/turnkey-3d.png",
  solar: "/assets/icons-3d/idea-3d.png",
};

export const PROJECT_BADGE_SVG = {
  new: "/assets/icons-ui/badge-home.svg",
  reno: "/assets/icons-ui/badge-renovation.svg",
  building: "/assets/icons-ui/badge-building.svg",
} as const;

export function premiumStageImage(stageKey: string): string | null {
  return STAGE_3D_ICON[stageKey] ?? null;
}
