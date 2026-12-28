import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import previews from "@/lib/catalogImagePreviews.json";
import subcategoryPreviews from "@/lib/catalogSubcategoryPreviews.json";
import { catalogImageSrcSet, DEFAULT_CATALOG_ICON } from "@/lib/premiumStageIcons";

const inline = previews as Record<string, string>;
const nested = subcategoryPreviews as Record<string, string>;
export const catalogPreview = (src: string) => inline[src] || nested[src];
type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet"> & { src: string; eager?: boolean };
export function CatalogArtwork(props: Props) {
  return <Artwork key={props.src} {...props}/>;
}
function Artwork({ src, eager = false, sizes, ...props }: Props) {
  const preview = catalogPreview(src);
  const [resolved, setResolved] = useState<string | null>(null);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!preview) return;
    let active = true;
    let loader: HTMLImageElement | undefined;
    let observer: IntersectionObserver | undefined;
    const start = () => {
      if (loader || !active) return;
      observer?.disconnect();
      loader = new Image();
      loader.decoding = "async";
      loader.onload = () => { if (active && loader) setResolved(loader.currentSrc || src); };
      const candidates = catalogImageSrcSet(src);
      let triedOriginal = false;
      // A missing responsive variant must not prevent the original from loading.
      // On a slow or failed connection keep the matching local preview.
      loader.onerror = () => {
        if (!active || !loader || !candidates || triedOriginal) return;
        triedOriginal = true;
        loader.removeAttribute("srcset");
        loader.src = src;
      };
      if (candidates) {
        loader.sizes = sizes || "180px";
        loader.srcset = candidates;
      }
      loader.src = src;
    };
    if (eager || typeof IntersectionObserver === "undefined") start();
    else if (ref.current) {
      observer = new IntersectionObserver(entries => { if (entries.some(x=>x.isIntersecting)) start(); }, {rootMargin:"120px"});
      observer.observe(ref.current);
    }
    return () => { active = false; observer?.disconnect(); if (loader) { loader.onload = null; loader.onerror = null; } };
  }, [src, preview, eager, sizes]);
  return <img {...props} ref={ref} src={resolved || preview || src}
    srcSet={preview ? undefined : catalogImageSrcSet(src)} sizes={preview ? undefined : sizes}
    loading={preview || eager ? "eager" : "lazy"} decoding="async"
    onError={event => {
      const img = event.currentTarget;
      img.removeAttribute("srcset");
      const fallback = preview || DEFAULT_CATALOG_ICON;
      if (img.getAttribute("src") !== fallback) {
        img.src = fallback;
        if (preview) setResolved(null);
      }
    }}/>;
}
