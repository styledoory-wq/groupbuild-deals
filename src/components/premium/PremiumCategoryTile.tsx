import { cn } from "@/lib/utils";
import { DEFAULT_CATALOG_ICON, premiumCategoryImage, catalogImageSrcSet } from "@/lib/premiumStageIcons";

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
        <img
          src={iconSrc || premiumCategoryImage(null, title)}
          srcSet={catalogImageSrcSet(iconSrc || premiumCategoryImage(null, title))}
          sizes={wide ? "(min-width: 1024px) 360px, 180px" : "(min-width: 1024px) 340px, 180px"}
          onError={(event) => {
            const img = event.currentTarget;
            img.removeAttribute("srcset");
            if (img.getAttribute("src") !== DEFAULT_CATALOG_ICON) img.src = DEFAULT_CATALOG_ICON;
          }}
          alt=""
          className={cn("gb-card-icon", wide && "gb-card-icon--lg")}
          width={wide ? 40 : 36}
          height={wide ? 40 : 36}
          draggable={false}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
        />
      }
      <span className={wide ? "min-w-0 flex-1" : undefined}>
        <span className="gb-card-title block line-clamp-2">{title}</span>
        {bottom ? <span className="gb-card-subtitle block">{bottom}</span> : null}
      </span>
    </button>
  );
}
