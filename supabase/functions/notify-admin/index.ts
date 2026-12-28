// Sends a notification to the admin notification email (if configured).
// Queues configured notifications; never treats enqueueing as actual email delivery.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { requireAuthUser } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type EventType =
  | "new_resident"
  | "new_supplier"
  | "deal_interest"
  | "waitlist_lead";

interface Payload {
  event: EventType;
  title: string;
  details: Record<string, unknown>;
  registrationNotice?: boolean;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Any authenticated user may notify — anonymous callers rejected.
  const auth = await requireAuthUser(req);
  if (!auth.ok) return auth.response;

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    const body = (await req.json()) as Payload;
    if (!body?.event || !body?.title) {
      return json({ error: "missing event/title" }, 400);
    }
    if (!["new_resident", "new_supplier", "deal_interest", "waitlist_lead"].includes(body.event)) {
      return json({ error: "invalid_event" }, 400);
    }


    // For a delayed signup notification, derive the identity and role from the
    // authenticated account rather than accepting browser-supplied contact data.
    let registrationKey: string | null = null;
    if (body.registrationNotice || ["new_resident", "new_supplier"].includes(body.event)) {
      if (auth.isServiceRole || !["new_resident", "new_supplier"].includes(body.event)) return json({ error: "invalid_registration_notice" }, 400);
      const { data: verified, error: verifiedError } = await admin.auth.admin.getUserById(auth.userId);
      if (verifiedError || !verified?.user?.email_confirmed_at) return json({ error: "registration_unconfirmed" }, 403);
      const expectedRole = body.event === "new_supplier" ? "supplier" : "resident";
      const [{ data: profile, error: profileError }, { data: role, error: roleError }] = await Promise.all([
        admin.from("profiles").select("full_name,email,phone,city,business_name,user_type,created_at").eq("id", auth.userId).eq("is_deleted", false).maybeSingle(),
        admin.from("user_roles").select("role").eq("user_id", auth.userId).eq("role", expectedRole).maybeSingle(),
      ]);
      if (profileError || roleError || !profile || !role) return json({ error: "registration_unavailable" }, 503);
      // Only recent registrations are eligible for the delayed-notice path.
      const age = Date.now() - new Date(profile.created_at).getTime();
      if (!Number.isFinite(age) || age < 0 || age > 30 * 24 * 60 * 60 * 1000) return json({ success: true, skipped: "registration_expired", delivered: false });
      body.title = expectedRole === "supplier" ? "ספק חדש נרשם" : "דייר חדש נרשם";
      body.details = { full_name: profile.full_name, email: auth.email ?? profile.email, phone: profile.phone, city: profile.city, business_name: profile.business_name, role: expectedRole };
      registrationKey = "admin-registration-" + auth.userId;
      const { data: prior, error: priorError } = await admin.from("email_send_log").select("id").eq("message_id", registrationKey).eq("status", "sent").limit(1).maybeSingle();
      if (priorError) return json({ error: "notification_status_unavailable" }, 503);
      if (prior) return json({ success: true, delivered: true, alreadySent: true });
    }

    // Read current admin settings
    const { data: settings, error: settingsError } = await admin
      .from("admin_settings")
      .select("*")
      .limit(1)
      .maybeSingle();
    if (settingsError) return json({ error: "notification_settings_unavailable" }, 503);

    const shouldNotify =
      (body.event === "new_resident" && settings?.notify_on_new_resident) ||
      (body.event === "new_supplier" && settings?.notify_on_new_supplier) ||
      (body.event === "deal_interest" && settings?.notify_on_deal_interest) ||
      body.event === "waitlist_lead";

    const recipient = settings?.notification_email ?? null;

    console.log("[notify-admin]", {
      event: body.event,
      title: body.title,
      to: recipient,
      shouldNotify,
      details: scrubDetails(body.details),
    });

    let queued = false;
    if (shouldNotify && recipient) {
      try {
        const detailsObj = (body.details ?? {}) as Record<string, unknown>;
        const flat: Record<string, string> = {};
        for (const [k, v] of Object.entries(detailsObj)) {
          if (v == null) continue;
          flat[k] = typeof v === "object" ? JSON.stringify(v) : String(v);
        }
        const { data: sendData, error: sendErr } = await admin.functions.invoke("send-transactional-email", {
          body: {
            templateName: "admin-notification",
            recipientEmail: recipient,
            idempotencyKey: registrationKey ?? `admin-${body.event}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            templateData: {
              eventType: body.event,
              eventTitle: body.title,
              details: flat,
            },
          },
        });
        if (sendErr || sendData?.success !== true) console.error("[notify-admin] enqueue failed", sendErr ?? sendData?.reason);
        else queued = true;
      } catch (e) {
        console.error("[notify-admin] send exception", e);
      }
    }

    // Do NOT return the recipient address — it leaks the admin inbox.
    return json({
      success: Boolean(queued || !shouldNotify),
      queued,
      delivered: false,
      skipped: !shouldNotify ? "disabled" : undefined,
      logged: true,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    return json({ error: msg }, 500);
  }
});

function scrubDetails(details: Record<string, unknown> | null | undefined) {
  const safe = { ...(details ?? {}) };
  for (const key of Object.keys(safe)) {
    if (/email|phone|name/i.test(key)) safe[key] = "[redacted]";
  }
  return safe;
}

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
