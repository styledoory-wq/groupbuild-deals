import { Capacitor } from "@capacitor/core";
import { toast } from "sonner";

export function readBuildVersion(data: unknown): string | null {
  const version = data && typeof data === "object" && "version" in data ? data.version : null;
  return typeof version === "string" && /^[A-Za-z0-9_-]{8,80}$/.test(version) ? version : null;
}

export async function fetchWebBuildVersion(fetcher: typeof fetch = fetch, now = Date.now()): Promise<string | null> {
  try {
    const response = await fetcher(`/build-info.json?v=${now}`, {cache:"no-store", credentials:"same-origin"});
    if (!response.ok || !response.headers.get("content-type")?.includes("json")) return null;
    return readBuildVersion(await response.json());
  } catch { return null; }
}

/** Never force a refresh: an open editor can contain unsaved user data. */
export function watchWebBuildUpdates() {
  if (import.meta.env.DEV || Capacitor.isNativePlatform() || typeof document === "undefined") return () => {};
  const loaded = document.querySelector('meta[name="gb-build-version"]')?.getAttribute("content");
  if (!loaded) return () => {};
  let active = true, pending = false, notified = false, lastCheck = 0;
  const check = async () => {
    if (!active || notified || pending || document.visibilityState !== "visible" || navigator.onLine === false) return;
    if (Date.now() - lastCheck < 15000) return;
    pending = true;
    lastCheck = Date.now();
    const current = await fetchWebBuildVersion();
    pending = false;
    if (!active || !current || current === loaded) return;
    notified = true;
    toast.info("גרסה חדשה של GroupBuild זמינה", {
      id:"gb-build-update", duration:Infinity,
      description:"שמרו שינויים לפני טעינת העדכון.",
      action:{label:"עדכון",onClick:()=>{
        if (window.confirm("טעינת גרסה חדשה תרענן את המסך. ודאו שהשינויים נשמרו. להמשיך?")) {
          // A unique URL bypasses a stale document cache; preserve the current route and other query parameters.
          const url = new URL(window.location.href);
          url.searchParams.set("gbv",current);
          window.location.assign(url.href);
        } else notified = false;
      }},
      onDismiss:()=>{ notified=false; lastCheck=Date.now(); },
    });
  };
  const interval = window.setInterval(check,120000);
  const initial = window.setTimeout(check,5000);
  document.addEventListener("visibilitychange",check);
  window.addEventListener("focus",check);
  window.addEventListener("online",check);
  window.addEventListener("pageshow",check);
  return () => {
    active=false;
    window.clearInterval(interval); window.clearTimeout(initial);
    document.removeEventListener("visibilitychange",check);
    window.removeEventListener("focus",check);
    window.removeEventListener("online",check);
    window.removeEventListener("pageshow",check);
    toast.dismiss("gb-build-update");
  };
}
