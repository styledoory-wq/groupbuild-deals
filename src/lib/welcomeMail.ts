import { supabase } from "@/integrations/supabase/client";

const inFlight = new Set<string>();
export async function requestPendingWelcome(userId: string, email: string): Promise<void> {
  const key = "gb_welcome_pending:" + userId;
  try {
    if (!email || localStorage.getItem(key) !== "1" || inFlight.has(userId)) return;
    inFlight.add(userId);
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || session?.user.id !== userId || !session.user.email_confirmed_at) return;
      const { data, error } = await supabase.functions.invoke("send-transactional-email", {
        body: { templateName: "user-welcome", recipientEmail: session.user.email, idempotencyKey: "welcome-" + userId },
      });
      if (!error && data?.success === true) localStorage.removeItem(key);
    } finally { inFlight.delete(userId); }
  } catch (error) { console.warn("[welcome] request failed", error); }
}
