import { supabase } from "@/integrations/supabase/client";

const inFlight = new Set<string>();
const signupInFlight = new Set<string>();
type SignupRole = "resident" | "supplier";
export function markPendingSignupNotice(userId: string, role: SignupRole) {
  try { localStorage.setItem("gb_signup_notice:" + userId, role); } catch { /* storage may be blocked */ }
}
export async function requestPendingSignupNotice(userId: string, explicitRole?: SignupRole): Promise<void> {
  const key = "gb_signup_notice:" + userId;
  try {
    let role: string | null | undefined = explicitRole;
    if (!role) role = localStorage.getItem(key);
    if ((role !== "resident" && role !== "supplier") || signupInFlight.has(userId)) return;
    signupInFlight.add(userId);
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || session?.user.id !== userId || !session.user.email_confirmed_at) return;
      const { data, error } = await supabase.functions.invoke("notify-admin", {
        body: {
          event: role === "supplier" ? "new_supplier" : "new_resident",
          title: role === "supplier" ? "ספק חדש נרשם" : "דייר חדש נרשם",
          details: {},
          registrationNotice: true,
        },
      });
      if (!error && data?.success === true) localStorage.removeItem(key);
    } finally { signupInFlight.delete(userId); }
  } catch (error) { console.warn("[signup notice] request failed", error); }
}
export async function requestPendingWelcome(userId: string, email: string): Promise<void> {
  void requestPendingSignupNotice(userId);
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
