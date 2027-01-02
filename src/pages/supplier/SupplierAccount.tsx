import { SHOW_SUPPLIER_PRICING } from "@/lib/supplierMembership";
import { LanguageSelect } from "@/components/LanguageSelect";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, LogOut, ShieldCheck, Clock, Layers3 } from "lucide-react";
import { SupplierPage, SupplierSection } from "@/components/supplier/SupplierUI";
import { SUPPLIER_NAV } from "@/components/supplier/supplierNav";
import { useApp } from "@/store/AppStore";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { supplierIdentityOptions, supplierCompletenessOptions } from "@/lib/supplierIdentityQuery";
import { SupplierPendingBanner, isSupplierLive } from "@/components/supplier/SupplierWorkspace";

export default function SupplierAccount() {
  const { t: tr, dir: localeDir } = useLocale();
  const navigate = useNavigate();
  const { user, logout } = useApp();
  const identity = useQuery({
    ...supplierIdentityOptions(user?.id ?? "", user?.email ?? ""),
    enabled: !!user?.id, refetchOnMount: true,
  });
  const details = useQuery({
    ...supplierCompletenessOptions(user?.id ?? ""),
    enabled: !!user?.id && !!identity.data?.id, refetchOnMount: "always",
  });
  const approvalStatus = identity.data?.approval_status ?? null;
  const businessName = identity.data?.business_name ?? null;
  const completeness = details.data?.completeness ?? null;

  const handleLogout = async () => {
    try { await supabase.auth.signOut(); } catch { /* ignore */ }
    await logout();
    toast.success(tr("התנתקת בהצלחה"));
    navigate("/", { replace: true });
  };

  const displayName = businessName || user?.name || "החשבון שלי";
  const initial = (displayName?.[0] ?? "ס").toUpperCase();
  const live = isSupplierLive(approvalStatus);
  const percent = completeness?.percent ?? null;
  const publicPage = live && identity.data?.id && identity.data.is_active ? `/suppliers/${identity.data.id}` : null;
  // Everything that is not already a bottom tab is reachable from here.
  const groups = SUPPLIER_NAV.map((group) => ({
    ...group,
    items: group.items.filter((i) => !["/supplier", "/supplier/leads", "/supplier/offers", "/supplier/revenue", "/supplier/account", "/supplier/plans"].includes(i.to)),
  }));

  return (
    <SupplierPage title={tr("חשבון")}>
      <SupplierPendingBanner status={approvalStatus} />

      <section className="sp-card sp-card--pad">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 shrink-0 rounded-xl bg-[var(--sp-green)] text-white font-extrabold text-[19px] grid place-items-center" aria-hidden="true">{initial}</div>
          <div className="flex-1 min-w-0">
            <h2 className="font-extrabold text-[16px] truncate">{displayName === "החשבון שלי" ? tr(displayName) : displayName}</h2>
            <div className="text-[12px] text-muted-foreground truncate" dir="auto">{user?.email ?? tr("ספק")}</div>
            <div className="mt-1.5 flex items-center gap-2 flex-wrap">
              {approvalStatus && (
                <span className={`sp-chip ${live ? "sp-chip--green" : approvalStatus === "rejected" ? "sp-chip--red" : "sp-chip--amber"}`}>
                  {live ? <ShieldCheck aria-hidden="true" /> : <Clock aria-hidden="true" />}
                  {live ? tr("מאושר") : approvalStatus === "rejected" ? tr("נדחה") : tr("ממתין לאישור")}
                </span>
              )}
              {percent != null && <span className="text-[12px] text-muted-foreground">{tr("פרופיל")} {percent}%</span>}
              {identity.isError && !identity.data && <button type="button" onClick={() => void identity.refetch()} className="text-xs font-bold text-destructive min-h-9">{tr("טעינת החשבון נכשלה — נסה שוב")}</button>}
            </div>
          </div>
        </div>

        {percent != null && percent < 100 && (
          <div className="mt-3">
            <div className="sp-progress"><div style={{ width: `${percent}%` }} /></div>
            <button type="button" onClick={() => navigate("/supplier/profile/edit")} className="sp-link mt-1">{tr("השלמת פרטים חסרים")}</button>
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => navigate("/supplier/profile/edit")} className="sp-btn sp-btn--primary sp-btn--sm">{tr("עריכה")}</button>
          {publicPage
            ? <button type="button" onClick={() => navigate(publicPage)} className="sp-btn sp-btn--secondary sp-btn--sm">{tr("דף ציבורי")}</button>
            : <button type="button" onClick={() => navigate("/support")} className="sp-btn sp-btn--secondary sp-btn--sm">{tr("תמיכה")}</button>}
        </div>
      </section>

      <button type="button" onClick={() => navigate("/supplier/plans")} className="sp-card sp-card--pad flex w-full items-center gap-3 text-start">
        <span className="h-11 w-11 rounded-xl bg-emerald-50 grid place-items-center shrink-0 text-[#0E6B5A]"><Layers3 size={23} aria-hidden="true"/></span>
        <span className="flex-1 min-w-0"><strong className="block">{tr(SHOW_SUPPLIER_PRICING ? "מסלולים ותמחור" : "מצב המנוי")}</strong><span className="text-xs text-muted-foreground">{SHOW_SUPPLIER_PRICING ? "השוו מסלולים ובדקו כמה תוכלו לחסוך בעמלות" : "פרטי המנוי בחשבון"}</span></span>
        <ChevronLeft size={18} className="sp-row__chevron shrink-0" aria-hidden="true"/>
      </button>
      <div className="sp-grid sp-grid--2">
        {groups.map((group) => (
          <SupplierSection key={group.title} title={tr(group.title)}>
            <div className="sp-card sp-divided overflow-hidden">
              {group.items.map(({ to, label, icon: Icon }) => (
                <button key={to} type="button" onClick={() => navigate(to)} className="sp-row">
                  <Icon size={19} aria-hidden="true" />
                  <span className="sp-row__body"><strong>{tr(label)}</strong></span>
                  <ChevronLeft className="sp-row__chevron h-4 w-4" aria-hidden="true" />
                </button>
              ))}
            </div>
          </SupplierSection>
        ))}
      </div>

      <section className="sp-card sp-card--pad space-y-3">
        <LanguageSelect />
      </section>

      <button type="button" onClick={handleLogout} className="sp-btn sp-btn--danger sp-btn--block">
        <LogOut aria-hidden="true" />
        {tr("יציאה מהחשבון")}
      </button>
      <p className="text-center text-[11px] text-muted-foreground">GroupBuild © {new Date().getFullYear()}</p>
    </SupplierPage>
  );
}
