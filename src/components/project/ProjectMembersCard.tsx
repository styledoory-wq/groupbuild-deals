import "./project-members-sheet.css";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Users, Plus, Copy, Check, X, Trash2, MessageCircle, Mail, Crown, Eye, Shield, ChevronLeft } from "lucide-react";
import { useApp } from "@/store/AppStore";
import {
  useProjectMembers, createInvitation, inviteLinkFor, removeMember,
  useMyProjectRole, type MemberRole,
} from "@/lib/projectClient";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useConfirm } from "@/components/ui/confirm-dialog";

const BRAND = "#0E6B5A";

const ROLE_META: Record<MemberRole, { label: string; icon: JSX.Element; tone: string }> = {
  owner:   { label: "בעלים",  icon: <Crown className="h-3.5 w-3.5" />,  tone: "bg-amber-50 text-amber-700" },
  partner: { label: "שותף",   icon: <Shield className="h-3.5 w-3.5" />, tone: "bg-emerald-50 text-emerald-700" },
  viewer:  { label: "צופה",   icon: <Eye className="h-3.5 w-3.5" />,    tone: "bg-slate-100 text-slate-600" },
};

export function ProjectMembersCard({
  projectId,
  projectLoading = false,
  projectError = null,
  onRetryProject,
}: {
  projectId: string | null;
  projectLoading?: boolean;
  projectError?: Error | null;
  onRetryProject?: () => void;
}) {
  const { t: tr, dir } = useLocale();
  const { user } = useApp();
  const { members, loading, error: membersError, refetch } = useProjectMembers(projectId);
  const myRole = useMyProjectRole(projectId, user?.id);
  const [open, setOpen] = useState(false);
  const canInvite = !myRole || myRole === "owner" || myRole === "partner";

  useEffect(() => {
    console.info("[ProjectMembers] card state", {
      projectId,
      currentUserId: user?.id ?? null,
      currentRole: myRole,
      membersCount: members.length,
      membersError: membersError?.message ?? projectError?.message ?? null,
    });
  }, [members.length, membersError, myRole, projectError, projectId, user?.id]);

  const memberCount = members.length;
  const subtitle = !projectId
    ? "מגדיר פרויקט..."
    : loading
      ? "טוען חברים..."
      : memberCount === 0
        ? "עדיין אין חברים משותפים — הזמן שותף"
        : memberCount === 1 ? "חבר אחד בפרויקט" : `${memberCount} חברים בפרויקט`;

  return (
    <>
      <button
        onClick={() => { refetch(); setOpen(true); }}
        className="mt-2.5 w-full gb-project-panel p-3 text-start flex items-center gap-3"
      >
        <div
          className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-[#19503e]"
          style={{ background: "#e7ede5" }}
          aria-hidden
        >
          <Users className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[14.5px] font-extrabold text-[#1A1A1A]">{tr("חברי הפרויקט")}
          </h3>
          <p className="text-[11.5px] text-gray-500 mt-1 leading-snug truncate">{memberCount > 1 && projectId && !loading ? tr("{count} חברים בפרויקט").replace("{count}", String(memberCount)) : tr(subtitle)}</p>
        </div>
        <span className="text-[12px] font-semibold text-[#19503e] shrink-0 inline-flex items-center gap-1">{tr("ניהול")} <ChevronLeft size={16} className="ltr:rotate-180"/>
        </span>
      </button>

      {open && (
        <MembersSheet
          projectId={projectId}
          myUserId={user?.id ?? null}
          myRole={myRole}
          canInvite={canInvite}
          onClose={() => setOpen(false)}
          members={members}
          loading={loading}
          projectLoading={projectLoading}
          projectError={projectError}
          membersError={membersError}
          onRetry={() => {
            onRetryProject?.();
            refetch();
          }}
        />
      )}
    </>
  );
}

function MembersSheet({
  projectId, myUserId, myRole, canInvite, onClose, members, loading,
  projectLoading, projectError, membersError, onRetry,
}: {
  projectId: string | null;
  myUserId: string | null;
  myRole: MemberRole | null;
  canInvite: boolean;
  onClose: () => void;
  members: ReturnType<typeof useProjectMembers>["members"];
  loading: boolean;
  projectLoading: boolean;
  projectError: Error | null;
  membersError: Error | null;
  onRetry: () => void;
}) {
  const { t: tr, dir } = useLocale();
  const askConfirm = useConfirm();
  const [inviteRole, setInviteRole] = useState<MemberRole>("partner");
  const [creating, setCreating] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const waitingForProject = !projectId || projectLoading;
  const waitingForMembers = Boolean(projectId && loading && members.length === 0);
  const blockingError = projectError || membersError;

  useEffect(() => {
    if (!waitingForProject && !waitingForMembers) {
      setTimedOut(false);
      return;
    }
    setTimedOut(false);
    const timer = window.setTimeout(() => setTimedOut(true), 5000);
    return () => window.clearTimeout(timer);
  }, [waitingForMembers, waitingForProject, projectId]);

  useEffect(() => {
    if (blockingError) toast.error("לא הצלחנו לטעון את חברי הפרויקט");
  }, [blockingError]);

  const handleRetry = () => {
    setTimedOut(false);
    onRetry();
  };

  const handleCreate = async () => {
    if (!projectId) {
      toast.info("הפרויקט עדיין נטען, ננסה שוב בעוד רגע...");
      return;
    }
    setCreating(true);
    try {
      const inv = await createInvitation(projectId, inviteRole);
      setLink(inviteLinkFor(inv.token));
    } catch (e) {
      toast.error("שגיאה ביצירת ההזמנה, נסה שוב");
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("הקישור הועתק");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("לא הצלחנו להעתיק את הקישור");
    }
  };

  const shareWhatsApp = () => {
    if (!link) return;
    const text = encodeURIComponent(`הצטרף לפרויקט שלי ב-GroupBuild: ${link}`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const shareEmail = () => {
    if (!link) return;
    const subj = encodeURIComponent("הזמנה לפרויקט ב-GroupBuild");
    const body = encodeURIComponent(`שלום,\n\nהוזמנת להצטרף לפרויקט שלי ב-GroupBuild.\nלחצו כאן כדי להצטרף:\n${link}\n`);
    window.location.href = `mailto:?subject=${subj}&body=${body}`;
  };

  return createPortal(
    <div
      dir={dir}
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center bg-black/50 overflow-y-auto"
      style={{
        paddingTop: "max(env(safe-area-inset-top),16px)",
        paddingBottom: "max(env(safe-area-inset-bottom),16px)",
      }}
      onClick={onClose}
    >
      <div
        className="gb-project-members-sheet w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl mx-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100">
          <h2 className="text-[17px] font-extrabold text-[#1A1A1A] leading-snug">{tr("חברי הפרויקט")}</h2>
          <button onClick={onClose} className="tap-target w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
            <X className="h-4 w-4 text-gray-600" />
          </button>
        </div>

        <div className="p-5 max-h-[70vh] overflow-y-auto space-y-4">
          {(blockingError || timedOut) && (
            <div className="flex flex-col items-center text-center py-8 gap-3">
              <div className="w-11 h-11 rounded-full bg-red-50 text-red-500 flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[13.5px] font-extrabold text-[#1A1A1A]">{tr("לא הצלחנו לטעון את חברי הפרויקט")}</p>
                <p className="text-[12px] text-gray-500 mt-1">{tr("אפשר לנסות שוב, אנחנו נטען מחדש את הפרויקט והרשימה.")}</p>
              </div>
              <button
                onClick={handleRetry}
                className="px-4 py-2.5 rounded-xl bg-[#0E6B5A] text-white text-[12.5px] font-bold active:scale-[0.98] transition-transform"
              >{tr("נסה שוב")}
              </button>
            </div>
          )}
          {!blockingError && !timedOut && waitingForProject && (
            <div className="flex flex-col items-center text-center py-8 gap-3">
              <div className="h-9 w-9 rounded-full border-2 border-[#0E6B5A] border-t-transparent animate-spin" />
              <p className="text-[13px] font-medium text-gray-600">{tr("אנחנו מכינים את הפרויקט שלך...")}</p>
              <div className="w-full space-y-2 pt-2">
                {[0, 1].map((i) => (
                  <div key={i} className="h-14 rounded-2xl bg-gray-100 animate-pulse" />
                ))}
              </div>
            </div>
          )}
          {!blockingError && !timedOut && waitingForMembers && (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-14 rounded-2xl bg-gray-100 animate-pulse" />
              ))}
            </div>
          )}
          {!blockingError && !timedOut && projectId && !loading && members.length === 0 && (
            <div className="text-center text-[12.5px] text-gray-500 py-3">{tr("אתה החבר היחיד בפרויקט. הזמן שותף כדי לשתף את הנתונים.")}
            </div>
          )}
          {/* members */}
          {!blockingError && !timedOut && (
          <ul className="space-y-2">
            {members.map((m) => {
              const meta = ROLE_META[m.role];
              const isMe = m.user_id === myUserId;
              const canRemove = (myRole === "owner" && !isMe && m.role !== "owner") || (isMe && m.role !== "owner");
              return (
                <li key={m.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl">
                  <Avatar className="w-10 h-10 border border-gray-200 bg-white">
                    {m.avatarUrl && <AvatarImage src={m.avatarUrl} alt="" className="object-cover" referrerPolicy="no-referrer" />}
                    <AvatarFallback className="bg-white text-[15px] font-bold text-[#0E6B5A]">
                      {(m.full_name || m.email || "?").slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="gb-member-name text-[13.5px] font-bold text-[#1A1A1A]">
                      <bdi dir="auto">{m.full_name || m.email || tr("לא הוגדר")}</bdi>{isMe && <> <span className="text-[10.5px] text-gray-500 font-medium whitespace-nowrap">{tr("(אתה)")}</span></>}
                    </div>
                    {m.email && (
                      <div className="gb-member-email text-[11px] text-gray-500"><bdi dir="ltr">{m.email}</bdi></div>
                    )}
                  </div>
                  <span className={`text-[10.5px] font-bold px-2 py-1 rounded-full flex items-center gap-1 shrink-0 whitespace-nowrap ${meta.tone}`}>
                    {meta.icon} {tr(meta.label)}
                  </span>
                  {canRemove && (
                    <button
                      onClick={async () => {
                        const ok = await askConfirm({
                          title: isMe ? "לעזוב את הפרויקט?" : "הסרת חבר",
                          description: isMe ? undefined : `להסיר את ${m.full_name || m.email || "החבר"}?`,
                          confirmLabel: isMe ? "עזוב" : "הסר",
                          destructive: true,
                        });
                        if (!ok) return;
                        await removeMember(m.id);
                      }}
                      className="w-8 h-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0"
                      aria-label={tr("הסר")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          )}

          {/* invite */}
          {!blockingError && !timedOut && projectId && canInvite ? (
            <div className="p-4 rounded-2xl border border-dashed border-[#0E6B5A]/30 bg-[#F4FBF8] space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#0E6B5A] text-white flex items-center justify-center">
                  <Plus className="h-4 w-4" />
                </div>
                <div className="text-[13.5px] font-extrabold text-[#1A1A1A]">{tr("הזמן חבר")}</div>
              </div>

              <div className="flex gap-2">
                {(["partner", "viewer"] as MemberRole[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => setInviteRole(r)}
                    className={`flex-1 py-2 rounded-xl text-[12px] font-bold border transition-colors ${
                      inviteRole === r
                        ? "bg-[#0E6B5A] text-white border-[#0E6B5A]"
                        : "bg-white text-[#1A1A1A] border-gray-200"
                    }`}
                  >
                    {tr(ROLE_META[r].label)}
                  </button>
                ))}
              </div>

              {!link ? (
                <button
                  onClick={handleCreate}
                  disabled={creating}
                  className="tap-target w-full py-3 rounded-xl bg-[#0E6B5A] text-white font-bold text-[13.5px] active:scale-[0.99] transition-transform disabled:opacity-60"
                >
                  {creating ? tr("יוצר קישור...") : tr("צור קישור הזמנה")}
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-stretch gap-2">
                    <div className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-gray-200 text-[11.5px] text-gray-600 truncate" dir="ltr">
                      {link}
                    </div>
                    <button
                      onClick={handleCopy}
                      className="tap-target px-3 rounded-xl bg-white border border-gray-200 flex items-center justify-center"
                      aria-label={tr("העתק")}
                    >
                      {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-gray-600" />}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={shareWhatsApp}
                      className="py-2.5 rounded-xl bg-[#25D366] text-white text-[12.5px] font-bold flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="h-4 w-4" />{tr("וואטסאפ")}
                    </button>
                    <button
                      onClick={shareEmail}
                      className="py-2.5 rounded-xl bg-white border border-gray-200 text-[12.5px] font-bold flex items-center justify-center gap-1.5"
                    >
                      <Mail className="h-4 w-4" />{tr("אימייל")}
                    </button>
                  </div>
                  <p className="text-[10.5px] text-gray-500 text-center">{tr("הקישור בתוקף ל-30 יום. כל מי שילחץ יצטרף כ-")}{tr(ROLE_META[inviteRole].label)}.
                  </p>
                </div>
              )}
            </div>
          ) : !blockingError && !timedOut && projectId ? (
            <div className="text-center text-[12px] text-gray-500 py-3">{tr("רק בעלים או שותפים יכולים להזמין חברים חדשים.")}
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
