import { useEffect, useState, type ReactNode } from "react";
import { Bell, Save, Mail, Smartphone, Check, X, Share, PlusSquare } from "lucide-react";
import {
  getNativePushStatus,
  enableNativePush,
  isNativePlatform,
  type NativePushStatus,
} from "@/lib/nativePush";
import { MobileShell } from "@/components/layout/MobileShell";
import { SupplierPage, SupplierScope, SupplierSkeleton } from "@/components/supplier/SupplierUI";
import { useApp } from "@/store/AppStore";
import { BackHeader, LoadingState } from "@/components/ds";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { notificationEventGroups, type NotificationEventId } from "@/lib/notificationEventOrder";
import {
  enableWebPush,
  disableWebPush,
  hasActiveWebPush,
  getWebPushAvailability,
  currentPermission,
} from "@/lib/webPush";

type Settings = {
  email_notifications_enabled: boolean;
  push_notifications_enabled: boolean;
  // Per-event email
  approval_email_enabled: boolean;
  new_lead_email_enabled: boolean;
  system_email_enabled: boolean;
  deposit_email_enabled: boolean;
  new_offer_email_enabled: boolean;
  voucher_email_enabled: boolean;
  deal_status_email_enabled: boolean;
  welcome_email_enabled: boolean;
  // Per-event push
  approval_push_enabled: boolean;
  new_lead_push_enabled: boolean;
  system_push_enabled: boolean;
  deposit_push_enabled: boolean;
  new_offer_push_enabled: boolean;
  voucher_push_enabled: boolean;
  deal_status_push_enabled: boolean;
  demand_invitation_email_enabled: boolean;
  demand_invitation_push_enabled: boolean;
};

const DEFAULTS: Settings = {
  email_notifications_enabled: true,
  push_notifications_enabled: true,
  approval_email_enabled: true,
  new_lead_email_enabled: true,
  system_email_enabled: true,
  deposit_email_enabled: true,
  new_offer_email_enabled: true,
  voucher_email_enabled: true,
  deal_status_email_enabled: true,
  welcome_email_enabled: true,
  approval_push_enabled: true,
  new_lead_push_enabled: true,
  system_push_enabled: true,
  deposit_push_enabled: true,
  new_offer_push_enabled: true,
  voucher_push_enabled: true,
  deal_status_push_enabled: true,
  demand_invitation_email_enabled: true,
  demand_invitation_push_enabled: true,
};

const EVENTS: Record<NotificationEventId, {
  label: string;
  desc: string;
  emailKey: keyof Settings;
  pushKey: keyof Settings;
}> = {
  lead: { label: "ליד חדש", desc: "לקוח מתעניין בהצעה שלך.", emailKey: "new_lead_email_enabled", pushKey: "new_lead_push_enabled" },
  demand: { label: "ביקוש חדש באזור שלי", desc: "בקשת שירות בתחום ובאזור הפעילות שלך.", emailKey: "demand_invitation_email_enabled", pushKey: "demand_invitation_push_enabled" },
  offer: { label: "הצעה חדשה", desc: "ספק מפרסם הצעה רלוונטית.", emailKey: "new_offer_email_enabled", pushKey: "new_offer_push_enabled" },
  voucher: { label: "שובר חדש", desc: "שובר חדש זמין בחשבונך.", emailKey: "voucher_email_enabled", pushKey: "voucher_push_enabled" },
  deal: { label: "עדכון עסקה", desc: "סטטוס עסקה משתנה.", emailKey: "deal_status_email_enabled", pushKey: "deal_status_push_enabled" },
  deposit: { label: "אישור דמי השתתפות", desc: "תשלום דמי השתתפות מתקבל.", emailKey: "deposit_email_enabled", pushKey: "deposit_push_enabled" },
  approval: { label: "אישור חשבון", desc: "החשבון שלך מאושר.", emailKey: "approval_email_enabled", pushKey: "approval_push_enabled" },
  system: { label: "עדכוני מערכת", desc: "הודעות חשובות על החשבון.", emailKey: "system_email_enabled", pushKey: "system_push_enabled" },
};

const cardClass = "rounded-2xl bg-white border border-[#E5E8E5] shadow-[0_4px_18px_-12px_rgba(20,40,30,0.16)] p-4";
const actionClass = "w-full min-h-11 px-4 rounded-xl font-bold text-sm bg-[#0E6B5A] hover:bg-[#0E6B5A]/90 text-white";
const eventGrid = "grid grid-cols-[minmax(0,1fr)_3.25rem_3.25rem] items-center gap-2";

