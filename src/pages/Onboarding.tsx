import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Building2, Briefcase, MapPin, UserIcon, Loader2, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useApp } from "@/store/AppStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { BrandMark } from "@/components/BrandLogo";
import { CURRENT_TERMS_VERSION } from "@/lib/terms";
import { consumePendingReturnUrl } from "@/lib/returnUrl";
import { withTimeout } from "@/lib/safeAsync";
import { markPendingSignupNotice, requestPendingSignupNotice } from "@/lib/welcomeMail";

type Role = "resident" | "supplier";

function readIntent(): Role | null {
  try {
    const v = sessionStorage.getItem("gb_intent");
    if (v === "supplier" || v === "resident") return v;
  } catch { /* ignore */ }
  return null;
}

export default function Onboarding() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setUser } = useApp();
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [defaultName, setDefaultName] = useState("");

  // Read intent once on mount.
  const intent = useMemo<Role | null>(() => readIntent(), []);
  const lockedRole: Role | null = intent;
  const conflict = searchParams.get("conflict"); // e.g. resident-vs-supplier

  const [role, setRole] = useState<Role>(lockedRole ?? "resident");
  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [loading, setLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [checking, setChecking] = useState(true);
  const [checkError, setCheckError] = useState(false);
  const [checkAttempt, setCheckAttempt] = useState(0);
  const submitting = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setChecking(true);
    setCheckError(false);
    (async () => {
      try {
        const { data: { session }, error: sessionError } = await withTimeout(supabase.auth.getSession(), "בדיקת התחברות");
        if (sessionError) throw sessionError;
        if (cancelled) return;
        if (!session) { navigate("/auth"); return; }
        const u = session.user;
        const { data: profile, error: profileError } = await withTimeout(supabase
          .from("profiles")
          .select("onboarding_completed,user_type")
          .eq("id", u.id)
          .maybeSingle(), "טעינת פרופיל");
        if (profileError) throw profileError;
        if (cancelled) return;
        setUserId(u.id);
        setEmail(u.email ?? "");
        const meta = (u.user_metadata ?? {}) as Record<string, string | undefined>;
        const guess = meta.full_name ?? meta.name ?? "";
        setDefaultName(guess);
        setFullName((previous) => previous || guess);
        const completed = (profile as { onboarding_completed?: boolean } | null)?.onboarding_completed;
        if (completed && !conflict) {
          navigate(profile?.user_type === "supplier" ? "/supplier" : "/resident");
          return;
        }
      } catch (error) {
        console.warn("[onboarding] session/profile check failed", error);
        if (!cancelled) setCheckError(true);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => { cancelled = true; };
  }, [navigate, conflict, checkAttempt]);

  const clearIntent = () => {
    try { sessionStorage.removeItem("gb_intent"); } catch { /* ignore */ }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || submitting.current) return;
    if (!fullName.trim()) { toast.error("יש להזין שם מלא"); return; }
    if (role === "resident" && !city.trim()) { toast.error("יש להזין עיר"); return; }
    if (role === "supplier" && !businessName.trim()) { toast.error("יש להזין שם עסק"); return; }

    if (!termsAccepted) { toast.error("יש לאשר את תנאי השימוש"); return; }
    submitting.current = true;
    setLoading(true);
    try {
      const { error: rpcErr } = await withTimeout(supabase.rpc("complete_onboarding" as never, {
        _role: role,
        _full_name: fullName.trim(),
        _city: city.trim(),
        _business_name: businessName.trim(),
      } as never), "שמירת הרשמה");
      if (rpcErr) throw rpcErr;

      supabase.from("profiles").update({
        terms_accepted: true,
        terms_accepted_at: new Date().toISOString(),
        terms_version: CURRENT_TERMS_VERSION,
      } as never).eq("id", userId).then(() => { /* ignore */ });

      markPendingSignupNotice(userId, role);
      void requestPendingSignupNotice(userId, role);

      setUser({
        id: userId,
        role,
        name: fullName,
        phone: "",
        email,
        projectId: undefined,
      });

      clearIntent();
      toast.success("הפרטים נשמרו");
      navigate(role === "supplier" ? "/supplier/onboarding" : consumePendingReturnUrl() ?? "/resident");
    } catch (err) {
      console.error("[complete_onboarding] failed:", err);
      toast.error("לא התקבל אישור לסיום ההרשמה", {
        description: "הפרטים עדיין ממולאים במסך. בדקו את החיבור ונסו שוב.",
      });
    } finally {
      submitting.current = false;
      setLoading(false);
    }

  };

  if (checkError) {
    return (
      <div dir="rtl" className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-6 text-center bg-[var(--page-bg)]">
        <AlertCircle className="h-8 w-8 text-[#31594B]" />
        <h1 className="text-lg font-bold">לא הצלחנו לטעון את החשבון</h1>
        <p className="text-sm text-muted-foreground">בדקו את החיבור ונסו שוב.</p>
        <Button onClick={() => setCheckAttempt((n) => n + 1)}>ניסיון נוסף</Button>
      </div>
    );
  }

  if (checking) {
    return (
      <div dir="rtl" className="min-h-[100dvh] flex items-center justify-center bg-[var(--page-bg)]">
        <Loader2 className="h-6 w-6 animate-spin text-[#0E6B5A]" />
      </div>
    );
  }

  const fieldInput =
    "h-[56px] w-full rounded-[14px] bg-white pr-12 pl-4 text-[15px] text-[#1F2937] placeholder:text-[#9CA3AF] text-right border border-[#E0E4E8] shadow-[0_2px_8px_rgba(0,0,0,0.08)] focus:shadow-[0_0_0_3px_rgba(14,107,90,0.22)] focus:outline-none focus:ring-0 transition-all duration-200";

  const roles: { id: Role; label: string; icon: React.ComponentType<{ className?: string }>; desc: string }[] = [
    { id: "resident", label: "דייר", icon: Building2, desc: "הצטרפו לעסקאות" },
    { id: "supplier", label: "ספק", icon: Briefcase, desc: "צרו הצעות" },
  ];

  // Conflict banner: user already has a resident profile but arrived via /auth/supplier.
  if (conflict === "resident-vs-supplier") {
    return (
      <div
        dir="rtl"
        className="min-h-[100dvh] w-full flex justify-center items-center text-[#1F2937] relative overflow-hidden px-6"
        style={{ background: "linear-gradient(170deg, #F7F5F0 0%, #EFEAE0 100%)" }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <BrandMark className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(60vw,420px)] opacity-[0.06] select-none" />
        </div>
        <div className="relative z-10 w-full max-w-[420px] bg-white rounded-[20px] p-6 shadow-[0_10px_30px_-10px_rgba(10,31,61,0.15)] text-center">
          <div className="mx-auto h-12 w-12 rounded-full bg-[#FEF3C7] flex items-center justify-center mb-4">
            <AlertCircle className="h-6 w-6 text-[#B45309]" />
          </div>
          <h1 className="text-lg font-extrabold text-[#0B1220] leading-tight">
            מצאנו שיש לך חשבון דייר
          </h1>
          <p className="mt-2 text-[13px] text-[#5B6472] leading-relaxed">
            החשבון {email ? <span className="font-semibold">{email}</span> : null} כבר רשום כדייר ב-GroupBuild.
            <br />רוצה לעבור לאזור הדיירים?
          </p>
          <div className="mt-5 space-y-2.5">
            <Button
              onClick={() => { clearIntent(); navigate(consumePendingReturnUrl() ?? "/resident"); }}
              className="w-full h-[52px] rounded-[14px] text-[15px] font-bold bg-[#0E6B5A] hover:bg-[#0a5447] text-white"
            >
              כן, קח אותי לאזור הדיירים
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                clearIntent();
                await supabase.auth.signOut();
                navigate("/auth/supplier");
              }}
              className="w-full h-[52px] rounded-[14px] text-[14px] font-semibold border-[#E0E4E8]"
            >
              התנתק ופתח חשבון ספק נפרד
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Symmetric conflict: supplier profile arriving via /auth/resident.
  if (conflict === "supplier-vs-resident") {
    return (
      <div
        dir="rtl"
        className="min-h-[100dvh] w-full flex justify-center items-center text-[#1F2937] relative overflow-hidden px-6"
        style={{ background: "linear-gradient(170deg, #F7F5F0 0%, #EFEAE0 100%)" }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <BrandMark className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(60vw,420px)] opacity-[0.06] select-none" />
        </div>
        <div className="relative z-10 w-full max-w-[420px] bg-white rounded-[20px] p-6 shadow-[0_10px_30px_-10px_rgba(10,31,61,0.15)] text-center">
          <div className="mx-auto h-12 w-12 rounded-full bg-[#FEF3C7] flex items-center justify-center mb-4">
            <AlertCircle className="h-6 w-6 text-[#B45309]" />
          </div>
          <h1 className="text-lg font-extrabold text-[#0B1220] leading-tight">
            מצאנו שיש לך חשבון ספק
          </h1>
          <p className="mt-2 text-[13px] text-[#5B6472] leading-relaxed">
            החשבון {email ? <span className="font-semibold">{email}</span> : null} כבר רשום כספק ב-GroupBuild.
            <br />רוצה לעבור לאזור הספקים?
          </p>
          <div className="mt-5 space-y-2.5">
            <Button
              onClick={() => { clearIntent(); navigate(consumePendingReturnUrl() ?? "/supplier"); }}
              className="w-full h-[52px] rounded-[14px] text-[15px] font-bold bg-[#0E6B5A] hover:bg-[#0a5447] text-white"
            >
              כן, קח אותי לאזור הספקים
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                clearIntent();
                await supabase.auth.signOut();
                navigate("/auth/resident");
              }}
              className="w-full h-[52px] rounded-[14px] text-[14px] font-semibold border-[#E0E4E8]"
            >
              התנתק ופתח חשבון דייר נפרד
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const supplierLocked = lockedRole === "supplier";
  const residentLocked = lockedRole === "resident";

  const lockedTitle = supplierLocked
    ? "רק עוד פרט קטן ונפתח לך אזור ספק"
    : residentLocked
      ? "רק עוד רגע ותוכל למצוא הצעות משתלמות"
      : `ברוכים הבאים${defaultName ? `, ${defaultName.split(" ")[0]}` : ""} 👋`;
  const lockedSubtitle = supplierLocked
    ? "נשלים את פרטי העסק הבסיסיים כדי שתוכל להתחיל לקבל פניות."
    : residentLocked
      ? "נשלים פרטים בסיסיים כדי להתאים לך הצעות לפי אזור ופרויקט."
      : "כדי להתאים לכם את החוויה — איך תרצו להשתמש ב-GroupBuild?";

  return (
    <div
      dir="rtl"
      className="min-h-[100dvh] w-full flex justify-center text-[#1F2937] relative overflow-hidden"
      style={{ background: "linear-gradient(170deg, #F7F5F0 0%, #EFEAE0 100%)" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <BrandMark className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(60vw,420px)] opacity-[0.06] select-none" />
      </div>

      <div className="relative z-10 w-full max-w-screen-sm flex flex-col px-6 py-8">
        <div className="text-center mb-5 animate-fade-up">
          <h1 className="text-[clamp(1.4rem,5vw,1.75rem)] font-extrabold leading-tight tracking-tight text-[#0B1220]">
            {lockedTitle}
          </h1>
          <div className="mt-3 h-[2px] w-10 rounded-full bg-[#0E6B5A] mx-auto" />
          <p className="mt-3 text-[#5B6472] text-[13px] font-medium leading-relaxed">
            {lockedSubtitle}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3.5 animate-fade-up">
          {!lockedRole && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <span className="text-[12px] font-bold tracking-wide text-[#6B7280] uppercase">בחר סוג חשבון</span>
                <div className="flex-1 h-px bg-[#ECEEF2]" />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {roles.map(({ id, label, icon: Icon, desc }) => (
                  <button
                    type="button"
                    key={id}
                    onClick={() => setRole(id)}
                    className={cn(
                      "p-3 rounded-[16px] text-right transition-all flex items-center gap-3 shadow-[0_2px_10px_-4px_rgba(10,31,61,0.08)] active:scale-[0.97]",
                      role === id
                        ? "bg-[#0E6B5A] text-white shadow-[0_8px_20px_-10px_rgba(10,31,61,0.45)]"
                        : "bg-white text-[#1F2937]"
                    )}
                  >
                    <div className={cn(
                      "h-10 w-10 rounded-[12px] flex items-center justify-center shrink-0 transition-colors",
                      role === id ? "bg-white/15 text-white" : "bg-[#F4F6FA] text-[#0E6B5A]"
                    )}>
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className={cn("text-sm font-bold leading-tight", role === id ? "text-white" : "text-[#1F2937]")}>{label}</div>
                      <div className={cn("text-[11px] leading-tight mt-0.5", role === id ? "text-white/70" : "text-[#6B7280]")}>{desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {supplierLocked && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-[12px] bg-[#E8F5F1] border border-[#B7DED2]">
              <Briefcase className="h-4 w-4 text-[#0E6B5A]" />
              <span className="text-[12px] font-semibold text-[#0E6B5A]">חשבון ספק</span>
            </div>
          )}

          {residentLocked && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-[12px] bg-[#EEF4FF] border border-[#DBE6FF]">
              <Building2 className="h-4 w-4 text-[#2563EB]" />
              <span className="text-[12px] font-semibold text-[#2563EB]">חשבון דייר</span>
            </div>
          )}

          <div className="relative">
            <UserIcon className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="שם מלא"
              required
              maxLength={60}
              className={fieldInput}
            />
          </div>

          {role === "resident" ? (
            <div className="relative">
              <MapPin className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="עיר"
                required
                maxLength={40}
                className={fieldInput}
              />
            </div>
          ) : (
            <div className="relative">
              <Briefcase className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
              <Input
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="שם העסק"
                required
                maxLength={60}
                className={fieldInput}
              />
            </div>
          )}

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={termsAccepted} onChange={e => setTermsAccepted(e.target.checked)} required />
            <span>קראתי ואני מסכים ל<a href={role === "supplier" ? "/terms/suppliers" : "/terms/residents"} target="_blank" rel="noopener noreferrer" className="text-[#0E6B5A] underline">תנאי השימוש</a></span>
          </label>
          <Button
            type="submit"
            disabled={loading || !termsAccepted}
            className="w-full h-[56px] rounded-[14px] text-[15px] font-bold bg-[#0E6B5A] hover:bg-[#0a5447] text-white shadow-[0_8px_20px_-10px_rgba(14,107,90,0.6)]"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "המשך"}
          </Button>

          <button
            type="button"
            onClick={async () => { clearIntent(); await supabase.auth.signOut(); navigate("/auth"); }}
            className="w-full text-center text-xs text-[#6B7280] hover:text-[#1F2937] transition-colors pt-2"
          >
            התנתק
          </button>
        </form>
      </div>
    </div>
  );
}
