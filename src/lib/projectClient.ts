/** Shared project membership and invitation helpers. */
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type MemberRole = "owner" | "partner" | "viewer";
export type ProjectMember = {
  id: string;
  project_id: string;
  user_id: string;
  role: MemberRole;
  joined_at: string;
};
export type ProjectInvitation = {
  id: string;
  project_id: string;
  token: string;
  role: MemberRole;
  invited_email: string | null;
  invited_phone: string | null;
  accepted_at: string | null;
  expires_at: string;
  created_at: string;
};

const ACTIVE_PROJECT_KEY = "gb:pm:activeProjectId";
const ensureProjectPromises = new Map<string, Promise<string | null>>();

export function getActiveProjectId(userId: string): string | null {
  try { return localStorage.getItem(ACTIVE_PROJECT_KEY + ":" + userId); } catch { return null; }
}
function setActiveProjectId(userId: string, id: string) {
  try { localStorage.setItem(ACTIVE_PROJECT_KEY + ":" + userId, id); } catch { /* Local cache is optional; continue if storage is unavailable. */ }
}
function clearActiveProjectId(userId: string) {
  try { localStorage.removeItem(ACTIVE_PROJECT_KEY + ":" + userId); } catch { /* Local cache is optional; continue if storage is unavailable. */ }
}

async function isCachedProjectValid(projectId: string, userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("user_project_members")
    .select("id")
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    console.warn("[ProjectMembers] cached project validation error", { projectId, currentUserId: userId, error: error.message });
    return false;
  }
  return Boolean(data?.id);
}

/**
 * Resolve the caller's primary project id (cached in localStorage; falls back
 * to a DB lookup by first membership). Used to scope reader queries across
 * all project members so partners see the same data.
 */
export async function resolveMyProjectId(userId: string | null | undefined): Promise<string | null> {
  if (!userId) return null;
  const cached = getActiveProjectId(userId);
  if (cached) {
    const valid = await isCachedProjectValid(cached, userId);
    console.info("[ProjectMembers] resolve cached project", { projectId: cached, currentUserId: userId, valid });
    if (valid) return cached;
    clearActiveProjectId(userId);
  }
  const { data, error } = await supabase
    .from("user_project_members")
    .select("project_id, joined_at")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) {
    console.warn("[ProjectMembers] resolve membership error", { currentUserId: userId, error: error.message });
    return null;
  }
  const pid = (data?.project_id as string | undefined) ?? null;
  if (pid) setActiveProjectId(userId, pid);
  console.info("[ProjectMembers] resolveMyProjectId", { projectId: pid, currentUserId: userId });
  return pid;
}

/** Resolve or create the caller's shared project. Safe to call from UI actions. */
export async function ensureMyProjectId(userId: string | null | undefined): Promise<string | null> {
  if (!userId) return null;
  const existing = ensureProjectPromises.get(userId);
  if (existing) return existing;

  const promise = (async () => {
    const resolved = await resolveMyProjectId(userId);
    if (resolved) return resolved;
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || auth.user?.id !== userId) throw new Error("auth_required");
    const { data, error } = await supabase.rpc("ensure_user_project");
    if (error) {
      console.warn("[ProjectMembers] ensure_user_project rpc error", { currentUserId: userId, error: error.message });
      throw error;
    }
    const created = (data as string | null) ?? null;
    if (created) setActiveProjectId(userId, created);
    console.info("[ProjectMembers] ensureMyProjectId", { projectId: created, currentUserId: userId });
    return created;
  })().finally(() => ensureProjectPromises.delete(userId));

  ensureProjectPromises.set(userId, promise);
  return promise;
}

