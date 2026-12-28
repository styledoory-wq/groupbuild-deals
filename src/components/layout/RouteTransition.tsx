import { ReactNode, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

function screenIdentity(pathname: string, search: string) {
  // A folder or construction stage is a new screen; ordinary filter edits are not.
  const params = new URLSearchParams(search);
  if (pathname === "/resident/documents") return pathname + "?folder=" + (params.get("folder") || "");
  if (pathname === "/resident/categories/stages") return pathname + "?type=" + (params.get("type") || "") + "&stage=" + (params.get("stage") || "");
  return pathname;
}

/** Restore previous scroll on Back, reset on real screen changes only.
 * Inside Suspense so scrolling happens when the destination actually commits. */
export function RouteTransition({ children }: { children: ReactNode }) {
  const { pathname, search, key, hash } = useLocation();
  const navigationType = useNavigationType();
  const positions = useRef(new Map<string, number>());
  const previous = useRef<string | null>(null);
  const identity = screenIdentity(pathname, search);

  useLayoutEffect(() => {
    const original = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = original; };
  }, []);

  useLayoutEffect(() => {
    const saved = positions.current.get(key);
    if (navigationType === "POP" && saved !== undefined) {
      window.scrollTo({ top: saved, behavior: "instant" as ScrollBehavior });
    } else if (previous.current !== null && previous.current !== identity && !hash) {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
    previous.current = identity;
    const remember = () => {
      positions.current.set(key, window.scrollY);
      if (positions.current.size > 80) {
        const oldest = positions.current.keys().next().value;
        if (oldest !== undefined) positions.current.delete(oldest);
      }
    };
    remember();
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [key, identity, hash, navigationType]);

  return <div className="route-transition">{children}</div>;
}
