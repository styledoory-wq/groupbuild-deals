import { LanguageSelect } from "@/components/LanguageSelect";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogOut, Building2, Phone, Mail, Pencil, FileText, Wallet,
  ChevronLeft, Bell, Shield, Ticket, Camera, Trash2, Coins,
} from "lucide-react";

import { BottomNav } from "@/components/layout/BottomNav";
import { useApp } from "@/store/AppStore";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { resizeToPreset } from "@/lib/imageResize";
import { ErrorState, EmptyState, LoadingState } from "@/components/ds";

export default function ResidentProfile() {
  const { t: tr, dir: localeDir } = useLocale();
  const navigate = useNavigate();
  const { user, logout, projects } = useApp();
  const project = projects.find((p) => p.id === user?.projectId);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isCommittee, setIsCommittee] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    const cacheKey = `avatar:${user.id}`;
    const cached = sessionStorage.getItem(cacheKey);
    let cancelled = false;
    setProfileLoading(true);
    setProfileError(false);
    (async () => {
      const { data, error } = await supabase.from("profiles").select("avatar_url").eq("id", user.id).maybeSingle();
      if (cancelled) return;
      if (error) {
        setProfileError(true);
        setProfileLoading(false);
        return;
      }
      setProfileLoading(false);
      if (cached) { setAvatarUrl(cached); return; }
      const path = (data as { avatar_url?: string | null } | null)?.avatar_url;
      if (!path) return;
      const { data: signed } = await supabase.storage.from("avatars").createSignedUrl(path, 3600);
      if (!cancelled && signed?.signedUrl) {
        sessionStorage.setItem(cacheKey, signed.signedUrl);
        setAvatarUrl(signed.signedUrl);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id, reloadTick]);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
      const isC = (data ?? []).some((r) => (r as { role: string }).role === "committee");
      if (!cancelled) setIsCommittee(isC);
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  const handleLogout = async () => {
    await logout();
    toast.success(tr("התנתקת בהצלחה"));
    navigate("/", { replace: true });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    setUploading(true);
    try {
      const resized = await resizeToPreset(file, "avatar");
      const ext = resized.type === "image/webp" ? "webp" : "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, resized, {
        upsert: true,
        cacheControl: "31536000",
        contentType: resized.type,
      });
      if (upErr) throw upErr;
      await supabase.from("profiles").update({ avatar_url: path }).eq("id", user.id);
      const { data: signed } = await supabase.storage.from("avatars").createSignedUrl(path, 3600);
      if (signed?.signedUrl) {
        sessionStorage.setItem(`avatar:${user.id}`, signed.signedUrl);
        setAvatarUrl(signed.signedUrl);
      }
      toast.success(tr("התמונה עודכנה"));
    } catch (err) {
      toast.error(tr("שגיאה בהעלאת תמונה"));
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const initials = (user?.name ?? "").trim().split(/\s+/).slice(0, 2).map((p) => p.charAt(0)).join("");

  const actions = [
    { label: "עריכת פרופיל", icon: Pencil, onClick: () => navigate("/resident/profile/edit") },
    isCommittee
      ? { label: "ניהול ועד הבית", icon: Building2, onClick: () => navigate("/committee") }
      : { label: "בקשת הרשאת ועד בית", icon: Building2, onClick: () => navigate("/committee/request") },
    { label: "הפיקדונות שלי", icon: Wallet, onClick: () => navigate("/resident/deposits") },
    { label: "הקרדיטים שלי", icon: Coins, onClick: () => navigate("/resident/credits") },
    { label: "ההטבה שלי", icon: Ticket, onClick: () => navigate("/resident/my-vouchers") },
    { label: "המסמכים שלי", icon: FileText, onClick: () => navigate("/resident/documents") },
    { label: "התראות", icon: Bell, onClick: () => navigate("/resident/notifications") },
    { label: "מדיניות פרטיות", icon: Shield, onClick: () => navigate("/resident/privacy") },
  ];

  const shell = (content: React.ReactNode) => (
    <div dir={localeDir} className="min-h-screen min-h-[100dvh] w-full" style={{ background: "var(--page-bg)" }}>
      <div
        className="mx-auto w-full max-w-[var(--app-max-w)] pt-[env(safe-area-inset-top)] flex items-center justify-center"
        style={{ minHeight: "60dvh", paddingBottom: "calc(env(safe-area-inset-bottom) + var(--dock-height) + 24px)" }}
      >
        {content}
      </div>
      <BottomNav role="resident" />
    </div>
  );

  if (profileError) {
    return shell(
      <ErrorState
        title={tr("לא הצלחנו לטעון את הפרופיל")}
        description={tr("ייתכן שהחיבור לרשת נקטע. אפשר לנסות שוב.")}
        onRetry={() => setReloadTick((n) => n + 1)}
      />,
    );
  }

  if (profileLoading) {
    return shell(<LoadingState label={tr("טוען את הפרופיל...")} />);
  }

  if (!user) {
    return shell(
      <EmptyState
        title={tr("אין פרופיל להצגה")}
        description={tr("התחברו כדי לצפות בפרטים האישיים שלכם.")}
      />,
    );
  }

  return (
    <div dir={localeDir} className="min-h-screen min-h-[100dvh] w-full" style={{ background: "var(--page-bg)" }}>
      <div
        className="mx-auto w-full max-w-[var(--app-max-w)] pt-[env(safe-area-inset-top)]"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + var(--dock-height) + 24px)" }}
      >
        {/* Hero — avatar + name */}
        <section className="gb-profile-hero px-5 pt-6 pb-6 text-center">
          <div className="relative inline-block">
            <div className="h-28 w-28 rounded-full gb-premium-surface border border-[var(--champagne)] flex items-center justify-center overflow-hidden">
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="text-[34px] font-extrabold text-[var(--text-primary)] tracking-tight">{initials || "?"}</span>
              )}
            </div>
            <label className="absolute bottom-0 left-0 h-11 w-11 rounded-full bg-[var(--brand-primary)] flex items-center justify-center shadow-[0_4px_12px_-4px_rgba(14,107,90,0.5)] cursor-pointer active:scale-95 transition-transform">
              <Camera className="h-4 w-4 text-white" strokeWidth={2.4} />
              <input type="file" aria-label={tr("העלאת תמונת פרופיל")} accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
            </label>
          </div>
          <h1 className="mt-4 text-[24px] font-extrabold text-[var(--text-primary)] tracking-tight">{user?.name}</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1 font-medium">
            {tr("דייר")}{project ? ` · ${project.name}` : ""}
          </p>
        </section>

        {/* Info card */}
        {(user?.phone || user?.email || user?.apartment) && (
          <div className="px-5">
            <div className="gb-premium-surface rounded-[24px] divide-y divide-[#F7F5F0]">
              {user?.phone && (
                <InfoRow icon={Phone} label={tr("טלפון")} value={user.phone} />
              )}
              {user?.email && (
                <InfoRow icon={Mail} label={tr("אימייל")} value={user.email} />
              )}
              {project && user?.apartment && (
                <InfoRow icon={Building2} label={tr("דירה")} value={String(user.apartment)} />
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="px-5 mt-5 space-y-2">
          <LanguageSelect />
          {actions.map(({ label, icon: Icon, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="tap-target w-full min-h-[60px] rounded-[20px] px-4 flex items-center justify-between gb-premium-surface active:scale-[0.99] transition-transform"
            >
              <span className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-xl gb-premium-icon-well flex items-center justify-center">
                  <Icon className="h-[18px] w-[18px] text-[#31594B]" strokeWidth={2} />
                </span>
                <span className="text-[15px] font-bold text-[var(--text-primary)] tracking-tight break-words">{tr(label)}</span>
              </span>
              <ChevronLeft className="h-5 w-5 text-[#9CA3AF]" strokeWidth={2.2} />
            </button>
          ))}

          <button
            onClick={handleLogout}
            className="mt-4 w-full h-[56px] rounded-[20px] px-4 flex items-center justify-center gap-2 gb-premium-surface border border-[#FECACA] text-[#DC2626] active:scale-[0.99] transition-transform"
          >
            <LogOut className="h-[18px] w-[18px]" strokeWidth={2.2} />
            <span className="text-[15px] font-bold tracking-tight">{tr("התנתקות")}</span>
          </button>

          <button
            onClick={() => navigate("/resident/delete-account")}
            className="mt-2 w-full h-[48px] rounded-[16px] px-4 flex items-center justify-center gap-2 text-[var(--text-secondary)] active:scale-[0.99] transition-transform"
          >
            <Trash2 className="h-4 w-4" strokeWidth={2} />
            <span className="text-[13px] font-semibold tracking-tight">{tr("מחיקת חשבון")}</span>
          </button>
        </div>
      </div>
      <BottomNav role="resident" />
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Phone; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span className="h-9 w-9 rounded-xl gb-premium-icon-well flex items-center justify-center shrink-0">
        <Icon className="h-4 w-4 text-[#31594B]" strokeWidth={2.2} />
      </span>
      <div className="flex-1 min-w-0 text-right">
        <div className="text-[11px] text-[var(--text-secondary)] font-semibold">{label}</div>
        <div className="text-[14px] font-bold text-[var(--text-primary)] truncate">{value}</div>
      </div>
    </div>
  );
}
