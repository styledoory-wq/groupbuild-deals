import { useLocale } from "@/lib/i18n/LocaleProvider";
import { BookOpen, ChevronLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { guidePath } from "@/lib/guides/guideCatalog";

type Guide = { path: string; title: string; summary: string };

export function ContextGuideCard({ guide, heading = "כדאי לדעת בשלב הזה" }: { guide: Guide | null; heading?: string }) {
  const { t: tr, dir } = useLocale();
  if (!guide) return null;
  return (
    <section className="gb-premium-surface rounded-3xl p-4" aria-label={tr(heading)}>
      <div className="flex items-center gap-2 text-[var(--brand-primary)] font-bold mb-2">
        <BookOpen className="h-5 w-5 shrink-0" aria-hidden="true" /> {tr(heading)}
      </div>
      <h3 className="font-bold text-base leading-snug">{tr(guide.title)}</h3>
      <p className="text-sm text-[var(--text-secondary)] leading-relaxed mt-2">{tr(guide.summary)}</p>
      <div className="flex items-center flex-wrap gap-3 mt-3">
        <Link to={guide.path} className="gb-premium-cta text-white rounded-xl min-h-11 px-4 inline-flex items-center gap-1 text-sm font-bold">{tr("למדריך")} <ChevronLeft className="h-4 w-4 ltr:rotate-180" aria-hidden="true" />
        </Link>
        <Link to={guidePath()} className="min-h-11 inline-flex items-center text-sm font-medium text-[var(--brand-primary)]">{tr("כל המדריכים")}</Link>
      </div>
    </section>
  );
}
