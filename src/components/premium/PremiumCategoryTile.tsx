import { cn } from "@/lib/utils";
import { premiumCategoryImage } from "@/lib/premiumStageIcons";

import { CatalogArtwork } from "./CatalogArtwork";

type Props = {
  title: string;
  iconSrc?: string | null;
  count?: number;
  countUnit?: string;
  subtitle?: string;
  onClick?: () => void;
  className?: string;
  wide?: boolean;
  /** Eager for above-the-fold; lazy elsewhere */
  eager?: boolean;
};

/**
 * Spec-exact neumorphic category card.
 * Press → momentary emerald glow; motion via transform only.
 */
export function PremiumCategoryTile({
  title,
  iconSrc,
  count,
  countUnit = "קטגוריות",
  subtitle,
  onClick,
  className,
  wide = false,
  eager = false,
}: Props) {
  const soon = typeof count === "number" && count === 0;
  const bottom =
    subtitle ??
    (typeof count === "number" ? (soon ? "בקרוב" : `${count} ${countUnit}`) : null);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("gb-category-card", wide && "gb-card--wide", soon && "is-disabled", className)}
    >
      {
        <CatalogArtwork
          src={iconSrc || premiumCategoryImage(null, title)}
          sizes={wide ? "(min-width: 1024px) 360px, 180px" : "(min-width: 1024px) 340px, 180px"}
          alt=""
          className={cn("gb-card-icon", wide && "gb-card-icon--lg")}
          width={wide ? 40 : 36}
          height={wide ? 40 : 36}
          draggable={false}
          eager={eager}
        />
      }
      <span className={wide ? "min-w-0 flex-1" : undefined}>
        <span className="gb-card-title block line-clamp-2">{title}</span>
        {bottom ? <span className="gb-card-subtitle block">{bottom}</span> : null}
      </span>
    </button>
  );
}
