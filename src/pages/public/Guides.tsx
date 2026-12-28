import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { BookOpen, ChevronLeft, Search } from "lucide-react";
import { Seo } from "@/components/seo/Seo";
import { premiumCategoryImage, premiumStageImage } from "@/lib/premiumStageIcons";
import { GUIDE_META, GUIDE_TAXONOMY, guideForCategory, guidePath } from "@/lib/guides/guideCatalog";
import articlesData from "@/lib/guides/articles.json";

type Article = { title: string; summary: string; parts: { heading: string; text: string }[]; suppliers: string[]; subtopics: { id: string; title: string; text: string }[]; groupTip?: string };
const ARTICLES = articlesData as Record<string, Article>;
const catalogName = (id: string) => GUIDE_TAXONOMY[id]?.name ?? "ספקים בתחום";
const supplierPath = (id: string) => `/categories/${encodeURIComponent(id)}`;
const groupPath = (id: string) => `/resident/demand/new?category=${encodeURIComponent(id)}`;
const groupText = "בקבוצות רכישה בגרופבילד (GroupBuild) אפשר לרכז ביקוש עם שכנים וחברים ולבקש הצעה לפי כמות. השוו מפרט, תנאים ואחריות לפני החלטה; אין התחייבות להנחה.";

export default function Guides() {
  const { guideId } = useParams();
  const id = (guideId ?? "index").replace(/\.html$/, "");
  const { hash } = useLocation();
  const isIndex = id === "index";
  const article = Object.prototype.hasOwnProperty.call(ARTICLES, id) ? ARTICLES[id] : null;
  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return; }
    try { document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: "start" }); } catch { /* invalid hash */ }
  }, [id, hash]);

  const title = isIndex ? "מדריכי בנייה ושיפוצים" : article?.title ?? "המדריך לא נמצא";
  return (
    <div dir="rtl" className="min-h-[100dvh] bg-[var(--page-bg)] text-[var(--text-primary)]">
      <Seo title={`${title} | גרופבילד GroupBuild`} description={(article?.summary ?? "מרכז המדריכים של גרופבילד לבנייה ושיפוצים: בעלי מקצוע, תכנון, חומרי בניין וקבוצות רכישה.").slice(0, 160)} path={guidePath(id)} type={article ? "article" : "website"} noindex={!isIndex && !article} />
      <header className="mx-auto max-w-4xl px-5 pt-[max(20px,env(safe-area-inset-top))] pb-3 flex items-center justify-between border-b border-[#ded7cc]">
        <Link to="/residents" className="flex items-center gap-2 font-bold text-[var(--brand-primary)]">
          <img src="/brand/groupbuild-mark.png" alt="" width={32} height={32} className="object-contain" /> GroupBuild
        </Link>
        <Link to={guidePath()} className="text-sm font-semibold text-[var(--brand-primary)] min-h-11 inline-flex items-center">מרכז המדריכים</Link>
      </header>
      <main className="mx-auto max-w-4xl px-4 sm:px-6 py-6 pb-[max(48px,env(safe-area-inset-bottom))]">
        {isIndex ? <GuideIndex /> : article ? <GuideArticle id={id} article={article} /> : <section className="gb-premium-surface rounded-2xl p-6"><h1 className="text-xl font-bold">{title}</h1><Link className="text-[var(--brand-primary)] underline mt-3 inline-block" to={guidePath()}>לכל המדריכים</Link></section>}
      </main>
    </div>
  );
}

