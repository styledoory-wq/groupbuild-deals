import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  image?: string;
  children?: ReactNode;
  className?: string;
};

/** Shared reference materials for workspaces, onboarding and account sections. */
export function WorkspaceHero({ title, subtitle, eyebrow, image, children, className }: Props) {
  return (
    <section className={cn("gb-workspace-hero", className)}>
      <div className="gb-workspace-hero__copy">
        {eyebrow && <span className="gb-workspace-hero__eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
        {children && <div className="gb-workspace-hero__actions">{children}</div>}
      </div>
      {image && <img src={image} className="gb-workspace-hero__art" alt="" width={240} height={200} decoding="async" />}
    </section>
  );
}
