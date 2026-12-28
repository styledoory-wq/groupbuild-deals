import { ReactNode, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

/** No transform on the route container: fixed navigation stays anchored to the viewport. */
export function RouteTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return <div className="route-transition">{children}</div>;
}
