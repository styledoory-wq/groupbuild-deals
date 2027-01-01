import { useLayoutEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { LanguageSelect } from "@/components/LanguageSelect";
import { ChevronRight, Menu } from "lucide-react";
import { MobileShell } from "@/components/layout/MobileShell";
import { BottomNav } from "@/components/layout/BottomNav";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useSmartBack } from "@/lib/backNavigation";
import { preloadRoute } from "@/lib/routePreload";
import { cn } from "@/lib/utils";
import { SUPPLIER_NAV, isSupplierNavActive } from "./supplierNav";
import "@/styles/supplier-workspace.css";

let scopeCount = 0;

/** Turns on the supplier design tokens while mounted (also covers portaled dialogs). */
export function SupplierScope({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  useLayoutEffect(() => {
    if (!enabled) return;
    scopeCount += 1;
    document.body.classList.add("gb-supplier");
    return () => {
      scopeCount -= 1;
      if (scopeCount === 0) document.body.classList.remove("gb-supplier");
    };
  }, [enabled]);
  return <>{children}</>;
}

/** Side menu with every supplier screen; opens from the start edge (right in Hebrew). */
export function SupplierMenu() {
  const { t: tr, dir } = useLocale();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" className="sp-iconbtn sp-menu-trigger" aria-label={tr("תפריט")}>
          <Menu aria-hidden="true" />
        </button>
      </SheetTrigger>
      <SheetContent side={dir === "rtl" ? "right" : "left"} className="sp-menu" dir={dir}>
        <div className="sp-menu__head">
          <SheetTitle className="text-start text-[17px] font-extrabold">{tr("תפריט")}</SheetTitle>
          <SheetDescription className="text-start text-[12px]">{tr("ניהול העסק")}</SheetDescription>
        </div>
        <nav aria-label={tr("תפריט")}>
          {SUPPLIER_NAV.map((group) => (
            <div key={group.title}>
              <div className="sp-menu__group">{tr(group.title)}</div>
              {group.items.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onPointerDown={() => preloadRoute(to)}
                  onClick={() => setOpen(false)}
                  aria-current={isSupplierNavActive(pathname, to) ? "page" : undefined}
                >
                  <Icon aria-hidden="true" />
                  {tr(label)}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="sp-menu__language"><LanguageSelect compact /></div>
      </SheetContent>
    </Sheet>
  );
}

type HeaderProps = {
  title: string;
  subtitle?: string;
  /** Fallback route for the back button. Omit on the main tabs. */
  back?: string;
  onBack?: () => void;
  action?: ReactNode;
  menu?: boolean;
};

export function SupplierHeader({ title, subtitle, back, onBack, action, menu = true }: HeaderProps) {
  const { t: tr } = useLocale();
  const smartBack = useSmartBack(back);
  const hasBack = !!back || !!onBack;
  return (
    <header className="sp-header">
      <div className="sp-header__row">
        {hasBack ? (
          <button type="button" className="sp-iconbtn" onClick={onBack ?? smartBack} aria-label={tr("חזרה")}>
            <ChevronRight aria-hidden="true" className="sp-mirror" />
          </button>
        ) : menu ? (
          <SupplierMenu />
        ) : null}
        <div className="sp-header__title">
          {title && <h1>{tr(title)}</h1>}
          {subtitle && <p>{tr(subtitle)}</p>}
        </div>
        <div className="sp-header__action">
          {action}
          {hasBack && menu && <SupplierMenu />}
        </div>
      </div>
    </header>
  );
}

type PageProps = HeaderProps & {
  children: ReactNode;
  /** Centers forms and single-column screens on desktop. */
  narrow?: boolean;
  /** Show the bottom navigation / desktop sidebar. */
  nav?: boolean;
  contentClassName?: string;
};

/** Shared frame for every supplier screen: shell, header, content width and navigation. */
export function SupplierPage({ children, narrow, nav = true, contentClassName, ...header }: PageProps) {
  const { dir } = useLocale();
  return (
    <MobileShell>
      <div className={cn("sp-page", narrow && "sp-page--narrow")} dir={dir}>
        <SupplierHeader {...header} />
        <div className={cn("sp-content", contentClassName)}>{children}</div>
      </div>
      {nav && <BottomNav role="supplier" />}
    </MobileShell>
  );
}

export function SupplierSection({
  title, hint, action, children, className,
}: { title: string; hint?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("sp-section", className)}>
      <div className="sp-section__head">
        <div className="min-w-0">
          <h2>{title}</h2>
          {hint && <p>{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SupplierSegmented<T extends string>({
  label, options, value, onChange,
}: {
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="sp-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count != null && <span className="sp-seg__count">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SupplierStats({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <div className="sp-card sp-stats">
      {items.map((item) => (
        <div key={item.label} className="sp-stat">
          <strong><bdi>{item.value}</bdi></strong>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

export function SupplierEmpty({
  icon, title, description, action,
}: { icon?: ReactNode; title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="sp-card sp-empty">
      {icon && <div className="sp-empty__icon" aria-hidden="true">{icon}</div>}
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action && <div className="sp-empty__action">{action}</div>}
    </div>
  );
}

export function SupplierSkeleton({ rows = 3, height = 96, label = "טוען…" }: { rows?: number; height?: number; label?: string }) {
  const { t: tr } = useLocale();
  return (
    <div role="status" aria-busy="true" className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="sp-skeleton" style={{ height }} />
      ))}
      <span className="sr-only">{tr(label)}</span>
    </div>
  );
}