function GuideIndex() {
  const [query, setQuery] = useState("");
  const all = Object.entries(GUIDE_META);
  const terms = query.trim().toLowerCase();
  const results = useMemo(() => terms ? Object.entries(GUIDE_META).filter(([, m]) => (m.title + " " + m.summary).toLowerCase().includes(terms)) : [], [terms]);
  const roots = Object.entries(GUIDE_TAXONOMY).filter(([, c]) => !c.parent_id);
  return <>
    <div className="gb-premium-cta text-white rounded-3xl p-6 sm:p-9">
      <h1 className="text-2xl sm:text-3xl font-bold">מדריכי בנייה ושיפוצים</h1>
      <p className="mt-2 text-sm sm:text-base text-white/90 leading-relaxed">מה בוחרים, מתי מזמינים ואיך משווים הצעות. מדריכי גרופבילד לפי שלב העבודה והתחום שלך.</p>
    </div>
    <label className="relative flex items-center mt-4 gap-2 gb-premium-surface rounded-2xl px-4 h-12">
      <Search className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
      <input type="search" className="bg-transparent flex-1 outline-none min-w-0 text-sm" placeholder="חיפוש מדריך, למשל צבע או דלתות" aria-label="חיפוש מדריכים" value={query} onChange={event => setQuery(event.target.value)} />
    </label>
    {terms ? <section className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="תוצאות חיפוש">{results.length ? results.map(([id, meta]) => <GuideLink key={id} id={id} title={meta.title} summary={meta.summary} />) : <p>לא נמצאו מדריכים תואמים. נסו שם תחום אחר.</p>}</section> : <>
      <section className="mt-7">
        <h2 className="text-xl font-bold mb-3">מדריכים לפי שלב</h2>
        <div className="grid sm:grid-cols-2 gap-3">{all.filter(([,m]) => m.kind==="stage").map(([id,m]) => <GuideLink key={id} id={id} title={m.title} summary={m.summary} />)}</div>
      </section>
      {roots.map(([root, domain]) => (
        <section key={root} id={root} className="mt-8 scroll-mt-4">
          <h2 className="text-xl font-bold mb-3 border-s-2 border-[var(--champagne)] ps-3">{domain.name}</h2>
          {Object.entries(GUIDE_TAXONOMY).filter(([,c]) => c.parent_id === root).map(([child, category]) => {
            const topics = all.filter(([, m]) => m.kind === "topic" && m.categoryId && (m.categoryId === child || GUIDE_TAXONOMY[m.categoryId]?.parent_id === child));
            return <div key={child} id={child} className="scroll-mt-4 mb-5">
              <h3 className="font-bold text-base mb-2">{category.name}</h3>
              <div className="grid sm:grid-cols-2 gap-3">{topics.map(([id,m]) => <GuideLink key={id} id={id} title={m.title} summary={m.summary} />)}</div>
              {!topics.length && <Link to={supplierPath(child)} className="text-sm underline text-[var(--brand-primary)]">ספקים בתחום {category.name}</Link>}
            </div>;
          })}
        </section>
      ))}
    </>}
  </>;
}

function GuideLink({ id, title, summary }: { id: string; title: string; summary: string }) {
  return <Link to={guidePath(id)} className="gb-premium-surface rounded-2xl p-4 flex items-start gap-3 min-h-20">
    <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
    <div className="min-w-0 flex-1"><h3 className="font-bold leading-snug">{title}</h3><p className="text-sm text-[var(--text-secondary)] leading-relaxed mt-1 line-clamp-2">{summary}</p></div>
    <ChevronLeft className="h-5 w-5 self-center text-[var(--brand-primary)]" aria-hidden="true" />
  </Link>;
}

