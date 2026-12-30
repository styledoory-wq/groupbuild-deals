import { LanguageSelect } from "@/components/LanguageSelect";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useState, useLayoutEffect, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Building2, Briefcase, Mail, ArrowLeft, User as UserIcon, MapPin, Phone, Lock, Eye, EyeOff, HelpCircle } from "lucide-react";
import { BrandLogo, BrandMark } from "@/components/BrandLogo";
const groupBuildLogoCropped = { url: "/brand/groupbuild-mark.png" };
import { SupportButton } from "@/components/SupportButton";

import { useApp } from "@/store/AppStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { isAdminEmail, setAdminSession } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { markPendingSignupNotice, requestPendingSignupNotice, requestPendingWelcome } from "@/lib/welcomeMail";

import { toast } from "sonner";
import type { Role } from "@/types";
import { getFriendlyLoadError, withTimeout } from "@/lib/safeAsync";
import { CURRENT_TERMS_VERSION } from "@/lib/terms";
import { useQueryClient } from "@tanstack/react-query";
import { getWorkspaceSupplier, supplierCompletenessOptions } from "@/lib/supplierIdentityQuery";
import { preloadRoute } from "@/lib/routePreload";
import { translateAuthError } from "@/lib/authErrors";
import { Seo } from "@/components/seo/Seo";
import { IS_RESIDENTS_BUILD, IS_SUPPLIERS_BUILD } from "@/config/appMode";
import { consumePendingReturnUrl, isSafeReturnUrl, peekPendingReturnUrl } from "@/lib/returnUrl";
import { ArrowRight } from "lucide-react";
import {
  attachReferralCode,
  readStoredReferralCode,
  saveReferralCodeFromUrl,
} from "@/lib/supplierReferral";


type Mode = "signin" | "signup";

