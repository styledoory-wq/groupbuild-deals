import { LanguageSelect } from "@/components/LanguageSelect";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft, Building2, CreditCard, Settings, Bell, LifeBuoy, LogOut,
  ShieldCheck, Clock, type LucideIcon,
} from "lucide-react";
import { MobileShell } from "@/components/layout/MobileShell";
import { BottomNav } from "@/components/layout/BottomNav";
import { useApp } from "@/store/AppStore";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { resolveSupplierForUser } from "@/lib/supplierAuth";
import { loadSupplierCompletenessForUser, type SupplierCompleteness } from "@/lib/supplierCompleteness";
import { SupplierPendingBanner, isSupplierLive } from "@/components/supplier/SupplierWorkspace";
import { SUPPLIER } from "@/lib/supplierUi";

type Row = {
  icon: LucideIcon;
  label: string;
  sub?: string;
  to?: string;
  onClick?: () => void;
  unavailable?: boolean;
};

export default function SupplierAccount() {
  const { t: tr, dir: localeDir } = useLocale();
  const navigate = useNavigate();
  const { user, logout } = useApp();
  const [approvalStatus, setApprovalStatus] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState<string | null>(null);
  const [completeness, setCompleteness] = useState<SupplierCompleteness | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: session } = await supabase.auth.getSession();
        const uid = session.session?.user?.id;
        const email = session.session?.user?.email ?? "";
        if (!uid) return;
        const sup = await resolveSupplierForUser<{ id: string; business_name: string; approval_status: string }>(
          uid, email, "id, business_name, approval_status",
        );
        if (cancelled || !sup) return;
        setApprovalStatus(sup.approval_status);
        setBusinessName(sup.business_name);
        try {
          const { completeness: comp } = await loadSupplierCompletenessForUser(uid);
          if (!cancelled) setCompleteness(comp);
        } catch { /* ignore */ }
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleLogout = async () => {
    try { await supabase.auth.signOut(); } catch { /* ignore */ }
    await logout();
    toast.success(tr("התנתקת בהצלחה"));
    navigate("/", { replace: true });
  };

  const rows: Row[] = [
    { icon: Building2, label: "פרופיל העסק", sub: "פרטים, תחומים, אזורים ומיתוג", to: "/supplier/profile/edit" },
    { icon: CreditCard, label: "מנוי וחיובים", sub: "תכנית, חשבוניות, אמצעי תשלום", unavailable: true },
    { icon: Settings, label: "הגדרות", sub: "שפה, אזור פעילות, פרטיות", unavailable: true },
    { icon: Bell, label: "התראות", sub: "Email, Push, וואטסאפ", to: "/settings/notifications" },
    { icon: LifeBuoy, label: "תמיכה", sub: "מרכז עזרה, צור קשר", to: "/support" },
  ];

  const displayName = businessName || user?.name || "החשבון שלי";
  const initial = (displayName?.[0] ?? "ס").toUpperCase();
  const live = isSupplierLive(approvalStatus);
  const percent = completeness?.percent ?? null;

  return (
    <MobileShell className="bg-[#E8E3DB]">
      <div className="min-h-screen pb-8" style={{ background: SUPPLIER.pageBg }} dir={localeDir}>
        <header className="px-5 pt-6 pb-4">
          <h1 className="text-[22px] font-bold text-foreground tracking-tight">{tr("חשבון")}</h1>
          <p className="text-[13px] text-muted-foreground mt-1">{tr("ניהול העסק והגדרות")}</p>
        </header>

        <div className="px-5 mb-4 space-y-3"><LanguageSelect />
          <SupplierPendingBanner status={approvalStatus} />
        </div>

        {/* Identity card */}
        <section className="px-5">
          <div className={SUPPLIER.cardPad}>
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#31594B] to-[#537463] text-white font-bold text-[20px] flex items-center justify-center">
                {initial}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-[16px] text-foreground truncate">{displayName === "החשבון שלי" ? tr(displayName) : displayName}</div>
                <div className="text-[12px] text-muted-foreground truncate mt-0.5">{user?.email ?? tr("ספק")}</div>
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-full ${
                      live
                        ? "bg-[#EAE5DC] text-[#31594B]"
                        : approvalStatus === "rejected"
                          ? "bg-[#FEE2E2] text-[#991B1B]"
                          : "bg-[#FEF3C7] text-[#92400E]"
                    }`}
                  >
                    {live ? <ShieldCheck className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                    {live ? tr("מאושר") : approvalStatus === "rejected" ? tr("נדחה") : tr("ממתין לאישור")}
                  </span>
                  {percent != null && (
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      {tr("פרופיל")} {percent}%
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => navigate("/supplier/profile/edit")}
                className="text-[13px] font-semibold text-[#31594B] shrink-0"
              >
                {tr("עריכה")}
              </button>
            </div>

            {percent != null && percent < 100 && (
              <div className="mt-4 pt-4 border-t border-[#EAE5DC]">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-[#31594B]">{percent}%</span>
                  <span className="text-[12px] font-semibold text-foreground">{tr("השלמת פרופיל")}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#EAE5DC] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${percent}%`, background: "linear-gradient(90deg,#31594B,#537463)" }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/supplier/profile/edit")}
                  className="mt-2 text-[12px] font-bold text-[#31594B]"
                >
                  השלמת פרטים חסרים
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Settings list — available first */}
        <section className="px-5 mt-5 space-y-3">
          <div className={SUPPLIER.card + " overflow-hidden"}>
            {rows.filter((r) => !r.unavailable).map((r, i, arr) => {
              const Icon = r.icon;
              const onClick = r.onClick ?? (r.to ? () => navigate(r.to!) : undefined);
              return (
                <button
                  key={r.label}
                  type="button"
                  onClick={onClick}
                  className={"tap-target " + (
                    "w-full flex items-center gap-3 p-4 text-right active:bg-[#F5F1EA] transition" +
                    (i < arr.length - 1 ? " border-b border-[#EAE5DC]" : "")
                  )}
                >
                  <div className="h-10 w-10 rounded-xl bg-[#EAE5DC] flex items-center justify-center shrink-0">
                    <Icon className="h-[18px] w-[18px] text-[#31594B]" strokeWidth={2} />
                  </div>
                  <div className="flex-1 min-w-0 text-right">
                    <div className="font-semibold text-[14px] text-foreground">{tr(r.label)}</div>
                    {r.sub && <div className="text-[12px] text-muted-foreground mt-0.5 truncate">{tr(r.sub)}</div>}
                  </div>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              );
            })}
          </div>

          <div>
            <div className="px-1 mb-2 text-[11px] font-bold text-[#94A3B8] tracking-wide">{tr("בקרוב")}</div>
            <div className="bg-white/75 rounded-[24px] border border-dashed border-[#D9D0C1] overflow-hidden">
              {rows.filter((r) => r.unavailable).map((r, i, arr) => {
                const Icon = r.icon;
                return (
                  <div
                    key={r.label}
                    className={
                      "w-full flex items-center gap-3 p-4 opacity-60" +
                      (i < arr.length - 1 ? " border-b border-[#EAE5DC]" : "")
                    }
                  >
                    <div className="h-10 w-10 rounded-xl bg-[#F1F5F9] flex items-center justify-center shrink-0">
                      <Icon className="h-[18px] w-[18px] text-[#94A3B8]" strokeWidth={2} />
                    </div>
                    <div className="flex-1 min-w-0 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F1F5F9] text-muted-foreground">
                          {tr("לא זמין")}
                        </span>
                        <div className="font-semibold text-[14px] text-[#94A3B8]">{tr(r.label)}</div>
                      </div>
                      {r.sub && <div className="text-[12px] text-[#CBD5E1] mt-0.5 truncate">{tr(r.sub)}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Logout */}
        <section className="px-5 mt-6">
          <button
            onClick={handleLogout}
            className="w-full py-3.5 rounded-2xl gb-premium-surface border border-[#FECACA] text-[#DC2626] font-bold flex items-center justify-center gap-2 active:scale-[0.99] transition shadow-[0_2px_14px_-6px_rgba(15,23,42,0.08)]"
          >
            <LogOut className="h-4 w-4" strokeWidth={2.4} />
            יציאה מהחשבון
          </button>
          <div className="text-center text-[11px] text-[#9CA3AF] mt-4">
            GroupBuild © {new Date().getFullYear()}
          </div>
        </section>
      </div>
      <BottomNav role="supplier" />
    </MobileShell>
  );
}
