/** A square frame atlas, four columns. Poster is exactly frame zero. */
export type MotionActor = { role: string; action: string; asset: string; frames: number; size: number; fps: number };
export type MotionScene = "hero" | "renovation";
export const motionActors: Record<MotionScene, MotionActor[]> = {
  hero: [
    { role: "plant", action: "wind", asset: "live-foliage", frames: 16, size: 200, fps: 7 },
    { role: "worker", action: "plan", asset: "live-contractor", frames: 16, size: 200, fps: 9 },
    { role: "dog", action: "dog", asset: "live-neighbor", frames: 16, size: 200, fps: 9 },
  ],
  renovation: [{ role: "painter", action: "paint", asset: "live-painter", frames: 16, size: 200, fps: 10 }],
};
export const motionPoster = (actor: MotionActor) => "/assets/resident-motion/" + actor.asset + "-poster.webp";
export const motionAtlas = (actor: MotionActor) => "/assets/resident-motion/" + actor.asset + "-atlas.webp";
export const residentMotionPosters = motionActors.hero.map(motionPoster);
