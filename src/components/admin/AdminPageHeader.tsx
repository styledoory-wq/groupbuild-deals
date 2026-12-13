import { ReactNode } from "react";

/**
 * Unified header for every admin screen — calm, generous, Linear-like.
 */
export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header
      dir="rtl"
      className="gb-admin-header px-5 lg:px-8 pt-7 pb-5 sticky top-0 z-30 backdrop-blur-xl"
    >
      <div className="flex items-start gap-3 justify-between max-w-6xl">
        <div className="gb-admin-header__title min-w-0">
          <h1 className="text-[22px] lg:text-[26px] font-bold text-foreground tracking-tight leading-tight break-words">
            {title}
          </h1>
          {description && (
            <p className="text-[13px] text-muted-foreground mt-1 leading-snug">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="gb-admin-header__actions flex items-center gap-2 shrink-0 max-w-[55%]">{actions}</div>}
      </div>
    </header>
  );
}
