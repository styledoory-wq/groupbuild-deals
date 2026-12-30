import { useState, type ImgHTMLAttributes } from "react";
import { catalogImageSrcSet, DEFAULT_CATALOG_ICON } from "@/lib/premiumStageIcons";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet"> & { src: string; eager?: boolean };
export function CatalogArtwork(props: Props) {
  return <Artwork key={props.src} {...props}/>;
}
function Artwork({ src, eager = false, sizes, style, onError, ...props }: Props) {
  const [originalOnly, setOriginalOnly] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [failed, setFailed] = useState(false);
  const activeSrc = fallback ? DEFAULT_CATALOG_ICON : src;
  const candidates = originalOnly || fallback || failed ? undefined : catalogImageSrcSet(src);
  return <img {...props} src={activeSrc} srcSet={candidates}
    sizes={candidates ? sizes || "180px" : undefined}
    loading={eager ? "eager" : "lazy"} decoding="async"
    style={failed ? {...style, visibility:"hidden"} : style}
    onError={event => {
      if (failed) return;
      if (candidates) setOriginalOnly(true);
      else if (activeSrc !== DEFAULT_CATALOG_ICON) setFallback(true);
      else {setFailed(true); onError?.(event);}
    }}/>;
}

