import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { resolveSupplierForUser } from "@/lib/supplierAuth";
import { loadSupplierCompletenessForUser } from "@/lib/supplierCompleteness";
import { withTimeout } from "@/lib/safeAsync";

export type WorkspaceSupplier = {
  id: string; business_name: string; approval_status: string; is_active: boolean;
  user_id?: string | null; email?: string | null;
};

// All tabs use the same verified supplier row, keyed by the authenticated user.
// Always start the bounded request, even if an embedded browser reports offline.
export function supplierIdentityOptions(uid: string, email: string) {
  return queryOptions({
    queryKey: ["supplier-workspace", uid, "identity"],
    queryFn: () => withTimeout(resolveSupplierForUser<WorkspaceSupplier>(
      uid, email, "id,business_name,approval_status,is_active,user_id,email"
    ), "טעינת פרופיל ספק", 6000),
    networkMode: "always",
    staleTime: query => !query.state.data || query.state.data.approval_status === "draft" ? 0 : 30_000,
    gcTime: 30 * 60_000,
    retry: false,
  });
}
export function getWorkspaceSupplier(client: QueryClient, uid: string, email: string) {
  return client.fetchQuery(supplierIdentityOptions(uid, email));
}

export function supplierCompletenessOptions(uid: string) {
  return queryOptions({
    queryKey: ["supplier-workspace", uid, "completeness"],
    queryFn: () => withTimeout(loadSupplierCompletenessForUser(uid), "טעינת פרופיל", 6000),
    networkMode: "always",
    staleTime: query => query.state.data?.completeness.complete ? 30_000 : 0,
    gcTime: 30 * 60_000,
    retry: false,
  });
}
