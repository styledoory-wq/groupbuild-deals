import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { withTimeout } from "@/lib/safeAsync";
import { parseMembershipStatus } from "@/lib/supplierMembership";

export function SupplierMembershipStatus({ userId }: { userId?: string }) {
  const status = useQuery({
    queryKey: ["supplier-membership-status", userId],
    enabled: !!userId,
    retry: false,
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      // Query is scoped to the current signed-in account by the server.
      const { data: session, error: sessionError } = await withTimeout(supabase.auth.getSession(), "בדיקת התחברות");
      if (sessionError || session.session?.user.id !== userId) throw new Error("Session changed");
      const { data, error } = await withTimeout(supabase.rpc("get_my_supplier_membership" as never), "טעינת מצב מנוי");
      if (error) throw error;
      const { data: after, error: afterError } = await withTimeout(supabase.auth.getSession(), "בדיקת חשבון");
      if (afterError || after.session?.user.id !== userId) throw new Error("Session changed");
      return parseMembershipStatus(data);
    },
  });
  const value = status.isError || status.isFetching ? undefined : status.data;
  const expired = value && (value.state === "trial" || value.state === "active") && Date.parse(value.ends_at) <= Date.now();
  const date = value && (value.state === "trial" || value.state === "active")
    ? new Intl.DateTimeFormat("he-IL",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jerusalem"}).format(new Date(value.ends_at)) : null;
  return (
    <section className="sp-card sp-card--pad space-y-2" dir="rtl" aria-live="polite">
      <div className="flex items-center gap-2"><ShieldCheck size={20} className="text-[#0E6B5A]" aria-hidden="true"/><h2 className="text-lg font-extrabold">מצב המנוי</h2></div>
      {status.isFetching ? <p className="text-sm text-muted-foreground">בודקים את מצב החשבון…</p> :
       !value || expired ? <><p className="text-sm text-muted-foreground">לא ניתן לאמת כרגע את מצב המנוי. הרשאות החשבון הקיימות אינן משתנות.</p><button type="button" className="text-sm min-h-10 font-bold text-[#0E6B5A]" onClick={() => void status.refetch()}>רענון מצב</button></> :
       value.state === "prelaunch" ? <p className="text-sm">מערכת המנויים טרם הופעלה. החשבון ממשיך לעבוד כרגיל.</p> :
       value.state === "unavailable" ? <p className="text-sm">אין מסלול פעיל בחשבון זה.</p> :
       value.state === "free" ? <p className="text-sm font-bold">מסלול חינם</p> :
       <><p className="text-xl font-bold">{value.state === "trial" ? "פרימיום במתנה" : value.plan === "premium" ? "פרימיום" : "עסקי"}</p>
       <p className="text-sm">בתוקף עד {date}</p>{value.state === "trial" && <p className="text-sm text-muted-foreground">ההטבה אינה מתחדשת ואינה יוצרת חיוב.</p>}</>}
    </section>
  );
}
