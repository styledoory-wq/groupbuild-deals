import { useEffect, useState, type ReactNode } from "react";
import { Star, MessageSquare } from "lucide-react";
import { ErrorState } from "@/components/ds";
import { SupplierEmpty, SupplierPage, SupplierSection, SupplierSkeleton } from "@/components/supplier/SupplierUI";
import { supabase } from "@/integrations/supabase/client";
import { isShowcase, SHOWCASE_REVIEWS, SHOWCASE_SUPPLIER } from "@/lib/showcase";

type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  user_id: string;
};

export default function SupplierReviews() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [supplierId, setSupplierId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [reviewerNames, setReviewerNames] = useState<Record<string, string>>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (isShowcase()) {
          if (!cancelled) {
            setSupplierId(SHOWCASE_SUPPLIER.id);
            setReviews(SHOWCASE_REVIEWS.map(({ reviewer, ...r }) => r));
            setReviewerNames(Object.fromEntries(SHOWCASE_REVIEWS.map((r) => [r.user_id, r.reviewer])));
            setLoading(false);
          }
          return;
        }
        const { data: sessionData } = await supabase.auth.getSession();
        const session = sessionData.session;
        if (!session) {
          if (!cancelled) {
            setError("יש להתחבר כדי לצפות בביקורות.");
            setLoading(false);
          }
          return;
        }

        const email = session.user.email ?? "";
        const byUser = await supabase
          .from("suppliers")
          .select("id")
          .eq("user_id", session.user.id)
          .maybeSingle();

        let sid = byUser.data?.id ?? null;
        if (!sid && email) {
          const byEmail = await supabase
            .from("suppliers")
            .select("id")
            .ilike("email", email)
            .maybeSingle();
          sid = byEmail.data?.id ?? null;
        }

        if (!sid) {
          if (!cancelled) {
            setSupplierId(null);
            setReviews([]);
            setLoading(false);
          }
          return;
        }
        if (!cancelled) setSupplierId(sid);

        const { data: rev, error: revErr } = await supabase
          .from("reviews")
          .select("id, rating, comment, created_at, user_id")
          .eq("supplier_id", sid)
          .order("created_at", { ascending: false });

        if (revErr) throw revErr;
        if (!cancelled) setReviews(rev ?? []);

        const ids = Array.from(new Set((rev ?? []).map((r) => r.user_id)));
        if (ids.length) {
          const { data: profs } = await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", ids);
          if (!cancelled && profs) {
            const map: Record<string, string> = {};
            profs.forEach((p) => { map[p.id] = p.full_name || "דייר"; });
            setReviewerNames(map);
          }
        }
      } catch (e) {
        console.error("[SupplierReviews] load error", e);
        if (!cancelled) setError(e instanceof Error ? e.message : "שגיאה בטעינת הביקורות");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [attempt]);

  const total = reviews.length;
  const avg = total ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / total) * 10) / 10 : 0;
  const dist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
  }));
  const denom = total || 1;

  const page = (children: ReactNode) => (
    <SupplierPage title="ביקורות ומוניטין" subtitle="המוניטין שלך בעיני הדיירים" back="/supplier" narrow>
      {children}
    </SupplierPage>
  );

  if (loading) return page(<SupplierSkeleton height={120} />);
  if (error) return page(<ErrorState title="לא ניתן לטעון ביקורות" description={error} onRetry={() => { setError(null); setLoading(true); setAttempt((n) => n + 1); }} />);
  if (!supplierId) {
    return page(<SupplierEmpty icon={<MessageSquare />} title="חסר פרופיל ספק" description="השלם את פרטי הספק כדי לקבל ביקורות מדיירים." />);
  }

  const stars = (rating: number, size: string) => (
    <span className="inline-flex items-center gap-0.5 shrink-0" role="img" aria-label={`${rating} מתוך 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden="true" className={`${size} ${i <= Math.round(rating) ? "fill-[#b48a3c] text-[#b48a3c]" : "text-[#d9d3c6]"}`} />
      ))}
    </span>
  );

  return page(
    <>
      {total > 0 && (
        <section className="sp-card sp-card--pad flex items-center gap-5">
          <div className="text-center shrink-0">
            <div className="text-[40px] font-extrabold leading-none tabular-nums">{avg}</div>
            <div className="mt-1.5">{stars(avg, "h-4 w-4")}</div>
            <p className="text-[12px] text-muted-foreground mt-1">{total} ביקורות</p>
          </div>
          <div className="flex-1 space-y-1.5 min-w-0">
            {dist.map((d) => (
              <div key={d.star} className="flex items-center gap-2 text-[12px] text-muted-foreground">
                <span className="w-3 tabular-nums">{d.star}</span>
                <div className="sp-progress flex-1"><div style={{ width: `${(d.count / denom) * 100}%` }} /></div>
                <span className="w-6 text-end tabular-nums">{d.count}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {reviews.length === 0 ? (
        <SupplierEmpty
          icon={<MessageSquare />}
          title="עדיין אין ביקורות לספק זה"
          description="ביקורות יופיעו כאן לאחר שדיירים שהשתתפו בעסקה ידרגו את השירות."
        />
      ) : (
        <SupplierSection title="ביקורות אחרונות">
          <div className="sp-card sp-divided">
            {reviews.map((r) => (
              <article key={r.id} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 dir="auto" className="font-bold text-[14px]">{reviewerNames[r.user_id] || "דייר"}</h3>
                  {stars(r.rating, "h-3.5 w-3.5")}
                </div>
                {r.comment && <p dir="auto" className="text-[13px] leading-relaxed mt-1.5">{r.comment}</p>}
                <p className="text-[11.5px] text-muted-foreground mt-2">{new Date(r.created_at).toLocaleDateString("he-IL")}</p>
              </article>
            ))}
          </div>
        </SupplierSection>
      )}
    </>,
  );
}
