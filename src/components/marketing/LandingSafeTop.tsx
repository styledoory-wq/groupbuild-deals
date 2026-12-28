import { useEffect, useState } from "react";

/** Never change the native iOS status bar mode during a rendered screen.
 * Only the small safe-area veil changes, without resizing the document. */
export function LandingSafeTop({ solidAfterY = 72 }: { solidAfterY?: number }) {
  const [solid, setSolid] = useState(() =>
    typeof window !== "undefined" ? window.scrollY >= solidAfterY : false,
  );
  useEffect(() => {
    const update = () => setSolid(window.scrollY >= solidAfterY);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [solidAfterY]);
  if (!solid) return null;
  return <div aria-hidden className="fixed top-0 inset-x-0 z-[100] pointer-events-none"
    style={{ height: "env(safe-area-inset-top)", backgroundColor: "#E8E3DB" }} />;
}
