import { forwardRef, useState, ImgHTMLAttributes } from "react";
import { imgUrl, imgSrcSet, type ImgSize } from "@/lib/imageUrl";

interface SmartImgProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet"> {
  src: string | null | undefined;
  size: ImgSize;
  /** Set to true for above-the-fold LCP images. Default: lazy. */
  eager?: boolean;
  /** Set to true for the single most important image on the page. */
  priority?: boolean;
  /**
   * `sizes` attribute — tells the browser the rendered width so it can pick
   * the smallest sufficient srcset candidate. Defaults per preset below.
   */
  sizes?: string;
  /** Disable blur placeholder (rarely needed). */
  noBlur?: boolean;
}

const DEFAULT_SIZES: Record<ImgSize, string> = {
  thumb: "96px",
  logo: "200px",
  card: "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
  detail: "(max-width: 640px) 100vw, (max-width: 1024px) 66vw, 960px",
  hero: "100vw",
};

/** Responsive, sharp images without a low-resolution intermediate frame. */
export const SmartImg = forwardRef<HTMLImageElement, SmartImgProps>(function SmartImg(
  { src, size, eager, priority, sizes, alt, noBlur: _noBlur, onError, ...rest },
  ref,
) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !!src && failedSrc === src;
  const finalSrc = !src ? undefined : failed ? src : imgUrl(src, size);
  const srcSet = failed ? undefined : imgSrcSet(src, size);
  return <img {...rest} ref={ref} src={finalSrc} srcSet={srcSet}
    sizes={srcSet ? sizes ?? DEFAULT_SIZES[size] : undefined}
    alt={alt ?? ""} loading={eager || priority ? "eager" : "lazy"}
    decoding="async" {...{fetchpriority: priority ? "high" : undefined}}
    onError={event => {
      if (!failed && src && (srcSet || finalSrc !== src)) setFailedSrc(src);
      else onError?.(event);
    }} />;
});