export default function Auth({ lockedRole }: { lockedRole?: Exclude<Role, "admin"> } = {}) {
  const { t: tr, dir: localeDir } = useLocale();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const routing = useRef<{ uid: string; promise: Promise<void> } | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const { setUser, projects } = useApp();
  // Native builds hard-lock the role so the auth screen can never expose the other flow.
  const effectiveLockedRole: Exclude<Role, "admin"> | undefined =
    lockedRole ?? (IS_RESIDENTS_BUILD ? "resident" : IS_SUPPLIERS_BUILD ? "supplier" : undefined);
  const [role, setRole] = useState<Exclude<Role, "admin">>(effectiveLockedRole ?? "resident");
  // Direct signup links remain supported; the combined entry opens sign-in.
  const mode: Mode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const setMode = (nextMode: Mode) => {
    setSearchParams(previous => {
      const next = new URLSearchParams(previous);
      next.set("mode", nextMode);
      return next;
    }, { replace: true, preventScrollReset: true });
  };
  const [loading, setLoading] = useState(false);
  const authSubmitting = useRef(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);


  // Form fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [projectId, setProjectId] = useState<string>("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [referralCode, setReferralCode] = useState("");


  useLayoutEffect(() => {
    document.body.classList.add("auth-fullscreen");
    return () => document.body.classList.remove("auth-fullscreen");
  }, []);

  // Persist ?ref= supplier referral code for signup attach
  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) {
      saveReferralCodeFromUrl(ref);
      setReferralCode((prev) => prev || ref.trim().toUpperCase());
    } else {
      const stored = readStoredReferralCode();
      if (stored) setReferralCode((prev) => prev || stored);
    }
  }, [searchParams]);


  // If already logged in → redirect by role
  useEffect(() => {
    let active = true;
    withTimeout(supabase.auth.getSession(), "בדיקת התחברות").then(async ({ data: { session } }) => {
      if (!active || !session) return;
      await routeForUser(session.user.id, session.user.email ?? "");
    }).catch((error) => setAuthError(getFriendlyLoadError(error, "לא הצלחנו לבדוק את מצב ההתחברות.")));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) {
        // Defer to avoid recursion
        setTimeout(() => {
          if (!active) return;
          routeForUser(session.user.id, session.user.email ?? "")
            .catch((error) => setAuthError(getFriendlyLoadError(error, "לא הצלחנו לטעון את החשבון.")));
        }, 0);
      }
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const routeForUser = (userId: string, userEmail: string) => {
    if (routing.current?.uid === userId) return routing.current.promise;
    const promise = performRouteForUser(userId, userEmail).finally(() => {
      if (routing.current?.promise === promise) routing.current = null;
    });
    routing.current = { uid: userId, promise };
    return promise;
  };

  const performRouteForUser = async (userId: string, userEmail: string) => {
    if (effectiveLockedRole === "supplier") void preloadRoute("/supplier");
    void requestPendingWelcome(userId, userEmail);
    // Load profile + roles + supplier record in parallel.
    // user_roles is the source of truth for role; profile.user_type is fallback only.
    setAuthError(null);
    const [{ data: profile, error: profileError }, { data: roles, error: rolesError }, supplierRow] = await Promise.all([
      withTimeout(supabase.from("profiles").select("*").eq("id", userId).maybeSingle(), "טעינת פרופיל"),
      withTimeout(supabase.from("user_roles").select("role").eq("user_id", userId), "טעינת הרשאות"),
      getWorkspaceSupplier(qc, userId, userEmail),
    ]);
    if (profileError || rolesError) throw profileError ?? rolesError;

    // Admin access is granted ONLY by verified email match.
    const isAdmin = isAdminEmail(userEmail);

    // Determine role: prefer user_roles, then profile.user_type, then supplier-record presence.
    const roleNames = (roles ?? []).map((r) => r.role as string);
    let resolvedRole: Role = "resident";
    if (isAdmin) {
      resolvedRole = "admin";
    } else if (roleNames.includes("supplier")) {
      resolvedRole = "supplier";
    } else if (profile?.user_type === "supplier") {
      resolvedRole = "supplier";
    } else if (supplierRow?.id) {
      // Fallback: supplier record exists even though role wasn't set.
      resolvedRole = "supplier";
    } else if (profile?.user_type === "resident" || roleNames.includes("resident")) {
      resolvedRole = "resident";
    }

    setUser({
      id: userId,
      role: resolvedRole,
      name: profile?.full_name ?? profile?.business_name ?? userEmail,
      phone: profile?.phone ?? "",
      email: profile?.email ?? userEmail,
      projectId: profile?.project_id ?? undefined,
    });

    if (resolvedRole === "admin") {
      setAdminSession(true);
      navigate("/admin");
      return;
    }
    setAdminSession(false);

    // Read intent (may have been set by /suppliers landing or /auth/supplier).
    let intent: string | null = null;
    try { intent = sessionStorage.getItem("gb_intent"); } catch { /* ignore */ }

    // Conflict: user chose supplier flow but already has a completed resident account.
    if (
      intent === "supplier" &&
      resolvedRole === "resident" &&
      (profile as { onboarding_completed?: boolean } | null)?.onboarding_completed
    ) {
      navigate("/onboarding?conflict=resident-vs-supplier");
      return;
    }

    // Symmetric conflict: chose resident flow but already has a completed supplier account.
    if (
      intent === "resident" &&
      resolvedRole === "supplier" &&
      (profile as { onboarding_completed?: boolean } | null)?.onboarding_completed
    ) {
      navigate("/onboarding?conflict=supplier-vs-resident");
      return;
    }

    // Intent matches resolved role → clear stale intent.
    if (
      (intent === "supplier" && resolvedRole === "supplier") ||
      (intent === "resident" && resolvedRole === "resident")
    ) {
      try { sessionStorage.removeItem("gb_intent"); } catch { /* ignore */ }
    }

    // New OAuth users (no explicit role chosen) → onboarding picker (intent-aware).
    const needsOnboarding =
      (profile as { onboarding_completed?: boolean } | null)?.onboarding_completed === false &&
      roleNames.length === 0 &&
      !supplierRow?.id;
    if (needsOnboarding) {
      navigate("/onboarding");
      return;
    }

    const returnUrl = searchParams.get("returnUrl") ?? searchParams.get("redirect") ?? searchParams.get("return") ?? searchParams.get("next");
    const storedReturn = consumePendingReturnUrl();
    const target = (returnUrl && isSafeReturnUrl(returnUrl)) ? returnUrl : storedReturn;
    if (target) { navigate(target, { replace: true }); return; }
    if (resolvedRole === "supplier") {
      // Gate: force onboarding until profile is complete
      try {
        void preloadRoute("/supplier");
        const { completeness } = await qc.fetchQuery(supplierCompletenessOptions(userId));
        if (!completeness.complete) {
          navigate("/supplier/onboarding");
          return;
        }
      } catch (e) {
        console.warn("[auth] supplier completeness check failed", e);
      }
      navigate("/supplier");
    }
    else navigate("/resident");
  };

  // (translateAuthError moved to src/lib/authErrors.ts)


  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authSubmitting.current) return;
    authSubmitting.current = true;
    setLoading(true);
    try {
      const { error } = await withTimeout(supabase.auth.signInWithPassword({ email, password }), "התחברות");
      if (error) throw error;
      // Redirect handled by onAuthStateChange
    } catch (err) {
      toast.error(translateAuthError(err));
    } finally {
      authSubmitting.current = false;
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      // Persist role intent so onboarding after OAuth callback stays role-locked.
      if (lockedRole === "supplier" || lockedRole === "resident") {
        try { sessionStorage.setItem("gb_intent", lockedRole); } catch { /* ignore */ }
      }
      // If a session already exists, sign out first so Google shows the account chooser
      // instead of silently re-using the current identity.
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) {
          await supabase.auth.signOut();
        }
      } catch { /* ignore */ }

      // Native builds: open Google in the system in-app browser sheet and return
      // to the app via Universal Link — never navigate the app WebView to a website.
      const { shouldUseNativeGoogleSignIn, signInWithGoogleNative } = await import("@/lib/nativeGoogleAuth");
      if (shouldUseNativeGoogleSignIn()) {
        const res = await signInWithGoogleNative();
        if (res.ok) return; // onAuthStateChange handles routing
        if (!res.cancelled) toast.error(translateAuthError(res.message ?? "ההתחברות עם Google נכשלה"));
        setLoading(false);
        return;
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        toast.error(translateAuthError(error.message ?? "ההתחברות עם Google נכשלה"));
        setLoading(false);
        return;
      }
      // Browser will redirect to Google
    } catch (err) {
      toast.error(err instanceof Error ? translateAuthError(err.message) : "ההתחברות עם Google נכשלה");
      setLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    setLoading(true);
    try {
      if (lockedRole === "supplier" || lockedRole === "resident") {
        try { sessionStorage.setItem("gb_intent", lockedRole); } catch { /* ignore */ }
      }
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session) await supabase.auth.signOut();
      } catch { /* ignore */ }

      // Native iOS: the managed broker path (/~oauth/initiate) does not exist
      // inside the app bundle, so use Apple's native sign-in sheet instead.
      const { shouldUseNativeAppleSignIn, signInWithAppleNative } = await import("@/lib/nativeAppleAuth");
      if (shouldUseNativeAppleSignIn()) {
        const res = await signInWithAppleNative();
        if (res.ok) return; // onAuthStateChange handles routing
        if (!res.cancelled) toast.error(translateAuthError(res.message ?? "ההתחברות עם Apple נכשלה"));
        setLoading(false);
        return;
      }


      // Managed Apple provider. Apple returns the name only on first authorization;
      // it is persisted to the profile by backfillOAuthProfileName on the auth-state event.
      const { lovable } = await import("@/integrations/lovable/index");
      const result = await lovable.auth.signInWithOAuth("apple", {
        redirect_uri: window.location.origin,
      });

      if (result.error) {
        toast.error(translateAuthError(result.error.message ?? "ההתחברות עם Apple נכשלה"));
        setLoading(false);
        return;
      }
      if (result.redirected) return;

    } catch (err) {
      toast.error(err instanceof Error ? translateAuthError(err.message) : "ההתחברות עם Apple נכשלה");
      setLoading(false);
    }
  };


  const getSiteOrigin = () => {
    if (import.meta.env.VITE_RELEASE_CHANNEL === "staging") return window.location.origin;
    const host = window.location.hostname;
    // Always send confirmation links to the production custom domain,
    // even if the user signs up from the lovable.app preview.
    if (host.endsWith("lovable.app") || host.endsWith("lovable.dev")) {
      return "https://www.groupbuild.co.il";
    }
    return window.location.origin;
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      toast.error(tr("הזינו אימייל ואז לחצו 'שכחתי סיסמה'"));
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${getSiteOrigin()}/reset-password`,
      });
      if (error) throw error;
      toast.success(tr("שלחנו אליכם קישור לאיפוס סיסמה במייל"));
    } catch (err) {
      toast.error(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authSubmitting.current) return;
    if (!email.trim()) { toast.error(tr("יש להזין כתובת אימייל")); return; }
    if (!password || password.length < 6) { toast.error(tr("סיסמה חייבת להיות באורך של 6 תווים לפחות")); return; }
    if (!fullName.trim()) { toast.error(tr("יש להזין שם מלא")); return; }
    if (role === "resident" && !city.trim()) { toast.error(tr("יש להזין עיר")); return; }
    if (role === "supplier" && !businessName.trim()) { toast.error(tr("יש להזין שם עסק")); return; }
    if (role === "supplier") {
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 9) { toast.error(tr("יש להזין מספר טלפון תקין (לפחות 9 ספרות)")); return; }
    }
    if (!termsAccepted) {
      toast.error(tr("יש לאשר את תנאי השימוש כדי להמשיך"));
      return;
    }
    authSubmitting.current = true;
    setLoading(true);
    setAuthError(null);
    try {
      const redirectUrl = `${getSiteOrigin()}/`;
      const { data, error } = await withTimeout(supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName.trim(),
            city: city.trim(),
            user_type: role,
            business_name: businessName.trim(),
            phone: phone.trim(),
            project_id: projectId || null,
          },
        },
      }), "הרשמה");
      if (error) throw error;

      // Supabase returns a fake user (identities === []) when email is already registered.
      const identities = (data.user as { identities?: unknown[] } | null)?.identities;
      if (data.user && Array.isArray(identities) && identities.length === 0) {
        toast.error(tr("משתמש כבר רשום במערכת. נסה להתחבר או לאפס סיסמה."));
        setMode("signin");
        return;
      }

      const newUserId = data.user?.id;
      if (newUserId) {
        supabase.from("profiles").update({
          terms_accepted: true,
          terms_accepted_at: new Date().toISOString(),
          terms_version: CURRENT_TERMS_VERSION,
        }).eq("id", newUserId).then(({ error: pErr }) => {
          if (pErr) console.warn("[signup] terms update failed", pErr);
        });
      }
      // Signup may return no session when email confirmation is required.
      // Retain the notice until the verified account signs in.
      if (newUserId) {
        const signupRole = role === "supplier" ? "supplier" : "resident";
        markPendingSignupNotice(newUserId, signupRole);
        if (data.session) void requestPendingSignupNotice(newUserId, signupRole);
      }

      // Only request a welcome email after obtaining an authenticated session.
      // Confirmation mail is handled by the signed auth hook.
      if (newUserId) {
        try { localStorage.setItem("gb_welcome_pending:" + newUserId, "1"); } catch { /* ignore */ }
      }
      if (data.session && newUserId) void requestPendingWelcome(newUserId, email.trim());

      // Attach supplier referral code (fire-and-forget; never block signup)
      if (role === "supplier") {
        const code = (referralCode || readStoredReferralCode() || "").trim();
        if (code) {
          void attachReferralCode(code).catch(() => {
            /* swallow */
          });
        }
      }

      // If Supabase returned a live session (auto-confirm on) → go straight in.
      if (data.session) {
        toast.success(tr("נרשמת בהצלחה!"));
        // Residents keep their pre-auth destination (deal page, supplier page…);
        // suppliers must finish onboarding first — the returnUrl stays stored.
        const pending = role === "supplier" ? null : consumePendingReturnUrl();
        navigate(pending ?? (role === "supplier" ? "/supplier/onboarding" : "/resident"));
        return;
      }

      toast.success(tr("נרשמתם בהצלחה! שלחנו לך מייל אישור — בדוק את תיבת הדואר שלך"));
    } catch (err) {
      const translated = translateAuthError(err);
      setAuthError(translated);
      toast.error(translated);
    } finally {
      authSubmitting.current = false;
      setLoading(false);
    }
  };


  const roles: { id: Exclude<Role, "admin">; label: string; icon: React.ComponentType<{ className?: string }>; desc: string }[] = [
    { id: "resident", label: "דייר", icon: Building2, desc: "הצטרפו לעסקאות" },
    { id: "supplier", label: "ספק", icon: Briefcase, desc: "צרו הצעות" },
  ];

  // Unified with Categories: light surface, white controls, soft shadows.
  const fieldWrap = "relative";
  const fieldInput =
    "h-[56px] w-full rounded-[14px] bg-white pr-12 pl-4 text-[16px] text-[#1F2937] placeholder:text-[#9CA3AF] text-right border border-[#E0E4E8] shadow-[0_2px_8px_rgba(0,0,0,0.08)] focus:shadow-[0_0_0_3px_rgba(14,107,90,0.22),0_4px_14px_-4px_rgba(10,31,61,0.12)] focus:outline-none focus:ring-0 transition-all duration-200";

  return (
    <div
      dir={localeDir}
      className="auth-screen min-h-[100dvh] w-full flex justify-center text-[#1F2937] relative overflow-hidden"
      style={{ background: "linear-gradient(170deg, var(--page-bg) 0%, #DDE5E3 100%)" }}
    >
      <Seo title={"התחברות והרשמה | GroupBuild"} description={"כניסה או הרשמה מהירה לפלטפורמת GroupBuild — לדיירים ולספקים."} path="/auth" noindex />
      {/* Brand-tinted background — emerald glows + faint logo watermark */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-32 -right-24 h-[420px] w-[420px] rounded-full blur-3xl opacity-[0.28]"
          style={{ background: "radial-gradient(circle, #34A88E 0%, transparent 65%)" }}
        />
        <div
          className="absolute -bottom-40 -left-24 h-[460px] w-[460px] rounded-full blur-3xl opacity-[0.22]"
          style={{ background: "radial-gradient(circle, #0E6B5A 0%, transparent 65%)" }}
        />
        <BrandMark
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(64vw,460px)] opacity-[0.07] brightness-150 saturate-[0.5] select-none"
        />
      </div>

      <div
        className="relative z-10 w-full max-w-screen-sm flex flex-col px-6"
        style={{
          paddingTop: "max(env(safe-area-inset-top), 28px)",
          paddingBottom: "max(env(safe-area-inset-bottom), 20px)",
        }}
      >
        {/* Brand header — clean logo, no badge */}
        {/* Back button — never leaves guests stranded inside auth. */}
        <div className="pt-1 animate-fade-up flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              const stored = peekPendingReturnUrl();
              const q = searchParams.get("returnUrl") ?? searchParams.get("redirect") ?? searchParams.get("return") ?? searchParams.get("next");
              const target = (q && isSafeReturnUrl(q)) ? q : stored;
              if (target) { navigate(target); return; }
              if (window.history.length > 1) {
                try { navigate(-1); return; } catch { /* fall through */ }
              }
              navigate("/", { replace: true });
            }}
            aria-label={tr("חזרה")}
            className="inline-flex items-center gap-1.5 text-[#0E6B5A] text-[13px] font-semibold h-10 pr-2 pl-3 rounded-full hover:bg-[#0E6B5A]/8 transition-colors"
          >
            <ArrowRight className="h-4 w-4" />
            {tr("חזרה")}
          </button><LanguageSelect compact />
        </div>
        <div className="pt-4 pb-2 animate-fade-up flex flex-col items-center text-center">
          <img
            src={groupBuildLogoCropped.url}
            alt="GroupBuild"
            className="h-20 sm:h-24 w-auto select-none object-contain"
            draggable={false}
          />
          {lockedRole === "supplier" && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0E6B5A]/10 px-3 py-1 text-[11px] font-bold text-[#0E6B5A] ring-1 ring-[#0E6B5A]/20">
              <Briefcase className="h-3 w-3" />
              {tr("חשבון ספק")}
            </div>
          )}
          {lockedRole === "resident" && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0E6B5A]/10 px-3 py-1 text-[11px] font-bold text-[#0E6B5A] ring-1 ring-[#0E6B5A]/20">
              <Building2 className="h-3 w-3" />
              {tr("חשבון דייר")}
            </div>
          )}
          <h1 className={cn(
            "text-[clamp(1.55rem,5.6vw,1.95rem)] font-extrabold leading-tight tracking-tight text-[#0B1220]",
            lockedRole ? "mt-3" : "mt-8",
          )}>
            {lockedRole === "supplier"
              ? (mode === "signin" ? tr("התחברות לחשבון ספק") : tr("פותחים חשבון ספק"))
              : lockedRole === "resident"
                ? (mode === "signin" ? tr("התחברות לחשבון דייר") : tr("פותחים חשבון דייר"))
                : (mode === "signin" ? tr("מתחברים לעסקאות טובות יותר") : tr("בואו נצא לדרך"))}
          </h1>
          <div className="mt-3 h-[2px] w-10 rounded-full bg-[#0E6B5A]" />
          <p className="mt-3 text-[#5B6472] text-[13px] font-medium leading-relaxed max-w-[22rem]">
            {lockedRole === "supplier"
              ? tr("הצטרף ל-GroupBuild וקבל פניות מפרויקטים ודיירים שמחפשים ספקים אמינים")
              : lockedRole === "resident"
                ? tr("מצא הצעות משתלמות וחסוך יחד עם דיירים נוספים")
                : (mode === "signin"
                    ? tr("דיירים וספקים מתחברים לפלטפורמה אחת ויוצרים כוח קנייה שחוסך כסף לכולם")
                    : tr("פתחו חשבון בדקות ספורות והצטרפו לכוח הקנייה של הפרויקט שלכם"))}
          </p>
        </div>



        {/* Both account actions are visible before the first form field. */}
        <div role="group" aria-label={tr("הרשמה / התחברות")}
          className="mt-4 mb-1 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#d9ded1] bg-[#fffdf8] p-1.5 shadow-sm">
          {(["signin", "signup"] as const).map(option => (
            <button key={option} type="button" disabled={loading}
              aria-pressed={mode === option}
              onClick={() => { if (option !== mode) setMode(option); }}
              className={cn(
                "min-h-12 w-full rounded-xl px-2 text-base font-bold leading-tight transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e6b5a] disabled:opacity-60",
                mode === option ? "bg-[#123f30] text-white shadow-sm" : "bg-transparent text-[#123f30] hover:bg-[#e6ede3]"
              )}>
              {tr(option === "signin" ? "התחברות" : "הרשמה")}
            </button>
          ))}
        </div>

        {authError && (
          <div className="mt-3 rounded-[16px] bg-[#FEE2E2] px-4 py-2.5 text-sm text-[#DC2626] leading-relaxed shadow-[0_2px_10px_-4px_rgba(10,31,61,0.08)]">
            {authError}
          </div>
        )}

        {/* Forms */}
        <div className="flex flex-col py-3">
          {mode === "signin" ? (
            <form onSubmit={handleSignIn} className="space-y-3.5 animate-fade-up">
              <div className={fieldWrap}>
                <Mail className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
                <Input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  enterKeyHint="next"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={tr("כתובת מייל")}
                  dir={localeDir}
                  required
                  className={fieldInput}
                />
              </div>
              <div className={fieldWrap}>
                <Lock className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
                <Input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tr("סיסמה")}
                  required
                  dir={localeDir}
                  className={cn(fieldInput, "pl-12")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? tr("הסתר סיסמה") : tr("הצג סיסמה")}
                  className="absolute left-2 top-1/2 -translate-y-1/2 h-11 w-11 grid place-items-center rounded-full text-[#6B7280] hover:text-[#1F2937] hover:bg-[#F0EEE7] active:scale-95 transition"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={loading}
                  className="text-xs text-[#6B7280] hover:text-[#1F2937] transition-colors underline-offset-4 hover:underline"
                >
                  {tr("שכחתי סיסמה ›")}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-3.5 animate-fade-up">
              {/* Account type selector with explicit title — hidden when role is locked via route */}
              {!effectiveLockedRole && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 px-1">
                  <span className="text-[12px] font-bold tracking-wide text-[#6B7280] uppercase">{tr("בחר סוג חשבון")}</span>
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
                      <div
                        className={cn(
                           "h-10 w-10 rounded-[12px] flex items-center justify-center shrink-0 transition-colors",
                          role === id ? "bg-white/15 text-white" : "bg-[#F4F6FA] text-[#0E6B5A]"
                        )}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <div className={cn("text-sm font-bold leading-tight", role === id ? "text-white" : "text-[#1F2937]")}>{label}</div>
                        <div className={cn("text-[11px] leading-tight mt-0.5", role === id ? "text-white/70" : "text-[#6B7280]")}>{desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="h-px bg-[#ECEEF2] mt-1" />
              </div>
              )}


              <div className={fieldWrap}>
                <UserIcon className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={tr("שם מלא")}
                  required
                  maxLength={60}
                  className={fieldInput}
                />
              </div>

              {role === "resident" && (
                <>
                  <div className={fieldWrap}>
                    <MapPin className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
                    <Input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder={tr("עיר")}
                      required
                      maxLength={40}
                      className={fieldInput}
                    />
                  </div>
                  <div className={fieldWrap}>
                    <Building2 className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
                    <select
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      className={cn(fieldInput, "appearance-none cursor-pointer")}
                      style={{ color: projectId ? "#1F2937" : "#9CA3AF" }}
                    >
                      <option value="" style={{ color: "#1F2937" }}>{tr("פרויקט (אופציונלי)")}</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id} style={{ color: "#1F2937" }}>
                          {p.name} — {p.city}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {role === "supplier" && (
                <>
                  <div className={fieldWrap}>
                    <Briefcase className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
                    <Input
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder={tr("שם העסק")}
                      required
                      maxLength={80}
                      className={fieldInput}
                    />
                  </div>
                  <div className={fieldWrap}>
                    <Phone className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
                    <Input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      enterKeyHint="next"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={tr("טלפון ליצירת קשר")}
                      required
                      dir="ltr"
                      maxLength={20}
                      className={cn(fieldInput, "text-left")}
                    />
                  </div>
                  <div className={fieldWrap}>
                    <Input
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                      placeholder={tr("קוד הפניה (אופציונלי)")}
                      maxLength={32}
                      dir="ltr"
                      autoComplete="off"
                      className={cn(fieldInput, "text-left pr-4")}
                    />
                  </div>
                </>
              )}

              <div className={fieldWrap}>
                <Mail className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
                <Input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  enterKeyHint="next"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={tr("כתובת מייל")}
                  dir={localeDir}
                  required
                  className={fieldInput}
                />
              </div>

              <div className={fieldWrap}>
                <Lock className="absolute right-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#0E6B5A] pointer-events-none" />
                <Input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tr("סיסמה")}
                  required
                  dir={localeDir}
                  className={cn(fieldInput, "pl-12")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? tr("הסתר סיסמה") : tr("הצג סיסמה")}
                  className="absolute left-2 top-1/2 -translate-y-1/2 h-11 w-11 grid place-items-center rounded-full text-[#6B7280] hover:text-[#1F2937] hover:bg-[#F0EEE7] active:scale-95 transition"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>


              <label className="flex items-start gap-2 text-xs text-[#6B7280] cursor-pointer pt-1 px-1">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0E6B5A]"
                />
                <span>
                  קראתי ואני מאשר את{" "}
                  <Link
                    to={role === "supplier" ? "/terms/suppliers" : "/terms/residents"}
                    className="font-bold text-[#0A5446] underline-offset-2 hover:underline"
                  >
                    תנאי השימוש
                  </Link>
                </span>
              </label>
            </form>
          )}
        </div>

        {/* Primary CTA — rounded square with arrow, not pill */}
        <div className="space-y-4">
          {mode === "signin" ? (
            <Button
              type="button"
              onClick={(e) => handleSignIn(e as unknown as React.FormEvent)}
              disabled={loading}
              className="w-full h-[56px] rounded-[14px] text-base flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(10,31,61,0.35)]"
            >
              {loading ? tr("מתחבר…") : tr("המשך לחשבון שלי")}
              <ArrowLeft className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={(e) => handleSignUp(e as unknown as React.FormEvent)}
              disabled={loading || !termsAccepted}
              className="w-full h-[56px] rounded-[14px] text-base disabled:opacity-60 flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(10,31,61,0.35)]"
            >
              {loading ? tr("נרשם…") : tr("פתחו את החשבון")}
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}

          {/* Divider + Google sign-in */}
          <div className="flex items-center gap-3" aria-hidden>
            <div className="h-px flex-1 bg-[#D8DDE3]" />
            <span className="text-xs text-[#6B7280]">או</span>
            <div className="h-px flex-1 bg-[#D8DDE3]" />
          </div>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full h-[56px] rounded-[14px] bg-white text-[#1F2937] text-[15px] font-semibold flex items-center justify-center gap-3 border border-[#E0E4E8] shadow-[0_2px_10px_-4px_rgba(10,31,61,0.12)] hover:shadow-[0_4px_14px_-4px_rgba(10,31,61,0.18)] transition-all active:scale-[0.99] disabled:opacity-60"
          >
            <svg className="h-5 w-5" viewBox="0 0 48 48" aria-hidden>
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.1 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.1 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
              <path fill="#4CAF50" d="M24 44c5.4 0 10.3-2.1 14-5.4l-6.5-5.5c-2 1.5-4.6 2.4-7.5 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.6l6.5 5.5c-.5.4 7-5.1 7-15.1 0-1.3-.1-2.4-.4-3.5z"/>
            </svg>
            התחבר עם Google
          </button>

          <button
            type="button"
            onClick={handleAppleSignIn}
            disabled={loading}
            className="w-full h-[56px] rounded-[14px] bg-white text-[#1F2937] text-[15px] font-semibold flex items-center justify-center gap-3 border border-[#E0E4E8] shadow-[0_2px_10px_-4px_rgba(10,31,61,0.12)] hover:shadow-[0_4px_14px_-4px_rgba(10,31,61,0.18)] transition-all active:scale-[0.99] disabled:opacity-60"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M16.36 12.78c.02 2.5 2.19 3.33 2.21 3.34-.02.06-.35 1.19-1.14 2.36-.69 1.01-1.4 2.02-2.53 2.04-1.11.02-1.46-.66-2.73-.66-1.27 0-1.66.64-2.71.68-1.09.04-1.92-1.09-2.61-2.1-1.42-2.05-2.5-5.8-1.05-8.34.72-1.26 2.01-2.06 3.41-2.08 1.07-.02 2.08.72 2.73.72.65 0 1.88-.89 3.17-.76.54.02 2.05.22 3.02 1.64-.08.05-1.8 1.05-1.78 3.16M14.3 5.2c.58-.7.97-1.67.86-2.64-.83.03-1.84.55-2.44 1.25-.53.62-1 1.61-.87 2.56.93.07 1.87-.47 2.45-1.17"/>
            </svg>
            התחבר עם Apple
          </button>




          {/* Secondary: how it works */}
          <div className="flex items-center justify-center">
            <Link
              to="/"
              className="flex items-center gap-1.5 text-xs text-[#6B7280] hover:text-[#1F2937] transition-colors"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {tr("איך זה עובד?")}

            </Link>
          </div>
        </div>
      </div>
      <div
        className="fixed z-40 top-4 left-4"
        style={{ top: "calc(env(safe-area-inset-top) + 12px)" }}
      >
        <SupportButton />
      </div>
    </div>
  );
}

