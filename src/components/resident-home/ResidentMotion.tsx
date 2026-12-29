import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import "./resident-motion.css";

type Scene = "hero" | "renovation" | "neighbors";
type Action = "plan" | "dog" | "paint" | "talk-man" | "talk-woman";
type Actor = { role: string; action: Action; position: number; phase: number };
const actors: Record<Scene, Actor[]> = {
  hero: [
    { role: "worker", action: "plan", position: 34, phase: -180 },
    { role: "dog", action: "dog", position: 74, phase: -360 },
  ],
  renovation: [{ role: "painter", action: "paint", position: 57, phase: -120 }],
  neighbors: [
    { role: "neighbor", action: "talk-man", position: 42, phase: -180 },
    { role: "neighbor", action: "talk-woman", position: 58, phase: -1000 },
  ],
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

// Scroll reveals each local action once; people remain in their own positions.
export function motionSceneVisible(top: number, bottom: number, viewportHeight: number) {
  const height = bottom - top;
  const visible = Math.max(0, Math.min(bottom, viewportHeight) - Math.max(top, 0));
  return height > 0 && viewportHeight > 0 && visible >= Math.min(height, viewportHeight) * .15;
}

export function ResidentMotionScene({ scene }: { scene: Scene }) {
  const { paused } = useContext(MotionContext);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let started = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const nearby = () => {
      if (started) return;
      const rect = el.getBoundingClientRect();
      if (!motionSceneVisible(rect.top, rect.bottom, window.innerHeight)) return;
      started = true;
      el.dataset.started = "true";
      intersection?.disconnect();
      window.removeEventListener("scroll", onScroll, true);
    };
    const onScroll = () => {
      if (timer || started) return;
      timer = setTimeout(() => { timer = undefined; nearby(); }, 80);
    };
    const intersection = "IntersectionObserver" in window
      ? new IntersectionObserver(nearby, { threshold: [0, .15] })
      : undefined;
    intersection?.observe(el);
    const resize = "ResizeObserver" in window ? new ResizeObserver(nearby) : undefined;
    resize?.observe(el);
    if (!resize) window.addEventListener("resize", nearby);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("pageshow", nearby);
    nearby();
    return () => {
      intersection?.disconnect();
      resize?.disconnect();
      window.removeEventListener("resize", nearby);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("pageshow", nearby);
      if (timer) clearTimeout(timer);
    };
  }, [scene]);
  return <div ref={ref} className={"gb-motion-scene gb-motion-scene--" + scene} data-paused={paused} aria-hidden="true">
    {actors[scene].map(a => <div key={a.action} className={"gb-motion-person gb-motion-person--" + a.role}
      data-action={a.action} style={{ "--position": a.position + "%", "--gesture-phase": a.phase + "ms" } as CSSProperties}>
        <img className="gb-motion-sprite" src={"/assets/resident-motion/action-" + a.action + ".webp"}
          alt="" width={a.action === "dog" ? 1600 : 1920} height={a.action === "dog" ? 200 : 160}
          loading={scene === "hero" ? "eager" : "lazy"} decoding="async"
          onLoad={e => e.currentTarget.parentElement?.setAttribute("data-asset-ready", "true")} />
      </div>)}
  </div>;
}