function GuideArticle({ id, article }: { id: string; article: Article }) {
  const meta = GUIDE_META[id];
  const firstCategory = article.suppliers[0];
  const image = meta?.kind === "stage" ? premiumStageImage(id) : premiumCategoryImage(firstCategory, firstCategory ? catalogName(firstCategory) : "");
  const [copyState, setCopyState] = useState("");
  const share = async () => {
    const url = `https://groupbuild.co.il${guidePath(id)}`;
    try {
      if (navigator.share) await navigator.share({ title: article.title, url });
      else { await navigator.clipboard.writeText(url); setCopyState("הקישור הועתק"); }
    } catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) setCopyState("אפשר להעתיק את הקישור משורת הכתובת."); }
  };
  return <article>
    <div className="gb-premium-cta rounded-3xl text-white grid grid-cols-[minmax(0,1fr)_minmax(0,0.65fr)] items-center p-4 sm:p-8 gap-2 sm:gap-5">
      <div><h1 className="text-[clamp(20px,4vw,32px)] leading-snug font-bold break-words">{article.title}</h1><p className="text-sm sm:text-base leading-relaxed mt-2 text-white/90">{article.summary}</p></div>
      <img src={image} alt="" width={240} height={200} className="w-full h-36 sm:h-52 object-contain" decoding="async" />
    </div>
    <div className="mt-4 gb-premium-surface rounded-3xl p-5 sm:p-8 space-y-6">
      {article.parts.map((part, i) => <section key={i}><h2 className="text-lg font-bold mb-2">{part.heading}</h2><p className="text-base leading-[1.9] text-[var(--text-secondary)]">{part.text}</p></section>)}
      <p className="text-sm leading-relaxed text-[var(--text-secondary)] border-t pt-4">המדריך נועד לתכנון והשוואת הצעות. החלטות מקצועיות, בטיחותיות או הנדסיות יש לקבל עם בעל מקצוע מוסמך ובהתאם לפרויקט.</p>
    </div>
    {!!article.suppliers.length && <section className="mt-6">
      <h2 className="text-xl font-bold mb-3">בעלי מקצוע ומוצרים בתחום</h2>
      <div className="grid sm:grid-cols-2 gap-3">{article.suppliers.map(cid => <div key={cid} className="gb-premium-surface rounded-2xl p-4 grid gap-2">
        <Link to={supplierPath(cid)} className="font-bold text-[var(--brand-primary)] min-h-11 flex items-center gap-2">ספקים בתחום {catalogName(cid)} <ChevronLeft className="h-4 w-4" /></Link>
        {guideForCategory(cid)?.guideId !== id && guideForCategory(cid)?.guideId !== "index" && <Link to={guideForCategory(cid)?.path ?? guidePath()} className="text-sm underline text-[var(--brand-primary)]">מדריך ממוקד בתחום</Link>}
        <Link to={groupPath(cid)} className="text-sm font-medium text-[var(--brand-primary)] underline">פתיחת בקשת רכישה קבוצתית</Link>
      </div>)}</div>
    </section>}
    {!!article.subtopics.length && <section className="mt-6">
      <h2 className="text-xl font-bold mb-3">התמחויות ומוצרים</h2>
      <div className="grid sm:grid-cols-2 gap-3">{article.subtopics.map(topic => <section key={topic.id} id={topic.id} className="gb-premium-surface rounded-2xl p-4 scroll-mt-4">
        <h3 className="font-bold text-base">{topic.title}</h3><p className="text-sm text-[var(--text-secondary)] leading-relaxed mt-2">{topic.text}</p>
        <div className="flex flex-wrap gap-3 mt-3 text-sm font-medium text-[var(--brand-primary)]"><Link className="underline" to={supplierPath(topic.id)}>ספקים בתחום</Link><Link className="underline" to={groupPath(topic.id)}>קבוצת רכישה</Link></div>
      </section>)}</div>
    </section>}
    <section className="mt-6 gb-premium-cta rounded-3xl p-5 sm:p-7 text-white">
      <h2 className="text-xl font-bold">קבוצות רכישה בגרופבילד</h2>
      {article.groupTip && <p className="mt-2 leading-relaxed">{article.groupTip}</p>}<p className="mt-2 text-sm leading-relaxed text-white/90">{groupText}</p>
      <div className="flex flex-wrap gap-2 mt-4">
        <button type="button" onClick={share} className="gb-gold-surface rounded-xl px-4 min-h-11 font-bold text-sm">שתפו עם שכנים וחברים</button>
        {firstCategory && <Link to={groupPath(firstCategory)} className="border border-white/40 rounded-xl px-4 min-h-11 inline-flex items-center font-bold text-sm">פתיחת בקשה</Link>}
      </div><p role="status" className="text-sm mt-2">{copyState}</p>
    </section>
    <div className="flex flex-wrap gap-4 mt-6 text-sm text-[var(--brand-primary)]">
      <a href={`https://www.google.com/search?q=${encodeURIComponent(article.title + " מדריך השוואת הצעות")}`} target="_blank" rel="noopener noreferrer" className="underline">מידע נוסף בגוגל</a>
      <Link to={guidePath()} className="underline">לכל מדריכי GroupBuild</Link>
    </div>
  </article>;
}
