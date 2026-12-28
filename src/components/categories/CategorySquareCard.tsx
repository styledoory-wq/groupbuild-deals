import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { CatalogArtwork } from "@/components/premium/CatalogArtwork";

import { useLocale } from "@/lib/i18n/LocaleProvider";

type Props = {
  title: string;
  /** Legacy line icon — used only when iconSrc is absent */
  Icon?: LucideIcon;
  /** Preferred Premium 3D image */
  iconSrc?: string | null;
  count?: number;
  countUnit?: string;
  subtitle?: string;
  onClick?: () => void;
  className?: string;
  as?: "button" | "div";
  eager?: boolean;
};

/**
 * Premium DS square tile — uses gb-card when possible; keeps Icon fallback for admin.
 */
export function CategorySquareCard({
  title,
  Icon,
  iconSrc,
  count,
  countUnit = "ספקים",
  subtitle,
  onClick,
  className,
  as = "button",
  eager = false,
}: Props) {
  const { t: tr, language } = useLocale();
  const soon = typeof count === "number" && count === 0;
  const Comp: "button" | "div" = as === "button" ? "button" : "div";
  const bottom =
    (subtitle ? tr(subtitle) : undefined) ??
    (typeof count === "number" ? (soon ? tr("בקרוב") : `${new Intl.NumberFormat(language).format(count)} ${tr(countUnit)}`) : null);

  return (
    <Comp
      type={as === "button" ? "button" : undefined}
      onClick={onClick}
      className={cn("gb-category-card", soon && "is-disabled", className)}
    >
      {iconSrc ? (
        <CatalogArtwork
          src={iconSrc}
          sizes="(min-width: 1024px) 180px, 120px"
          alt=""
          className="gb-card-icon"
          width={36}
          height={36}
          draggable={false}
          eager={eager}
        />
      ) : Icon ? (
        <Icon
          size={28}
          strokeWidth={1.6}
          className="gb-card-icon !w-7 !h-7"
          style={{ color: "var(--brand-primary)" }}
          aria-hidden
        />
      ) : null}
      <span className="gb-card-title block line-clamp-2">{tr(title)}</span>
      {bottom ? <span className="gb-card-subtitle block">{bottom}</span> : null}
    </Comp>
  );
}
