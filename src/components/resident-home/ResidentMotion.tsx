import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { motionActors, motionAtlas, motionPoster, type MotionActor, type MotionScene } from "./motionAssets";
import "./resident-motion.css";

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
    {paused ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}
    <span>{label}</span>
  </button>;
}

export function motionSceneVisible(top: number, bottom: number, viewportHeight: number) {
  return bottom > top && viewportHeight > 0 && top < viewportHeight && bottom > 0;
}

type Track = { actor: MotionActor; canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; element: HTMLElement; atlas: HTMLImageElement; ready: boolean; loading: boolean; elapsed: number; frame: number };

export function frameAt(elapsed: number, actor: MotionActor) {
  return Math.floor(elapsed * actor.fps / 1000) % actor.frames;
}
export function frameRect(frame: number, size: number) {
  return { x: (frame % 4) * size, y: Math.floor(frame / 4) * size };
}

export function ResidentMotionScene({ scene }: { scene: MotionScene }) {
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
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let visible = false;
    let previousTime = 0;
    let request = 0;

    const tracks: Track[] = motionActors[scene].flatMap(actor => {
      const element = el.querySelector<HTMLElement>('[data-action="' + actor.action + '"]')!;
      const canvas = element.querySelector<HTMLCanvasElement>("canvas")!;
      const context = canvas.getContext("2d", { alpha: true });
      if (!context) return [];
      return [{ actor, canvas, context, element, atlas: new Image(), ready: false, loading: false, elapsed: 0, frame: -1 }];
    });

    const draw = (track: Track, frame: number) => {
      if (frame === track.frame) return;
      const { size } = track.actor;
      const { x, y } = frameRect(frame, size);
      track.context.clearRect(0, 0, size, size);
      track.context.drawImage(track.atlas, x, y, size, size, 0, 0, size, size);
      track.frame = frame;
      track.element.dataset.frame = String(frame);
    };
    const running = () => !disposed && visible && !pausedRef.current && !document.hidden && !reduced.matches;
    const tick = (now: number) => {
      request = 0;
      if (!running()) return;
      // Do not catch up after backgrounding or scroll pauses.
      const delta = previousTime ? Math.min(now - previousTime, 100) : 0;
      previousTime = now;
      tracks.forEach(track => {
        if (!track.ready) return;
        track.elapsed += delta;
        draw(track, frameAt(track.elapsed, track.actor));
      });
      request = requestAnimationFrame(tick);
    };
    const sync = () => {
      const active = running();
      el.dataset.active = String(active);
      if (active && tracks.some(t => t.ready) && !request) {
        previousTime = 0;
        request = requestAnimationFrame(tick);
      } else if (!active && request) {
        cancelAnimationFrame(request);
        request = 0;
        previousTime = 0;
      }
    };
    const load = (track: Track) => {
      if (track.loading || reduced.matches || pausedRef.current) return;
      track.loading = true;
      track.atlas.decoding = "async";
      track.atlas.onload = async () => {
        try { await track.atlas.decode?.(); } catch { /* onload already succeeded */ }
        if (disposed) return;
        // Reject malformed atlases, keep the matching poster visible.
        if (track.atlas.naturalWidth !== track.actor.size * 4 || track.atlas.naturalHeight !== track.actor.size * 4) return;
        draw(track, 0);
        track.ready = true;
        track.element.dataset.animationReady = "true";
        sync();
      };
      track.atlas.src = motionAtlas(track.actor);
    };
    const update = () => {
      const rect = el.getBoundingClientRect();
      visible = motionSceneVisible(rect.top, rect.bottom, window.innerHeight);
      if (visible) tracks.forEach(load);
      sync();
    };
    syncRef.current = update;
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(update, { threshold: 0 }) : null;
    observer?.observe(el);
    if (!observer) window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    window.addEventListener("pageshow", update);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    update();
    return () => {
      disposed = true;
      syncRef.current = () => {};
      observer?.disconnect();
      cancelAnimationFrame(request);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("pageshow", update);
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
      tracks.forEach(track => { track.atlas.onload = null; });
    };
  }, [scene]);

  return <div ref={ref} className={"gb-motion-scene gb-motion-scene--" + scene} data-paused={paused} aria-hidden="true">
    {motionActors[scene].map(actor => <div key={actor.action} className={"gb-motion-person gb-motion-person--" + actor.role} data-action={actor.action}>
      <img className="gb-motion-poster" src={motionPoster(actor)} alt="" width={actor.size} height={actor.size}
        loading={scene === "hero" ? "eager" : "lazy"} decoding="async" />
      <canvas className="gb-motion-canvas" width={actor.size} height={actor.size} />
    </div>)}
  </div>;
}
