import { useState, type ImgHTMLAttributes } from "react";
import { catalogImageSrcSet } from "@/lib/premiumStageIcons";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet"> & { src: string; eager?: boolean };
export function CatalogArtwork(props: Props) {
  return <Artwork key={props.src} {...props}/>;
}
function Artwork({ src, eager = false, sizes, style, onError, ...props }: Props) {
  const [originalOnly, setOriginalOnly] = useState(false);
  const [failed, setFailed] = useState(false);
  const candidates = originalOnly ? undefined : catalogImageSrcSet(src);
  return <img {...props} src={src} srcSet={candidates}
    sizes={candidates ? sizes || "180px" : undefined}
    loading={eager ? "eager" : "lazy"} decoding="async"
    style={failed ? {...style, visibility:"hidden"} : style}
    onError={event => {
      if (candidates) setOriginalOnly(true);
      else {setFailed(true); onError?.(event);}
    }}/>;
}
