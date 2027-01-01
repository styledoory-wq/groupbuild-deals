import { useEffect, useState } from "react";
import { Bell, Save, Mail, Smartphone, Globe, Check, X, Apple, Share, PlusSquare } from "lucide-react";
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

const EVENTS: Array<{
  label: string;
  desc: string;
  emailKey: keyof Settings;
  pushKey: keyof Settings;
}> = [
  { label: "אישור חשבון", desc: "כשהאדמין מאשר את החשבון שלך.", emailKey: "approval_email_enabled", pushKey: "approval_push_enabled" },
  { label: "אישור דמי השתתפות", desc: "כשתשלום דמי השתתפות מתקבל.", emailKey: "deposit_email_enabled", pushKey: "deposit_push_enabled" },
  { label: "ליד חדש (ספקים)", desc: "כשדייר מתעניין בהצעה שלך.", emailKey: "new_lead_email_enabled", pushKey: "new_lead_push_enabled" },
  { label: "ביקושים חדשים באזור שלי", desc: "כשדייר מבקש שירות בקטגוריה ובאזור שלך.", emailKey: "demand_invitation_email_enabled", pushKey: "demand_invitation_push_enabled" },
  { label: "הצעה חדשה", desc: "כשספק מפרסם הצעה רלוונטית.", emailKey: "new_offer_email_enabled", pushKey: "new_offer_push_enabled" },
  { label: "שובר חדש", desc: "כששובר חדש מופק לחשבונך.", emailKey: "voucher_email_enabled", pushKey: "voucher_push_enabled" },
  { label: "עדכון סטטוס עסקה", desc: "כשסטטוס עסקה משתנה.", emailKey: "deal_status_email_enabled", pushKey: "deal_status_push_enabled" },
  { label: "עדכוני מערכת", desc: "הודעות חשובות ופעילות בחשבון.", emailKey: "system_email_enabled", pushKey: "system_push_enabled" },
];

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

  if (loading && isSupplier) return <SupplierScope><SupplierPage title="הגדרות התראות" back="/supplier/account" narrow><SupplierSkeleton /></SupplierPage></SupplierScope>;
  if (loading) {
    return (
      <MobileShell>
        <LoadingState />
      </MobileShell>
    );
  }

  const emailOn = settings.email_notifications_enabled;
  const pushOn = settings.push_notifications_enabled;

  const content = (
      <div className={isSupplier ? "sp-notification-settings space-y-4" : "px-5 pt-4 space-y-4 pb-6"}>
        <div className="rounded-[16px] p-3 bg-white border border-[#ECEEF2] shadow-[0_2px_10px_-4px_rgba(10,31,61,0.08)]">
          <p className="text-fs-xs text-[#1F2937] leading-relaxed">
            <Mail className="inline h-3.5 w-3.5 ml-1 text-[#0E6B5A]" />
            מיילים נשלחים דרך Resend. כדי לקבל התראות פוש, יש לאשר אותן גם במכשיר.
          </p>
        </div>

        <div className="rounded-[20px] bg-white border border-[#ECEEF2] shadow-[0_8px_20px_-10px_rgba(10,31,61,0.18)] p-4 space-y-3">
          <h3 className="font-bold text-sm flex items-center gap-2 text-[#1F2937]">
            <Bell className="h-4 w-4 text-[#0E6B5A]" />ערוצים ראשיים
          </h3>
          <Row
            label="קבלת מיילים"
            desc="כיבוי כאן יבטל את כל המיילים מהמערכת."
            checked={emailOn}
            onChange={() => toggle("email_notifications_enabled")}
          />
          <Row
            label="התראות פוש"
            desc="התראות במכשירים שבהם אישרת קבלת פוש."
            checked={pushOn}
            onChange={() => toggle("push_notifications_enabled")}
          />
        </div>

        {/* Browser web-push toggle */}
        {!nativeAvailable && <div className="rounded-[20px] bg-white border border-[#ECEEF2] shadow-[0_8px_20px_-10px_rgba(10,31,61,0.18)] p-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-[#0E6B5A]/10 flex items-center justify-center shrink-0">
              <Globe className="h-5 w-5 text-[#0E6B5A]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-sm text-[#1F2937]">התראות בדפדפן</h3>
                {browserPushOn ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0E6B5A] bg-[#0E6B5A]/10 px-2 py-0.5 rounded-full">
                    <Check className="h-3 w-3" /> פעיל
                  </span>
                ) : browserPermission === "denied" ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                    <X className="h-3 w-3" /> חסום
                  </span>
                ) : null}
              </div>
              <p className="text-fs-xs text-[#6B7280] leading-relaxed mt-1">
                {browserAvailability === "install_ios"
                  ? "באייפון ובאייפד יש להוסיף את GroupBuild למסך הבית כדי לקבל התראות גם כשהאפליקציה סגורה."
                  : browserAvailability === "insecure"
                  ? "יש לפתוח את האתר בכתובת מאובטחת (HTTPS)."
                  : browserAvailability === "unsupported"
                  ? "התראות פוש אינן זמינות בסביבת הגלישה הנוכחית. נסו לפתוח בדפדפן מעודכן."
                  : browserPermission === "denied"
                  ? "ההרשאה חסומה במכשיר. ניתן לשנות אותה בהגדרות."
                  : "קבלו עדכונים על לידים, הצעות ופניות גם כשהאפליקציה סגורה."}
              </p>
              {browserAvailability === "available" && browserPermission !== "denied" ? (
                <Button
                  onClick={toggleBrowserPush}
                  disabled={browserBusy || !userId}
                  className={"mt-3 min-h-11 px-4 rounded-[12px] font-bold text-sm " +
                    (browserPushOn ? "bg-white border border-[#ECEEF2] text-[#1F2937] hover:bg-muted/40" : "bg-[#0E6B5A] hover:bg-[#0E6B5A]/90 text-white")}
                >
                  {browserBusy ? "רגע…" : browserPushOn ? "כיבוי התראות בדפדפן" : "הפעלת התראות במכשיר"}
                </Button>
              ) : (
                <>
                  <Button type="button" onClick={() => setShowBrowserHelp(v => !v)} aria-expanded={showBrowserHelp}
                    className="mt-3 min-h-11 px-4 rounded-[12px] font-bold text-sm bg-[#0E6B5A] hover:bg-[#0E6B5A]/90 text-white">
                    {showBrowserHelp ? "סגירת ההנחיות" : browserAvailability === "install_ios" ? "איך מפעילים התראות באייפון?" : "איך מאפשרים התראות?"}
                  </Button>
                  {showBrowserHelp && (
                    <div className="mt-3 space-y-3 rounded-xl bg-[#F7F8F7] border border-[#ECEEF2] p-3 text-sm text-[#1F2937]">
                      {browserAvailability === "install_ios" ? (
                        <ol className="space-y-3 list-decimal ps-5">
                          <li>פתחו את <a href="https://groupbuild.co.il" className="font-bold underline">groupbuild.co.il</a> בספארי.</li>
                          <li>לחצו על שיתוף <Share className="inline h-4 w-4" aria-hidden="true" /> ואז על ״הוספה למסך הבית״ <PlusSquare className="inline h-4 w-4" aria-hidden="true" />. אם מופיעה אפשרות לפתוח כיישום אינטרנט, השאירו אותה פעילה.</li>
                          <li>פתחו את GroupBuild מהאייקון החדש, התחברו ובחרו בהגדרות ההתראות ״הפעלת התראות במכשיר״.</li>
                          <li>אשרו את ההרשאה שמופיעה במכשיר. נדרש iOS/iPadOS 16.4 ומעלה.</li>
                        </ol>
                      ) : browserPermission === "denied" ? (
                        <p>פתחו את הגדרות ההתראות של המכשיר עבור GroupBuild (או את הרשאות האתר בדפדפן) ואפשרו התראות. לאחר מכן חזרו למסך זה.</p>
                      ) : (
                        <p>פתחו את GroupBuild בדפדפן מעודכן ובחיבור HTTPS. באייפון או באייפד נדרשת גם הוספה למסך הבית ופתיחה מהאייקון.</p>
                      )}
                    </div>
                  )}
                </>
              )}
              {!pushOn && <p className="mt-2 text-xs text-[#6B7280]">כדי לקבל עדכונים יש להפעיל גם את ערוץ הפוש למעלה ולשמור את ההגדרות.</p>}
            </div>
          </div>
        </div>}

        {/* Native iOS/Android push */}
        {nativeAvailable && (
          <div className="rounded-[20px] bg-white border border-[#ECEEF2] shadow-[0_8px_20px_-10px_rgba(10,31,61,0.18)] p-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-[12px] bg-[#0E6B5A]/10 flex items-center justify-center shrink-0">
                <Apple className="h-5 w-5 text-[#0E6B5A]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-sm text-[#1F2937]">התראות באפליקציה (אייפון)</h3>
                  {nativeStatus === "granted" ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0E6B5A] bg-[#0E6B5A]/10 px-2 py-0.5 rounded-full">
                      <Check className="h-3 w-3" /> פעיל
                    </span>
                  ) : nativeStatus === "denied" ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                      <X className="h-3 w-3" /> חסום בהגדרות
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6B7280] bg-[#F3F4F6] px-2 py-0.5 rounded-full">
                      לא הופעל
                    </span>
                  )}
                </div>
                <p className="text-fs-xs text-[#6B7280] leading-relaxed mt-1">
                  {nativeStatus === "granted"
                    ? "התראות פוש פעילות במכשיר זה. תקבל/י עדכונים גם כשהאפליקציה סגורה."
                    : nativeStatus === "denied"
                    ? "ההרשאה נדחתה. יש לפתוח: הגדרות → GroupBuild → Notifications ולהפעיל."
                    : "אפשר/י התראות כדי לקבל עדכונים על ביקושים, לידים ושוברים ישירות למכשיר."}
                </p>
                <Button
                  onClick={handleEnableNative}
                  disabled={nativeBusy || nativeStatus === "granted" || nativeStatus === "denied"}
                  className={
                    "mt-3 h-10 px-4 rounded-[12px] font-bold text-sm " +
                    (nativeStatus === "granted"
                      ? "bg-white border border-[#ECEEF2] text-[#1F2937]"
                      : "bg-[#0E6B5A] hover:bg-[#0E6B5A]/90 text-white")
                  }
                >
                  {nativeBusy
                    ? "רגע…"
                    : nativeStatus === "granted"
                    ? "התראות מופעלות"
                    : nativeStatus === "denied"
                    ? "חסום בהגדרות האייפון"
                    : "אפשר התראות באייפון"}
                </Button>
              </div>
            </div>
          </div>
        )}


        <div className="rounded-[20px] bg-white border border-[#ECEEF2] shadow-[0_8px_20px_-10px_rgba(10,31,61,0.18)] p-4 space-y-2">
          <h3 className="font-bold text-sm mb-2 text-[#1F2937]">סוגי אירועים</h3>
          <div className="flex items-center gap-1 text-fs-xs text-[#6B7280] pb-2 border-b border-[#ECEEF2]">
            <div className="flex-1">אירוע</div>
            <div className="w-14 text-center flex items-center justify-center gap-1"><Mail className="h-3 w-3" />מייל</div>
            <div className="w-14 text-center flex items-center justify-center gap-1"><Smartphone className="h-3 w-3" />פוש</div>
          </div>
          {EVENTS.map((e) => (
            <div key={e.label} className="flex items-center gap-1 py-1.5">
              <div className="flex-1">
                <div className="text-sm font-bold text-[#1F2937]">{e.label}</div>
                <div className="text-fs-xs text-[#6B7280]">{e.desc}</div>
              </div>
              <div className="w-14 flex justify-center">
                <Switch
                  aria-label={`${e.label} – מייל`}
                  checked={!!settings[e.emailKey]}
                  onCheckedChange={() => toggle(e.emailKey)}
                  disabled={!emailOn}
                />
              </div>
              <div className="w-14 flex justify-center">
                <Switch
                  aria-label={`${e.label} – פוש`}
                  checked={!!settings[e.pushKey]}
                  onCheckedChange={() => toggle(e.pushKey)}
                  disabled={!pushOn}
                />
              </div>
            </div>
          ))}
        </div>

        <Button
          onClick={save}
          disabled={saving}
          className="w-full h-12 rounded-[16px] bg-[#0E6B5A] hover:bg-[#0E6B5A]/90 text-white font-bold shadow-[0_8px_20px_-10px_rgba(10,31,61,0.45)] flex items-center justify-center gap-2"
        >
          <Save className="h-4 w-4" />
          {saving ? "שומר…" : "שמירת הגדרות"}
        </Button>
      </div>
  );
  if (isSupplier) return <SupplierScope><SupplierPage title="הגדרות התראות" subtitle="ניהול מייל והתראות פוש" back="/supplier/account" narrow>{content}</SupplierPage></SupplierScope>;
  return <MobileShell><BackHeader title="הגדרות התראות" subtitle="ניהול מייל והתראות פוש" />{content}</MobileShell>;
}

function Row({
  label, desc, checked, onChange, disabled,
}: { label: string; desc: string; checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <label className={"flex items-start gap-3 p-2 rounded-xl " + (disabled ? "opacity-50" : "hover:bg-muted/40 cursor-pointer")}>
      <div className="flex-1">
        <div className="text-sm font-bold">{label}</div>
        <div className="text-fs-xs text-muted-foreground">{desc}</div>
      </div>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </label>
  );
}
