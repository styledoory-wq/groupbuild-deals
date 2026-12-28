import { useState, type ImgHTMLAttributes } from "react";
type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src: string };
export function LandingArtwork(props: Props) {
  return <Artwork key={props.src} {...props} />;
}
function Artwork({ src, loading = "eager", fetchPriority = "auto", style, onError, ...props }: Props) {
  const [failed, setFailed] = useState(false);
  return <img {...props} src={src} loading={loading} {...{fetchpriority: fetchPriority}} decoding="async"
    style={failed ? {...style, visibility:"hidden"} : style}
    onError={event => {setFailed(true); onError?.(event);}} />;
}
