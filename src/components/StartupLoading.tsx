import { useEffect, useState } from "react";
import { useLocale } from "@/lib/i18n/LocaleProvider";

// Capture the inline mark before React replaces the initial HTML. No extra
// image request and no change in size/position during the boot handoff.
const bootMark = typeof document !== "undefined"
  ? document.querySelector<HTMLImageElement>("#gb-entry-loading img")?.src
  : undefined;

export function StartupLoading() {
  const { language } = useLocale();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 7000);
    return () => window.clearTimeout(timer);
  }, []);
  const strings = language === "en"
    ? ["Loading…", "Loading is taking longer than usual.", "Try again"]
    : language === "ar"
      ? ["جارٍ التحميل…", "يستغرق التحميل وقتًا أطول من المعتاد.", "حاول مجددًا"]
      : ["טוען...", "הטעינה מתארכת מהרגיל.", "נסו שוב"];
  return (
    <div className="gb-startup-screen" role="status" aria-live="polite">
      <img src={bootMark || "/brand/groupbuild-mark.png"} alt="" width={110} height={79} className="gb-startup-mark" />
      <div className="gb-startup-details">
        <strong className="gb-startup-name">GroupBuild</strong>
        <div className="gb-startup-track" aria-hidden="true"><span /></div>
        <span className="gb-startup-message">{slow ? strings[1] : strings[0]}</span>
        {slow && <button type="button" className="gb-startup-retry" onClick={() => window.location.reload()}>{strings[2]}</button>}
      </div>
    </div>
  );
}
