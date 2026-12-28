import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

type Article = { title: string; summary: string; parts: {heading: string; text: string}[]; suppliers: string[]; subtopics: {id: string; title: string; text: string}[]; groupTip?: string };
type Index = { guides: Record<string, {title: string; summary: string; kind: string; categoryId: string | null}>; taxonomy: Record<string, {name: string; parent_id: string | null}>; categories: Record<string, {guideId: string; anchor: string | null}> };
const base = "https://groupbuild.co.il";
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const guide = (id: string) => "/guides/" + encodeURIComponent(id) + ".html";
const cat = (id: string) => "/categories/" + encodeURIComponent(id);
const demand = (id: string) => "/resident/demand/new?category=" + encodeURIComponent(id);
const link = (href: string, label: string) => `<a href="${esc(href)}">${esc(label)}</a>`;
const css = "*,*::before,*::after{box-sizing:border-box}body{margin:0;background:#f7f5ef;color:#17382c;font:16px/1.8 Arial, sans-serif}header,main{max-width:900px;margin:auto;padding:20px}header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ddd7ca;gap:12px}header a{display:flex;gap:8px;align-items:center;text-decoration:none}h1,h2,h3{line-height:1.35}h1{font-size:clamp(25px,5vw,38px);margin:0}h2{font-size:23px}h3{font-size:18px;margin:0}p{margin:8px 0}a{color:#205940;font-weight:600;overflow-wrap:anywhere}.hero{background:#174735;color:#fff;border-radius:24px;padding:28px}.hero p{color:#f0f4ef}.card{background:#fffdf7;border:1px solid #e3ded2;padding:18px;border-radius:18px;margin:12px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px}.grid .card{margin:0}.actions{display:flex;gap:14px;flex-wrap:wrap;margin-top:12px}.legal{font-size:14px;color:#53625a}.cta{background:#174735;color:white;padding:20px;border-radius:18px;margin-top:24px}.cta a{color:white}section[id]{scroll-margin-top:20px}";
export function generateGuides(outDir: string) {
  const root = resolve(process.cwd(), "src/lib/guides");
  const index: Index = JSON.parse(readFileSync(resolve(root, "index.json"), "utf8"));
  const articles: Record<string, Article> = JSON.parse(readFileSync(resolve(root,"articles.json"),"utf8"));
  const out = resolve(outDir,"guides"); mkdirSync(out,{recursive:true});
  function page(id: string,title: string,summary: string,body: string) {
    const name = title + " | גרופבילד GroupBuild"; const canonical = base+guide(id);
    const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(name)}</title><meta name="description" content="${esc(summary.slice(0,160))}"><link rel="canonical" href="${canonical}"><meta property="og:title" content="${esc(name)}"><meta property="og:description" content="${esc(summary.slice(0,160))}"><meta property="og:url" content="${canonical}"><meta property="og:type" content="${id==="index"?"website":"article"}"><style>${css}</style></head><body><header><a href="/residents"><img width="32" height="32" src="/brand/groupbuild-mark.png" alt="">GroupBuild</a>${link(guide("index"),"מרכז המדריכים")}</header><main>${body}</main></body></html>`;
    writeFileSync(resolve(out,id+".html"),html);
  }
  const all = Object.entries(index.guides);
  const tile = ([id,m]: [string,Index["guides"][string]]) => `<div class="card"><h3>${link(guide(id),m.title)}</h3><p>${esc(m.summary)}</p></div>`;
  const indexTitle = "מדריכי בנייה ושיפוצים";
  const intro = "מה בוחרים, מתי מזמינים ואיך משווים הצעות. מדריכי גרופבילד לפי שלב העבודה והתחום שלך.";
  const groups = Object.entries(index.taxonomy).filter(([id,c])=> !c.parent_id || (!index.taxonomy[c.parent_id]?.parent_id));
  const groupsHtml = groups.map(([id,c]) => {
    const matches = all.filter(([,m]) => m.kind==="topic" && m.categoryId && (m.categoryId===id || index.taxonomy[m.categoryId]?.parent_id===id));
    return `<section id="${esc(id)}"><h2>${esc(c.name)}</h2><div class="grid">${matches.map(tile).join("")}</div>${link(cat(id),"ספקים בתחום "+c.name)}</section>`;
  }).join("");
  page("index",indexTitle,intro,`<div class="hero"><h1>${indexTitle}</h1><p>${intro}</p></div><h2>מדריכים לפי שלב</h2><div class="grid">${all.filter(([,m])=>m.kind==="stage").map(tile).join("")}</div>${groupsHtml}`);
  for(const [id,a] of Object.entries(articles)) {
    const parts = a.parts.map(p=>`<section><h2>${esc(p.heading)}</h2><p>${esc(p.text)}</p></section>`).join("");
    const actions = (cid: string) => `<div class="actions">${link(cat(cid),"ספקים בתחום")}${link(demand(cid),"פתיחת בקשת רכישה קבוצתית")}</div>`;
    const suppliers = a.suppliers.map(cid=>`<div class="card"><h3>${esc(index.taxonomy[cid]?.name ?? "ספקים בתחום")}</h3>${actions(cid)}</div>`).join("");
    const subtopics = a.subtopics.map(t=>`<section class="card" id="${esc(t.id)}"><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p>${actions(t.id)}</section>`).join("");
    page(id,a.title,a.summary,`<article><div class="hero"><h1>${esc(a.title)}</h1><p>${esc(a.summary)}</p></div><div class="card">${parts}<p class="legal">המדריך נועד לתכנון והשוואת הצעות. החלטות מקצועיות ובטיחותיות מחייבות בעל מקצוע מוסמך ובהתאם לפרויקט.</p></div>${suppliers?`<h2>בעלי מקצוע ומוצרים בתחום</h2><div class="grid">${suppliers}</div>`:""}${subtopics?`<h2>התמחויות ומוצרים</h2><div class="grid">${subtopics}</div>`:""}<section class="cta"><h2>קבוצות רכישה בגרופבילד</h2><p>${esc(a.groupTip ?? "")}</p><p>בקבוצות רכישה בגרופבילד (GroupBuild) אפשר לרכז ביקוש עם שכנים וחברים ולבקש הצעה לפי כמות. השוו מפרט, תנאים ואחריות לפני החלטה; אין התחייבות להנחה.</p>${a.suppliers[0]?link(demand(a.suppliers[0]),"פתיחת בקשה"): ""}</section><div class="actions">${link("https://wa.me/?text="+encodeURIComponent(a.title+" "+base+guide(id)),"שתפו עם שכנים וחברים")}${link("https://www.google.com/search?q="+encodeURIComponent(a.title+" מדריך השוואת הצעות"),"מידע נוסף בגוגל")}${link(guide("index"),"לכל מדריכי GroupBuild")}</div></article>`);
  }
  console.log(`[guides] generated ${Object.keys(articles).length+1} public pages`);
}
