import { useEffect, useState, type ImgHTMLAttributes } from "react";
import previews from "@/lib/landingImagePreviews.json";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src: string };

export function LandingArtwork(props: Props) {
  return <Artwork key={props.src} {...props} />;
}
function Artwork({ src, fetchPriority = "auto", ...props }: Props) {
  const preview = (previews as Record<string, string>)[src];
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!preview) return;
    let active = true;
    const image = new Image();
    image.fetchPriority = fetchPriority;
    image.onload = () => { if (active) setReady(true); };
    image.src = src;
    if (image.complete && image.naturalWidth > 0) setReady(true);
    return () => { active = false; image.onload = null; };
  }, [src, preview, fetchPriority]);
  return <img {...props} src={ready || !preview ? src : preview} loading="eager"
    decoding="async"
    onError={event => { if (preview && event.currentTarget.getAttribute("src") !== preview) setReady(false); }} />;
}
