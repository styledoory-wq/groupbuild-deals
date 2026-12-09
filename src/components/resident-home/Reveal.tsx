import type { ReactNode } from "react";

/** Render content immediately; do not hide sections during scrolling. */
export function Reveal({children,className}: {children: ReactNode; className?: string; delayMs?: number; eager?: boolean}) {
  return <div className={className}>{children}</div>;
}
