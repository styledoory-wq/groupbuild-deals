import { useApp } from "@/store/AppStore";
import { localCatalogSearch } from "@/lib/searchCatalog";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { Search as SearchIcon, X, Store, FolderTree, MapPin, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { logSearchQuery } from "@/lib/analytics";
import { iconForCategory } from "@/lib/categoryIcons";

type Hit = {
  result_type: "category" | "supplier" | "city";
  id: string;
  name: string;
  subtitle: string | null;
  slug: string | null;
  icon: string | null;
  supplier_count: number | null;
  score: number | null;
};

const POPULAR = ["חשמלאי", "דלתות", "מזגן", "סולארי", "ריצוף", "מטבחים", "פרגולה"];

/**
 * Global search bar with autocomplete — searches categories, suppliers, and cities
 * in a single query. Fully public (no auth required).
 *
 * On mobile, the focused search is rendered as a full-screen portal so page content
 * never appears above it or under it while the keyboard is open.
 */
export function GlobalSearchBar({
  variant = "hero",
  placeholder = 'חפש בעברית: "חשמלאי בצפת", "דלתות פנים", "מטבחים"...',
}: {
  variant?: "hero" | "compact" | "landing";
  placeholder?: string;
}) {
  const { t: tr, dir: localeDir } = useLocale();
  const { categories } = useApp();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [maxH, setMaxH] = useState<number>(420);
  const [mobileSearch, setMobileSearch] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const term = q.trim();

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const update = () => setMobileSearch(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!(open && mobileSearch)) return;
    const previousHtml = document.documentElement.style.overflow;
    const previous = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previousHtml;
      document.body.style.overflow = previous;
    };
  }, [mobileSearch, open]);

  const mobileActive = open && mobileSearch;

  useEffect(() => {
    if (!mobileActive) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [mobileActive]);

  // Recompute dropdown max-height from the visual viewport so it fits above the
  // on-screen keyboard on iOS (dvh doesn't shrink when the keyboard opens).
  useEffect(() => {
    if (!open) return;
    const compute = () => {
      const vv = window.visualViewport;
      const viewportBottom = (vv?.offsetTop ?? 0) + (vv?.height ?? window.innerHeight);
      const rect = wrapRef.current?.getBoundingClientRect();
      const inputBottom = rect ? rect.bottom : 120;
      const available = viewportBottom - inputBottom - 12;
      setMaxH(Math.min(mobileSearch ? 560 : 420, Math.max(96, available)));
    };
    compute();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", compute);
    vv?.addEventListener("scroll", compute);
    window.addEventListener("resize", compute);
    return () => {
      vv?.removeEventListener("resize", compute);
      vv?.removeEventListener("scroll", compute);
      window.removeEventListener("resize", compute);
    };
  }, [mobileSearch, open]);

  useEffect(() => {
    if (!term) { setHits([]); return; }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc("search_global", { _q: term });
      if (cancelled) return;
      const remote = (data ?? []) as Hit[];
      const local: Hit[] = localCatalogSearch(categories, term).map(c => ({result_type:"category",id:c.id,name:c.name,subtitle:c.path,slug:null,icon:c.icon,supplier_count:null,score:c.score}));
      const results = [...remote, ...local.filter(c=>!remote.some(r=>r.result_type==="category" && r.id===c.id))].slice(0,24);
      setHits(results);
      setLoading(false);
      void logSearchQuery(term, results.length);
    }, 220);
    return () => { cancelled = true; clearTimeout(t); };
  }, [term, categories]);

  // Outside click / touch closes dropdown.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (wrapRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [open]);

  // Close dropdown on any route change (back button, deep link, tab nav).
  useEffect(() => {
    setOpen(false);
    inputRef.current?.blur();
  }, [location.pathname, location.search]);

  const grouped = useMemo(() => ({
    categories: hits.filter((h) => h.result_type === "category").slice(0, 6),
    suppliers: hits.filter((h) => h.result_type === "supplier").slice(0, 6),
    cities: hits.filter((h) => h.result_type === "city").slice(0, 4),
  }), [hits]);

  const closeAndBlur = () => {
    setOpen(false);
    inputRef.current?.blur();
  };

  const goTo = (h: Hit) => {
    void logSearchQuery(term, hits.length, { id: h.id, type: h.result_type });
    setQ("");
    closeAndBlur();
    if (h.result_type === "supplier") navigate(`/supplier/${h.slug ?? h.id}`);
    else if (h.result_type === "category") navigate(`/category/${h.slug ?? h.id}`);
    else if (h.result_type === "city") navigate(`/search?q=${encodeURIComponent(h.name)}`);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term) return;
    if (hits[0]) { goTo(hits[0]); return; }
    closeAndBlur();
    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const heroCls = variant === "landing" ? "h-14 leading-[56px] text-[15px] rounded-full shadow-[0_6px_18px_-8px_rgba(25,60,42,0.24)]" : variant === "hero"
    ? "h-14 leading-[56px] text-[16px] rounded-[20px] shadow-[0_8px_24px_-8px_rgba(10,31,61,0.18)]"
    : "h-12 leading-[48px] text-[15px] rounded-[16px]";

  const dropdown = open ? (
      <div
        dir={localeDir}
        style={{ maxHeight: maxH }}
        className="absolute inset-x-0 top-full z-50 mt-2 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-card shadow-floating"
      >
        {!term ? (
          <div className="p-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{tr("חיפושים פופולריים")}</p>
            <div className="flex flex-wrap gap-2">
              {POPULAR.map((p) => (
                <button
                  key={tr(p)}
                  type="button"
                  onClick={() => { setQ(p); inputRef.current?.focus(); }}
                  className="inline-flex h-8 items-center justify-center rounded-full bg-background px-3.5 text-[12px] font-semibold leading-none text-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
                >
                  {tr(p)}
                </button>
              ))}
            </div>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 p-6 text-center text-[13px] text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> מחפש...
          </div>
        ) : hits.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-[13px] text-muted-foreground">לא נמצאו תוצאות ל־"{term}"</p>
            <p className="mt-1 text-[11px] text-muted-foreground/70">נסה מילה קרובה או ראה את כל הקטגוריות</p>
          </div>
        ) : (
          <div className="py-2">
            {grouped.categories.length > 0 && (
              <Section title={tr("קטגוריות")}>
                {grouped.categories.map((h) => {
                  const CategoryIcon = iconForCategory(h.id, h.name) ?? FolderTree;
                  return (
                  <button key={`c-${h.id}`} onClick={() => goTo(h)} className="flex w-full items-center gap-3 px-4 py-2.5 text-right hover:bg-background">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                      <CategoryIcon className="h-4 w-4" strokeWidth={2} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-[14px] font-bold text-foreground">{tr(h.name)}</p>
                    </div>
                    {typeof h.supplier_count === "number" && h.supplier_count > 0 && (
                      <span className="shrink-0 text-[11px] font-semibold text-secondary">{h.supplier_count} {tr("ספקים")}</span>
                    )}
                  </button>
                  );
                })}
              </Section>
            )}
            {grouped.suppliers.length > 0 && (
              <Section title={tr("ספקים")}>
                {grouped.suppliers.map((h) => (
                  <button key={`s-${h.id}`} onClick={() => goTo(h)} className="flex w-full items-center gap-3 px-4 py-2.5 text-right hover:bg-background">
                    <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-background">
                      {h.icon ? <img src={h.icon} alt={h.name} className="h-full w-full object-cover" /> : <Store className="h-4 w-4 text-muted-foreground" />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-[14px] font-bold text-foreground">{h.result_type === "category" ? tr(h.name) : h.name}</p>
                      {h.subtitle && <p className="truncate text-[11px] text-muted-foreground">{h.subtitle}</p>}
                    </div>
                  </button>
                ))}
              </Section>
            )}
            {grouped.cities.length > 0 && (
              <Section title="ערים">
                {grouped.cities.map((h) => (
                  <button key={`ci-${h.id}`} onClick={() => goTo(h)} className="flex w-full items-center gap-3 px-4 py-2.5 text-right hover:bg-background">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-background">
                      <MapPin className="h-4 w-4 text-secondary" />
                    </span>
                    <p className="flex-1 text-[14px] font-bold text-foreground">{h.result_type === "category" ? tr(h.name) : h.name}</p>
                  </button>
                ))}
              </Section>
            )}
            <div className="flex justify-between border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
              <span>{hits.length} תוצאות</span>
              <Link onClick={closeAndBlur} to={`/search?q=${encodeURIComponent(term)}`} className="font-bold text-secondary">ראה הכל ←</Link>
            </div>
          </div>
        )}
      </div>
  ) : null;

  const searchShell = (
    <div
      ref={wrapRef}
      className={
        mobileActive
          ? "absolute left-4 right-4 top-[calc(env(safe-area-inset-top)+12px)]"
          : `relative w-full ${open ? "z-[1000]" : ""}`
      }
      dir={localeDir}
    >
      <form onSubmit={onSubmit} className="relative">
        {variant === "landing" ? <button type="submit" aria-label={tr("חיפוש")} className="absolute left-0 top-0 z-10 h-14 w-14 rounded-l-full bg-[#173e30] text-white flex items-center justify-center"><SearchIcon className="h-6 w-6" strokeWidth={2}/></button> : <SearchIcon className="pointer-events-none absolute right-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-muted-foreground" strokeWidth={2} />}
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => {
            setOpen(true);
            if (!window.matchMedia("(max-width: 768px)").matches) {
              // Desktop/tablet: keep the existing scroll behavior for long pages.
              setTimeout(() => {
                wrapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }, 250);
            }
          }}
          placeholder={tr(placeholder)}
          className={
            `w-full border border-border bg-card font-medium text-foreground ` +
            `placeholder:text-muted-foreground/65 focus:border-secondary focus:outline-none ` +
            `focus:ring-[3px] focus:ring-secondary/15 ` +
            /* Vertical centering + avoid iOS glyph clipping */
            `box-border py-0 leading-[inherit] appearance-none ` +
            /* Room for search icon (right) and clear button (left) */
            `${variant === "landing" ? (q ? "pr-4 pl-24" : "pr-4 pl-16") : q ? "pr-12 pl-12" : "pr-12 pl-4"} ` +
            heroCls
          }
          style={{ WebkitAppearance: "none" }}
        />
        {q && (
          <button
            type="button"
            onClick={() => { setQ(""); inputRef.current?.focus(); }}
            className={`absolute ${variant === "landing" ? "left-16" : "left-3"} top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-background`}
            aria-label={tr("נקה")}
          >
            <X className="h-4 w-4 text-muted-foreground" strokeWidth={2.4} />
          </button>
        )}
      </form>

      {dropdown}
    </div>
  );

  if (mobileActive) {
    return (
      <>
        <div aria-hidden className={variant === "compact" ? "h-12" : "h-14"} />
        {createPortal(
          <div dir={localeDir} className="fixed inset-0 z-[9999] bg-background">
            {searchShell}
          </div>,
          document.body,
        )}
      </>
    );
  }

  return searchShell;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="px-4 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{title}</div>
      {children}
    </div>
  );
}
