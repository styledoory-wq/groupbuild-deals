import { Reveal } from "./Reveal";

export function WhatIsSection() {
  return (
    <section className="relative z-20 px-4 -mt-[52px] sm:-mt-[64px]">
      {/* eager: card overlaps the hero and must be sharp on first paint */}
      <Reveal eager>
        <div className="gb-premium-surface rounded-[24px] p-5">
          <div className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-[#EAE5DC] text-[#31594B] text-[11px] font-extrabold mb-2.5">
            למה זה משתלם
          </div>
          <h2 className="text-[22px] font-extrabold text-[#0B1220] tracking-tight leading-snug">
            מה זה GroupBuild?
          </h2>
          <p className="mt-2 text-[14px] text-[#5B6573] leading-relaxed">
            מקום אחד לבנייה ולשיפוץ: חיפוש ספקים, הצעות מחיר וניהול פרויקט. אפשר לפנות לספק באופן עצמאי או להתאגד עם השכנים כדי לקבל מחיר קבוצתי.
          </p>

          <div
            className="mt-4 rounded-[22px] p-4 text-white space-y-2.5 shadow-[0_12px_28px_-16px_rgba(14,107,90,0.45)]"
            style={{ background: "linear-gradient(135deg, #31594B 0%, #537463 55%, #789386 100%)" }}
          >
            {[
              "דיירים בפרויקט / בניין",
              "ביקוש משותף לספק",
              "מחיר מוזל ושקוף",
            ].map((label, i) => (
              <div key={label} className="flex items-center gap-2.5 text-[14px] font-bold">
                <span className="h-7 w-7 rounded-[10px] bg-white/15 inline-flex items-center justify-center text-[12px]">
                  {i + 1}
                </span>
                {label}
              </div>
            ))}
            <p className="text-[12px] font-semibold text-white/80 pr-9 pt-1">
              כשיש ביקוש משותף, אפשר להשיג תנאים טובים יותר
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
