import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { getActiveProjectId, ensureMyProjectId, type MemberRole } from "@/lib/projectClient";
import { withTimeout } from "@/lib/safeAsync";

export type ProjectRow = Database["public"]["Tables"]["user_project_data"]["Row"];
export type ProjectPatch = Partial<Pick<ProjectRow, "info" | "schedule" | "tasks" | "budget" | "budget_total" | "current_idx" | "progress">>;
type ProjectData = { row: ProjectRow; role: MemberRole };
const keyFor = (userId: string | undefined, create: boolean) => ["project-data", userId, create] as const;

export function canEditProject(role: MemberRole | undefined) {
  return role === "owner" || role === "partner";
}

async function readProject(userId: string, create: boolean): Promise<ProjectData | null> {
  const { data: members, error } = await withTimeout(supabase.from("user_project_members")
    .select("project_id, role").eq("user_id", userId).order("joined_at"), "טעינת הרשאות", 10000);
  if (error) throw error;
  let membership = members?.find(m => m.project_id === getActiveProjectId(userId)) ?? members?.[0];
  if (!membership && create) {
    const { data: auth, error: authError } = await withTimeout(supabase.auth.getUser(), "בדיקת חשבון", 10000);
    if (authError || auth.user?.id !== userId) throw new Error("project_edit_denied");
    const id = await withTimeout(ensureMyProjectId(userId), "יצירת פרויקט", 10000);
    if (!id) throw new Error("project_not_created");
    const { data, error } = await withTimeout(supabase.from("user_project_members").select("project_id,role")
      .eq("user_id", userId).eq("project_id", id).single(), "טעינת הרשאות", 10000);
    if (error) throw error;
    membership = data;
  }
  if (!membership) return null;
  const { data: row, error: rowError } = await withTimeout(supabase.from("user_project_data").select("*")
    .eq("project_id", membership.project_id).single(), "טעינת נתוני פרויקט", 10000);
  if (rowError || !row) throw rowError ?? new Error("project_data_missing");
  return { row, role: membership.role as MemberRole };
}

/** Cloud is authoritative. Never read or upload the legacy unowned localStorage
 * snapshot. It stays untouched for a separately verified recovery flow. */
export function useProjectData(userId: string | undefined, create = false) {
  const qc = useQueryClient();
  const activeUser = useRef(userId);
  activeUser.current = userId;
  const query = useQuery({
    queryKey: keyFor(userId, create),
    queryFn: () => readProject(userId!, create),
    enabled: !!userId,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
    refetchOnMount: "always",
    refetchOnReconnect: true,
  });
  const pid = query.data?.row.project_id;
  useEffect(() => {
    if (!userId || !pid) return;
    const invalidate = () => { void qc.invalidateQueries({ queryKey: ["project-data", userId] }); };
    const channel = supabase.channel("project-data:" + userId + ":" + pid + ":" + (create ? "editor" : "reader"))
      .on("postgres_changes", { event: "*", schema: "public", table: "user_project_data", filter: "project_id=eq." + pid }, invalidate)
      .on("postgres_changes", { event: "*", schema: "public", table: "user_project_members", filter: "project_id=eq." + pid }, invalidate)
      .subscribe(status => { if (status === "SUBSCRIBED") invalidate(); });
    return () => { void supabase.removeChannel(channel); };
  }, [userId, pid, create, qc]);

  const save = async (patch: ProjectPatch, expectedVersion?: string) => {
    const snapshot = query.data;
    if (!userId || activeUser.current !== userId || query.isError || !snapshot || !canEditProject(snapshot.role)) throw new Error("project_edit_denied");
    const { data: auth, error: authError } = await withTimeout(supabase.auth.getUser(), "בדיקת חשבון", 10000);
    if (authError || auth.user?.id !== userId || activeUser.current !== userId) throw new Error("project_edit_denied");
    // Compare-and-set stops simultaneous editors from silently overwriting data.
    const { data, error } = await withTimeout(supabase.from("user_project_data").update(patch)
      .eq("project_id", snapshot.row.project_id).eq("updated_at", expectedVersion ?? snapshot.row.updated_at)
      .select("*").maybeSingle(), "שמירת פרויקט", 10000);
    if (error || !data) {
      void qc.invalidateQueries({ queryKey: ["project-data", userId] });
      throw error ?? new Error("project_edit_conflict");
    }
    await qc.cancelQueries({ queryKey: ["project-data", userId] });
    if (activeUser.current === userId) {
      qc.setQueryData(keyFor(userId, create), { row: data, role: snapshot.role });
    }
    void qc.invalidateQueries({ queryKey: ["project-data", userId] });
    return data;
  };
  return { ...query, row: query.data?.row, role: query.data?.role, save };
}
