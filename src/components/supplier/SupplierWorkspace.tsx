import { useNavigate } from "react-router-dom";
import {
  Check, Clock, Pencil, LifeBuoy, Tag, MapPin, FileText, Briefcase,
  Users, Wallet, ArrowLeft, ShieldCheck, Phone, Mail, type LucideIcon,
} from "lucide-react";
import type { SupplierCompleteness } from "@/lib/supplierCompleteness";

export const SUPPLIER_PAGE_BG = "var(--page-bg)";
export const SUPPLIER_BG = SUPPLIER_PAGE_BG; // backwards-compatible alias
export const SUPPLIER_GREEN = "#31594B";

export type SupplierApproval = "pending" | "rejected" | "approved" | "active" | string;

export function isSupplierLocked(status?: string | null) {
  return status === "pending" || status === "rejected";
}

export function isSupplierLive(status?: string | null) {
  return status === "approved" || status === "active";
}

/** Compact strip for Leads / Offers / Revenue / Account while waiting for approval. */
export function SupplierPendingBanner({
  status,
  className = "",
}: {
  status?: string | null;
  className?: string;
}) {
  const navigate = useNavigate();
  if (!isSupplierLocked(status)) return null;
  const rejected = status === "rejected";

  return (
    <div className={`sp-card flex items-center gap-3 px-3.5 py-3 ${className}`} role="status">
      {rejected
        ? <LifeBuoy className="h-5 w-5 shrink-0 text-[#93271d]" aria-hidden="true" />
        : <Clock className="h-5 w-5 shrink-0 text-[#7a4d0b]" aria-hidden="true" />}
      <div className="flex-1 min-w-0 text-start">
        <div className="text-[13px] font-bold">{rejected ? "ההרשמה נדחתה" : "החשבון בבדיקה — עוד רגע מתחילים"}</div>
        <p className="text-[12px] mt-0.5 leading-snug text-muted-foreground">
          {rejected ? "אפשר לעדכן פרטים ולפנות לתמיכה." : "בינתיים אפשר להשלים את הפרופיל ולהכיר את הכלים."}
        </p>
      </div>
      <button type="button" onClick={() => navigate(rejected ? "/support" : "/supplier/profile/edit")} className="sp-btn sp-btn--secondary sp-btn--sm shrink-0">
        {rejected ? "תמיכה" : "פרופיל"}
      </button>
    </div>
  );
}

const STEP_ICONS: Record<string, LucideIcon> = {
  business_name: Briefcase,
  phone: Phone,
  email: Mail,
  category: Tag,
  area: MapPin,
  description: FileText,
};

/** Full pending/rejected home — feels like a workspace, not a dead-end. */
export function SupplierPendingWorkspace({
  businessName,
  firstName,
  status,
  completeness,
}: {
  businessName: string;
  firstName: string;
  status?: string | null;
  completeness: SupplierCompleteness | null;
}) {
  const navigate = useNavigate();
  const rejected = status === "rejected";
  const percent = completeness?.percent ?? 0;
  const steps = completeness?.steps ?? [];
  const missing = completeness?.missing ?? [];

  return (
    <div className="px-4 space-y-4 pb-8 mx-auto w-full max-w-[760px]" dir="rtl">
      <section className="sp-card sp-card--pad space-y-3">
        <span className={`sp-chip ${rejected ? "sp-chip--red" : "sp-chip--amber"}`}>
          {rejected ? <LifeBuoy aria-hidden="true" /> : <ShieldCheck aria-hidden="true" />}
          {rejected ? "נדחה" : "ממתין לאישור"}
        </span>
        <div>
          <h2 className="text-[19px] font-extrabold leading-snug">
            {rejected ? "ההרשמה לא אושרה" : `שלום ${firstName}, הפרופיל בבדיקה`}
          </h2>
          <p className="text-[13px] text-muted-foreground mt-1.5 leading-relaxed">
            {rejected
              ? "אפשר לעדכן את הפרטים ולפנות לתמיכה — נשמח לעזור."
              : "בדרך כלל האישור לוקח עד יום־יומיים. בינתיים כדאי לוודא שהפרופיל מלא ומדויק — כך תתחילו לקבל פניות מיד אחרי האישור."}
          </p>
        </div>
        <button type="button" onClick={() => navigate("/supplier/profile/edit")} className="sp-btn sp-btn--primary sp-btn--block">
          <Pencil aria-hidden="true" />
          {missing.length > 0 ? "השלמת פרטי העסק" : "עדכון / סקירת פרופיל"}
        </button>
        {rejected && (
          <button type="button" onClick={() => navigate("/support")} className="sp-btn sp-btn--danger sp-btn--block">
            <LifeBuoy aria-hidden="true" /> פנייה לתמיכה
          </button>
        )}
      </section>

      {completeness && (
        <section className="sp-card sp-card--pad">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div>
              <h3 className="text-[15px] font-extrabold">מוכנות הפרופיל</h3>
              <p className="text-[12px] text-muted-foreground mt-0.5">
                {percent >= 100 ? "הכל מלא — מחכים רק לאישור" : `${missing.length} פריטים להשלמה`}
              </p>
            </div>
            <span className="text-[14px] font-extrabold tabular-nums">{percent}%</span>
          </div>
          <div className="sp-progress mb-3"><div style={{ width: `${percent}%` }} /></div>
          <ul className="sp-divided">
            {steps.map((step) => {
              const Icon = STEP_ICONS[step.key] ?? Check;
              return (
                <li key={step.key} className="flex items-center gap-3 min-h-11">
                  {step.done
                    ? <Check className="h-4 w-4 shrink-0 text-[var(--sp-green)]" strokeWidth={2.6} aria-hidden="true" />
                    : <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                  <span className={`flex-1 text-[13px] font-semibold ${step.done ? "" : "text-muted-foreground"}`}>{step.label}</span>
                  {!step.done && (
                    <button type="button" onClick={() => navigate("/supplier/profile/edit")} className="sp-link">השלם</button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="sp-section">
        <div className="sp-section__head"><h2>מה מחכה לך אחרי האישור</h2></div>
        <div className="sp-card sp-divided overflow-hidden">
          <ToolPreview icon={Briefcase} title="הצעות" body="פרסמו מבצע קבוצתי — דיירים בפרויקטים רלוונטיים יראו אתכם." to="/supplier/offers" />
          <ToolPreview icon={Users} title="לידים" body="פניות מדיירים מגיעות לכאן — עם טלפון, הערות ושלב טיפול." to="/supplier/leads" />
          <ToolPreview icon={Wallet} title="הכנסות" body="מעקב אחרי מימושים, פיקדונות והכנסות חודשיות במקום אחד." to="/supplier/revenue" />
        </div>
      </section>

      <p className="text-center text-[11px] text-muted-foreground" dir="auto">{businessName}</p>
    </div>
  );
}

function ToolPreview({
  icon: Icon,
  title,
  body,
  to,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  to: string;
}) {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(to)} className="sp-row">
      <Icon size={20} aria-hidden="true" />
      <span className="sp-row__body"><strong>{title}</strong><span>{body}</span></span>
      <ArrowLeft className="sp-row__chevron h-4 w-4" aria-hidden="true" />
    </button>
  );
}