/** Hook: caller's primary project id + role (owner/partner/viewer). */
export function useMyProject(userId: string | null | undefined) {
  const [projectId, setProjectId] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<Error | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  useEffect(() => {
    let c = false;
    (async () => {
      if (!userId) {
        setProjectId(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const pid = await ensureMyProjectId(userId);
        if (!c) {
          setProjectId(pid);
          console.info("[ProjectMembers] useMyProject", { projectId: pid, currentUserId: userId });
        }
      } catch (e) {
        const err = e instanceof Error ? e : new Error("project_load_failed");
        if (!c) {
          setError(err);
          console.warn("[ProjectMembers] useMyProject error", { currentUserId: userId, error: err.message });
        }
      } finally {
        if (!c) setLoading(false);
      }
    })();
    return () => { c = true; };
  }, [userId, retryKey]);
  const role = useMyProjectRole(projectId, userId ?? null);
  useEffect(() => {
    console.info("[ProjectMembers] current role", { projectId, currentUserId: userId ?? null, currentRole: role });
  }, [projectId, role, userId]);
  return {
    projectId,
    role,
    loading,
    error,
    retry: () => setRetryKey((n) => n + 1),
    isViewer: role === "viewer",
    canEdit: role === "owner" || role === "partner",
  };
}

// ---------- Members / invitations helpers ----------

export type ProjectMemberDisplay = ProjectMember & {
  email?: string;
  full_name?: string;
  avatarUrl?: string;
};

/** Minimal, server-authorized directory. Avatar links expire after five minutes. */
export async function fetchProjectMemberDirectory(projectId: string): Promise<ProjectMemberDisplay[]> {
  const { data, error } = await supabase.rpc("get_project_member_directory", { p_project_id: projectId });
  if (error) throw error;
  const rows = data ?? [];
  const paths = [...new Set(rows.map((r) => r.avatar_url).filter((path): path is string => Boolean(path && !path.startsWith("https://"))))];
  const signed = new Map<string, string>();
  if (paths.length) {
    try {
      const { data: images } = await supabase.storage.from("avatars").createSignedUrls(paths, 300);
      for (const image of images ?? []) {
        if (image.path && image.signedUrl && !image.error) signed.set(image.path, image.signedUrl);
      }
    } catch {
      // An unavailable image must not block the member directory.
    }
  }
  return rows.map(({ avatar_url, email, full_name, ...member }) => ({
    ...member,
    email: email || undefined,
    full_name: full_name || undefined,
    avatarUrl: avatar_url?.startsWith("https://") ? avatar_url : signed.get(avatar_url ?? ""),
  }));
}

export function useProjectMembers(projectId: string | null) {
  const [members, setMembers] = useState<ProjectMemberDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!projectId) { setMembers([]); setLoading(false); setError(null); return; }
    let cancelled = false;
    let request = 0;
    setMembers([]);

    const load = async () => {
      const current = ++request;
      setLoading(true);
      setError(null);
      try {
        const rows = await fetchProjectMemberDirectory(projectId);
        if (!cancelled && current === request) setMembers(rows);
      } catch (e) {
        if (!cancelled && current === request) {
          setMembers([]);
          setError(e instanceof Error ? e : new Error("project_members_load_failed"));
        }
      } finally {
        if (!cancelled && current === request) setLoading(false);
      }
    };

    void load();
    const ch = supabase
      .channel(`upm-${projectId}`)
      .on("postgres_changes",
        { event: "*", schema: "public", table: "user_project_members", filter: `project_id=eq.${projectId}` },
        () => { void load(); })
      .subscribe();
    return () => { cancelled = true; supabase.removeChannel(ch); };
  }, [projectId, reloadKey]);

  return { members, loading, error, refetch: () => setReloadKey((n) => n + 1) };
}

export async function createInvitation(projectId: string, role: MemberRole, opts?: { email?: string; phone?: string }) {
  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) throw new Error("auth_required");
  const token = (crypto?.randomUUID?.() || Math.random().toString(36).slice(2)) + Math.random().toString(36).slice(2, 8);
  const { data, error } = await supabase
    .from("user_project_invitations")
    .insert({
      project_id: projectId,
      token,
      role,
      invited_by: uid,
      invited_email: opts?.email || null,
      invited_phone: opts?.phone || null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as ProjectInvitation;
}

export function inviteLinkFor(token: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/project/join/${token}`;
}

export async function acceptInvitationToken(token: string): Promise<string> {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("auth_required");
  const { data, error } = await supabase.rpc("accept_user_project_invitation", { _token: token });
  if (error) throw error;
  if (data) setActiveProjectId(auth.user.id, data as string);
  return data as string;
}

export async function removeMember(memberRowId: string) {
  await supabase.from("user_project_members").delete().eq("id", memberRowId);
}

export async function transferOwnership(projectId: string, toUserId: string) {
  const { error } = await supabase.rpc("transfer_user_project_ownership", { _project_id: projectId, _to_user: toUserId });
  if (error) throw error;
}

export function useMyProjectRole(projectId: string | null, userId: string | null | undefined): MemberRole | null {
  const [role, setRole] = useState<MemberRole | null>(null);
  useEffect(() => {
    if (!projectId || !userId) { setRole(null); return; }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("user_project_members")
        .select("role")
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .maybeSingle();
      if (!cancelled) setRole((data?.role as MemberRole) ?? null);
    })();
    return () => { cancelled = true; };
  }, [projectId, userId]);
  return role;
}
