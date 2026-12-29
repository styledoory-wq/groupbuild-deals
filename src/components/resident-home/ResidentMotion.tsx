import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import "./resident-motion.css";

type Scene = "hero" | "renovation" | "neighbors";
type Walk = "crew" | "man" | "woman";
type Action = "plan" | "paint" | "talk-man" | "talk-woman";
type Actor = { role: string; walk: Walk; action: Action; start: number; end: number; delay: number };
const actors: Record<Scene, Actor[]> = {
  hero: [
    { role: "worker", walk: "crew", action: "plan", start: 9, end: 34, delay: 150 },
    { role: "middle", walk: "man", action: "talk-man", start: 59, end: 72, delay: 1050 },
    { role: "left", walk: "man", action: "talk-man", start: 51, end: 66, delay: 550 },
    { role: "right", walk: "woman", action: "talk-woman", start: 94, end: 78, delay: 1500 },
  ],
  renovation: [{ role: "painter", walk: "crew", action: "paint", start: 13, end: 57, delay: 350 }],
  neighbors: [
    { role: "neighbor", walk: "man", action: "talk-man", start: 14, end: 42, delay: 150 },
    { role: "neighbor", walk: "woman", action: "talk-woman", start: 86, end: 58, delay: 850 },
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

// Scroll reveals each scene once. The walking cadence stays independent of
// scroll speed, including when a visitor stops or scrolls back up.
export function motionWalkTiming(distance: number, height: number) {
  // Shorter screen-space steps prevent the feet sliding across the scene.
  const stride = Math.max(24, height) * .48;
  const cycles = Math.max(2, Math.round(Math.abs(distance) / stride));
  const duration = cycles * 2050;
  return { duration, gait: duration / cycles };
}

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
    const nodes = Array.from(el.querySelectorAll<HTMLElement>(".gb-motion-person"));
    let width = 0, disposed = false, loading = false, ready = false, started = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      const next = el.clientWidth;
      if (!next || next === width) return;
      const first = !width;
      width = next;
      nodes.forEach((node, i) => {
        const a = actors[scene][i];
        node.style.setProperty("--from", width * a.start / 100 + "px");
        node.style.setProperty("--to", width * a.end / 100 + "px");
        if (first) {
          const { duration, gait } = motionWalkTiming(width * (a.end - a.start) / 100, node.offsetHeight);
          node.style.setProperty("--duration", duration + "ms");
          node.style.setProperty("--start-delay", a.delay + "ms");
          node.style.setProperty("--arrival", duration + a.delay + "ms");
          node.style.setProperty("--gait-duration", gait + "ms");
        }
      });
    };
    const prepare = async () => {
      if (loading || ready || disposed) return;
      loading = true;
      const names = [...new Set(actors[scene].flatMap(a => ["walk-" + a.walk, "action-" + a.action]))];
      const loaded = await Promise.all(names.map(loadSprite));
      if (disposed) return;
      loading = false;
      ready = loaded.every(Boolean);
      if (ready) nearby();
    };
    const nearby = () => {
      if (started || disposed) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 160 && rect.bottom > -160 && !ready) {
        void prepare();
      }
      if (!ready || !motionSceneVisible(rect.top, rect.bottom, window.innerHeight)) return;
      measure();
      if (!width) return;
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
    const resize = "ResizeObserver" in window ? new ResizeObserver(() => { measure(); nearby(); }) : undefined;
    resize?.observe(el);
    if (!resize) window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("pageshow", nearby);
    measure();
    nearby();
    return () => {
      disposed = true;
      intersection?.disconnect();
      resize?.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("pageshow", nearby);
      if (timer) clearTimeout(timer);
    };
  }, [scene]);
  return <div ref={ref} className={"gb-motion-scene gb-motion-scene--" + scene} data-paused={paused} aria-hidden="true">
    {actors[scene].map((a, i) => <div key={i} className={"gb-motion-person gb-motion-person--" + a.role} data-walk={a.walk} data-action={a.action} />)}
  </div>;
}
