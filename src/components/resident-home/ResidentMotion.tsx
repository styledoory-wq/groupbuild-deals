import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import "./resident-motion.css";

type Scene = "hero" | "renovation" | "neighbors";
type Action = "plan" | "dog" | "paint" | "talk-man" | "talk-woman";
type Actor = { role: string; action: Action; position: number; delay: number };
const actors: Record<Scene, Actor[]> = {
  hero: [
    { role: "worker", action: "plan", position: 34, delay: 150 },
    { role: "dog", action: "dog", position: 74, delay: 1100 },
  ],
  renovation: [{ role: "painter", action: "paint", position: 57, delay: 350 }],
  neighbors: [
    { role: "neighbor", action: "talk-man", position: 42, delay: 150 },
    { role: "neighbor", action: "talk-woman", position: 58, delay: 2100 },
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
  return height > 0 && viewportHeight > 0 && visible >= Math.min(height, viewportHeight) * .45;
}

const spriteRequests = new Map<string, Promise<boolean>>();
function loadSprite(name: string) {
  let request = spriteRequests.get(name);
  if (!request) {
    request = new Promise<boolean>(resolve => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = "/assets/resident-motion/" + name + ".webp";
    });
    spriteRequests.set(name, request);
    void request.then(ok => { if (!ok) spriteRequests.delete(name); });
  }
  return request;
}

export function ResidentMotionScene({ scene }: { scene: Scene }) {
  const { paused } = useContext(MotionContext);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let disposed = false, loading = false, ready = false, started = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const prepare = async () => {
      if (loading || ready || disposed) return;
      loading = true;
      const names = [...new Set(actors[scene].map(a => "action-" + a.action))];
      const loaded = await Promise.all(names.map(loadSprite));
      if (disposed) return;
      loading = false;
      // A missing decorative asset must not hide the other character.
      ready = loaded.some(Boolean);
      names.forEach((name, i) => {
        if (loaded[i]) el.querySelector<HTMLElement>('[data-action="' + name.slice(7) + '"]')?.setAttribute("data-asset-ready", "true");
      });
      if (ready) nearby();
    };
    const nearby = () => {
      if (started || disposed) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 160 && rect.bottom > -160 && !ready) {
        void prepare();
      }
      if (!ready || !motionSceneVisible(rect.top, rect.bottom, window.innerHeight)) return;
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
      ? new IntersectionObserver(nearby, { rootMargin: "160px 0px", threshold: [0, .25, .45, .75, 1] })
      : undefined;
    intersection?.observe(el);
    const resize = "ResizeObserver" in window ? new ResizeObserver(nearby) : undefined;
    resize?.observe(el);
    if (!resize) window.addEventListener("resize", nearby);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("pageshow", nearby);
    nearby();
    return () => {
      disposed = true;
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
      data-action={a.action} style={{ "--position": a.position + "%", "--gesture-delay": a.delay + "ms" } as CSSProperties} />)}
  </div>;
}
