import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import "./resident-motion.css";

type Scene = "hero" | "renovation";
type Actor = { role: string; action: string; asset: string; frames: number; size: number; seconds: number; walk?: boolean };
const actors: Record<Scene, Actor[]> = {
  hero: [
    { role: "plant", action: "wind", asset: "premium-foliage", frames: 16, size: 200, seconds: 4.8 },
    { role: "worker", action: "plan", asset: "premium-contractor", frames: 16, size: 200, seconds: 5.6 },
    { role: "dog", action: "dog", asset: "premium-dogwalk", frames: 16, size: 200, seconds: 5.6, walk: true },
  ],
  renovation: [{ role: "painter", action: "paint", asset: "action-paint", frames: 12, size: 160, seconds: 4.4 }],
};

const MotionContext = createContext({ paused: false, toggle: () => {} });
export function ResidentMotionProvider({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  return <MotionContext.Provider value={{ paused, toggle: () => setPaused(p => !p) }}>{children}</MotionContext.Provider>;
}

export function ResidentMotionToggle() {
  const { paused, toggle } = useContext(MotionContext);
  const { language } = useLocale();
  const label = paused
    ? { he: "הפעלת אנימציה", en: "Resume animation", ar: "استئناف الحركة" }[language]
    : { he: "השהיית אנימציה", en: "Pause animation", ar: "إيقاف الحركة مؤقتًا" }[language];
  return <button type="button" className="gb-motion-toggle" onClick={toggle} aria-label={label} title={label}>
    {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
  </button>;
}

export function motionSceneVisible(top: number, bottom: number, viewportHeight: number) {
  return bottom > top && viewportHeight > 0 && top < viewportHeight && bottom > 0;
}

export function ResidentMotionScene({ scene }: { scene: Scene }) {
  const { paused } = useContext(MotionContext);
  const ref = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  const syncRef = useRef<() => void>(() => {});
  useEffect(() => {
    pausedRef.current = paused;
    syncRef.current();
  }, [paused]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const tracks: { timeline: gsap.core.Timeline; ready: boolean }[] = [];
    const cleanups: (() => void)[] = [];
    const sync = () => {
      const active = visible && !pausedRef.current && !document.hidden && !reduced.matches;
      el.dataset.active = String(active);
      tracks.forEach(track => track.timeline.paused(!active || !track.ready));
    };
    syncRef.current = sync;

    const context = gsap.context(() => {
      actors[scene].forEach(actor => {
        const person = el.querySelector<HTMLElement>('[data-action="' + actor.action + '"]')!;
        const sprite = person.querySelector<HTMLImageElement>("img")!;
        const state = { frame: 0, travel: 0 };
        let previous = -1;
        const renderFrame = () => {
          const frame = Math.max(0, Math.min(actor.frames - 1, Math.round(state.frame)));
          if (frame !== previous) {
            gsap.set(sprite, { xPercent: -100 * frame / actor.frames, force3D: true });
            person.dataset.frame = String(frame);
            previous = frame;
          }
          // Only actual gait frames move the actor, over a short grounded path.
          // After the final step, the dog sniffs and the neighbor stays in place.
          if (actor.walk) gsap.set(person, { xPercent: -50 + state.travel, force3D: true });
        };
        renderFrame();
        const timeline = gsap.timeline({ paused: true, onUpdate: renderFrame });
        if (actor.walk) {
          timeline.to(state, { frame: 9, travel: 15, duration: 3.4, ease: "sine.inOut" })
            .to(state, { frame: 15, duration: 2.2, ease: "sine.inOut" })
            .to(state, { frame: 12, duration: 1.3, ease: "sine.inOut", yoyo: true, repeat: -1 });
        } else {
          timeline.to(state, { frame: actor.frames - 1, duration: actor.seconds, ease: "none", repeat: -1 });
        }
        const track = { timeline, ready: false };
        tracks.push(track);
        const loaded = () => {
          track.ready = true;
          person.dataset.assetReady = "true";
          sync();
        };
        sprite.addEventListener("load", loaded);
        cleanups.push(() => sprite.removeEventListener("load", loaded));
        if (sprite.complete && sprite.naturalWidth > 0) loaded();
      });
    }, el);
    const update = () => {
      const rect = el.getBoundingClientRect();
      visible = motionSceneVisible(rect.top, rect.bottom, window.innerHeight);
      sync();
    };
    const trigger = ScrollTrigger.create({
      trigger: el, start: "top bottom", end: "bottom top",
      onToggle: update, onRefresh: update,
    });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    window.addEventListener("pageshow", update);
    update();
    return () => {
      syncRef.current = () => {};
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
      window.removeEventListener("pageshow", update);
      cleanups.forEach(cleanup => cleanup());
      trigger.kill();
      context.revert();
    };
  }, [scene]);

  return <div ref={ref} className={"gb-motion-scene gb-motion-scene--" + scene} data-paused={paused} aria-hidden="true">
    {actors[scene].map(a => <div key={a.action} className={"gb-motion-person gb-motion-person--" + a.role}
      data-action={a.action} style={{ "--atlas-size": a.frames * 100 + "%" } as CSSProperties}>
        <img className="gb-motion-sprite" src={"/assets/resident-motion/" + a.asset + ".webp"}
          alt="" width={a.frames * a.size} height={a.size}
          loading={scene === "hero" ? "eager" : "lazy"} decoding="async" />
      </div>)}
  </div>;
}