export default function NotificationSettings() {
  const { user } = useApp();
  const isSupplier = user?.role === "supplier";
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [userId, setUserId] = useState<string | null>(null);

  const [browserPushOn, setBrowserPushOn] = useState(false);
  const [browserBusy, setBrowserBusy] = useState(false);
  const [browserAvailability, setBrowserAvailability] = useState(getWebPushAvailability);
  const [showBrowserHelp, setShowBrowserHelp] = useState(false);
  const [browserPermission, setBrowserPermission] =
    useState<NotificationPermission | "unsupported">("default");

  const [nativeAvailable, setNativeAvailable] = useState(false);
  const [nativeStatus, setNativeStatus] = useState<NativePushStatus>("unsupported");
  const [nativeBusy, setNativeBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user?.id;
      if (!uid) {
        navigate("/auth");
        return;
      }
      setUserId(uid);
      const { data: row } = await supabase
        .from("notification_settings")
        .select("*")
        .eq("user_id", uid)
        .maybeSingle();
      if (row) {
        setSettings((prev) => ({ ...prev, ...(row as Partial<Settings>) }));
      }
      setLoading(false);
      const nat = await isNativePlatform();
      setNativeAvailable(nat);
      if (nat) setNativeStatus(await getNativePushStatus());
    })();
  }, [navigate]);

  useEffect(() => {
    if (browserBusy) return;
    let cancelled = false;
    const refresh = async () => {
      setBrowserAvailability(getWebPushAvailability());
      setBrowserPermission(currentPermission());
      const active = await hasActiveWebPush();
      if (!cancelled) setBrowserPushOn(active);
    };
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    void refresh();
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [browserBusy]);

  const toggleBrowserPush = async () => {
    if (!userId || browserBusy || browserAvailability !== "available" || browserPermission === "denied") return;
    setBrowserBusy(true);
    try {
      if (browserPushOn) {
        await disableWebPush(userId);
        setBrowserPushOn(false);
        toast.success("התראות הדפדפן בוטלו");
      } else {
        const res = await enableWebPush(userId);
        if (res.ok === true) {
          setBrowserPushOn(true);
          setBrowserPermission("granted");
          toast.success("התראות הדפדפן הופעלו");
        } else {
          const messages: Record<string, string> = {
            unsupported: "הדפדפן הזה לא תומך בהתראות פוש.",
            denied: "ההרשאה נדחתה. אפשר/י התראות מתוך הגדרות המכשיר.",
            dismissed: "לא ניתנה הרשאה. אפשר לנסות שוב.",
            no_sw: "Service worker לא זמין כאן (לרוב בתצוגה מקדימה). נסה/י באתר הפעיל.",
            subscribe_failed: "ההרשמה להתראות נכשלה. נסה/י שוב.",
            save_failed: "שמירת המכשיר נכשלה.",
          };
          const reason = (res as { reason: string }).reason;
          toast.error(messages[reason] || "ההפעלה נכשלה");
          setBrowserPermission(currentPermission());
        }
      }
    } catch {
      toast.error("לא ניתן להפעיל התראות כרגע. נסו שוב.");
      setBrowserPermission(currentPermission());
    } finally {
      setBrowserBusy(false);
    }
  };

  const handleEnableNative = async () => {
    if (!userId || nativeBusy) return;
    setNativeBusy(true);
    try {
      const res = await enableNativePush(userId);
      if (res.ok === true) {
        setNativeStatus("granted");
        toast.success("התראות באייפון הופעלו");
      } else {
        const reason = res.reason;
        if (reason === "denied") {
          setNativeStatus("denied");
          toast.error("התראות חסומות בהגדרות האייפון. פתח/י הגדרות → GroupBuild → Notifications");
        } else if (reason === "unsupported") {
          toast.error("זמין רק באפליקציה הנייטיב");
        } else {
          toast.error("ההפעלה נכשלה, נסה/י שוב");
        }
      }
      setNativeStatus(await getNativePushStatus());
    } finally {
      setNativeBusy(false);
    }
  };

  const save = async () => {
    if (!userId) return;
    setSaving(true);
    const { error } = await supabase
      .from("notification_settings")
      .upsert({ user_id: userId, ...settings }, { onConflict: "user_id" });
    setSaving(false);
    if (error) toast.error(`שמירה נכשלה: ${error.message}`);
    else toast.success("ההגדרות נשמרו");
  };

  const toggle = (key: keyof Settings) =>
    setSettings((s) => ({ ...s, [key]: !s[key] }));

  if (loading && isSupplier) return <SupplierScope><SupplierPage title="הגדרות התראות" back="/supplier/account" narrow menu={false}><SupplierSkeleton /></SupplierPage></SupplierScope>;
  if (loading) return <MobileShell><BackHeader title="הגדרות התראות" /><LoadingState /></MobileShell>;

  const emailOn = settings.email_notifications_enabled;
  const pushOn = settings.push_notifications_enabled;
  const canActivateWeb = browserAvailability === "available" && browserPermission !== "denied";
  const deviceReady = nativeAvailable ? nativeStatus === "granted" : browserPushOn;
  const deviceBlocked = nativeAvailable ? nativeStatus === "denied" : browserPermission === "denied";
  const deviceStatus = deviceReady ? (nativeAvailable ? "הרשאה ניתנה" : "מכשיר מחובר") :
    deviceBlocked ? "הרשאה חסומה" : browserAvailability === "install_ios" && !nativeAvailable ? "נדרשת התקנה" : "לא הופעל";
  const deviceDescription = nativeAvailable
    ? nativeStatus === "granted" ? "המכשיר אישר קבלת התראות." : nativeStatus === "denied" ? "יש לאפשר התראות בהגדרות המכשיר." : "אשרו התראות כדי לקבל עדכונים במכשיר."
    : browserPushOn ? "המכשיר רשום לקבלת התראות."
    : browserAvailability === "install_ios" ? "להתראות גם כשהאתר סגור, הוסיפו את GroupBuild למסך הבית."
    : browserAvailability === "insecure" ? "נדרש חיבור מאובטח (HTTPS)."
    : browserAvailability === "unsupported" ? "סביבת הגלישה הנוכחית אינה תומכת בפוש."
    : browserPermission === "denied" ? "יש לאפשר התראות בהגדרות המכשיר."
    : "קבלו עדכונים חשובים גם כשהאפליקציה סגורה.";

  const content = (
    <div className={isSupplier ? "sp-notification-settings space-y-4" : "max-w-2xl mx-auto px-4 pt-4 space-y-4 pb-6"}>
      {/* The device action is the first thing the user needs to see. */}
      <section className={cardClass} aria-labelledby="device-status-heading">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#0E6B5A]/10 grid place-items-center shrink-0">
            <Smartphone className="h-5 w-5 text-[#0E6B5A]" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 id="device-status-heading" className="font-extrabold text-base text-[#1F2937]">התראות במכשיר הזה</h2>
            <span role="status" className={"mt-1 inline-flex items-center gap-1 rounded-full py-1 px-2 text-xs font-semibold " +
              (deviceReady ? "bg-[#0E6B5A]/10 text-[#0E6B5A]" : deviceBlocked ? "bg-red-50 text-red-700" : "bg-[#F1F3F1] text-[#59665E]")}>
              {deviceReady ? <Check className="h-3 w-3" aria-hidden="true" /> : deviceBlocked ? <X className="h-3 w-3" aria-hidden="true" /> : null}
              {deviceStatus}
            </span>
            <p className="mt-2 text-sm text-[#59665E] leading-relaxed">{deviceDescription}</p>
          </div>
        </div>

        {nativeAvailable ? (
          nativeStatus === "granted" ? null : nativeStatus === "denied" ? (
            <p className="mt-3 rounded-xl bg-[#F5F7F5] p-3 text-sm text-[#59665E]">פתחו את הגדרות המכשיר, בחרו GroupBuild והפעילו התראות.</p>
          ) : (
            <Button onClick={handleEnableNative} disabled={nativeBusy || !userId} className={"mt-4 " + actionClass}>
              {nativeBusy ? "רגע…" : "הפעלת התראות"}
            </Button>
          )
        ) : canActivateWeb ? (
          <Button onClick={toggleBrowserPush} disabled={browserBusy || !userId}
            className={"mt-4 " + (browserPushOn ? "w-full min-h-11 rounded-xl border border-[#E5E8E5] bg-white text-[#1F2937] hover:bg-muted/40 font-semibold" : actionClass)}>
            {browserBusy ? "רגע…" : browserPushOn ? "ניתוק התראות מהמכשיר" : "הפעלת התראות"}
          </Button>
        ) : (
          <>
            <Button type="button" onClick={() => setShowBrowserHelp(v => !v)} aria-expanded={showBrowserHelp} aria-controls="device-help"
              className={"mt-4 " + actionClass}>
              {showBrowserHelp ? "סגירת הנחיות" : browserAvailability === "install_ios" ? "איך מפעילים באייפון?" : "איך מאפשרים התראות?"}
            </Button>
            {showBrowserHelp && <div id="device-help" className="mt-3 rounded-xl bg-[#F5F7F5] p-3 text-sm text-[#1F2937] leading-relaxed">
              {browserAvailability === "install_ios" ? (
                <ol className="space-y-2 list-decimal ps-5">
                  <li>פתחו את <a href="https://groupbuild.co.il" className="font-bold underline">groupbuild.co.il</a> בספארי.</li>
                  <li>לחצו על שיתוף <Share className="inline h-4 w-4" aria-hidden="true" /> ואז ״הוספה למסך הבית״ <PlusSquare className="inline h-4 w-4" aria-hidden="true" />. השאירו את ״פתיחה כיישום אינטרנט״ פעילה אם היא מופיעה.</li>
                  <li>פתחו מהאייקון החדש, התחברו ובחרו ״הפעלת התראות״ בהגדרות ההתראות.</li>
                  <li>אשרו את ההרשאה במכשיר. נדרש iOS/iPadOS 16.4 ומעלה.</li>
                </ol>
              ) : browserPermission === "denied" ? (
                <p>אפשרו התראות בהגדרות GroupBuild במכשיר או בהרשאות האתר בדפדפן וחזרו למסך זה.</p>
              ) : (
                <p>פתחו את GroupBuild בדפדפן מעודכן בחיבור HTTPS. באייפון ובאייפד נדרשת גם הוספה למסך הבית.</p>
              )}
            </div>}
          </>
        )}
        {!pushOn && <p className="mt-3 text-sm text-[#59665E]">ערוץ הפוש כבוי. הפעילו אותו בסעיף הבא ושמרו את ההגדרות.</p>}
      </section>

      <section className={cardClass} aria-labelledby="channels-heading">
        <h2 id="channels-heading" className="font-extrabold text-base text-[#1F2937]">איך לקבל עדכונים</h2>
        <div className="divide-y divide-[#E5E8E5] mt-2">
          <Row icon={<Bell className="h-5 w-5" aria-hidden="true" />} label="התראות פוש"
            desc="עדכונים במכשירים שחוברו לחשבון." checked={pushOn} onChange={() => toggle("push_notifications_enabled")} />
          <Row icon={<Mail className="h-5 w-5" aria-hidden="true" />} label="דואר אלקטרוני"
            desc="עדכונים לכתובת המייל שלך." checked={emailOn} onChange={() => toggle("email_notifications_enabled")} />
        </div>
      </section>

      <section className={cardClass} aria-labelledby="events-heading">
        <h2 id="events-heading" className="font-extrabold text-base text-[#1F2937]">על מה לקבל התראות</h2>
        <div className={eventGrid + " mt-3 pb-2 border-b border-[#E5E8E5] text-xs font-semibold text-[#59665E]"}>
          <span>סוג עדכון</span>
          <span className="text-center">פוש</span>
          <span className="text-center">מייל</span>
        </div>
        {notificationEventGroups(isSupplier).map(group => (
          <div key={group.title} className="pt-3">
            <h3 className="text-xs font-bold text-[#59665E] mb-1">{group.title}</h3>
            <div className="divide-y divide-[#E5E8E5]">
              {group.ids.map(id => {
                const e = EVENTS[id];
                return <div key={id} className={eventGrid + " py-3"}>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#1F2937]">{e.label}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-[#59665E]">{e.desc}</div>
                  </div>
                  <div className="flex justify-center">
                    <Switch aria-label={`${e.label} – פוש`} checked={!!settings[e.pushKey]}
                      onCheckedChange={() => toggle(e.pushKey)} disabled={!pushOn} />
                  </div>
                  <div className="flex justify-center">
                    <Switch aria-label={`${e.label} – מייל`} checked={!!settings[e.emailKey]}
                      onCheckedChange={() => toggle(e.emailKey)} disabled={!emailOn} />
                  </div>
                </div>;
              })}
            </div>
          </div>
        ))}
      </section>

      <Button onClick={save} disabled={saving || !userId} className={actionClass + " h-12"}>
        <Save className="h-4 w-4 ms-0 me-1" aria-hidden="true" />{saving ? "שומר…" : "שמירת הגדרות"}
      </Button>
    </div>
  );
  if (isSupplier) return <SupplierScope><SupplierPage title="הגדרות התראות" back="/supplier/account" narrow menu={false}>{content}</SupplierPage></SupplierScope>;
  return <MobileShell><BackHeader title="הגדרות התראות" />{content}</MobileShell>;
}

function Row({ icon, label, desc, checked, onChange }: {
  icon: ReactNode; label: string; desc: string; checked: boolean; onChange: () => void;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="shrink-0 text-[#0E6B5A]">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold text-[#1F2937]">{label}</div>
        <div className="mt-0.5 text-xs leading-relaxed text-[#59665E]">{desc}</div>
      </div>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
