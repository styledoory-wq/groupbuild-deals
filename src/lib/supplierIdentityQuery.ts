import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { resolveSupplierForUser } from "@/lib/supplierAuth";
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
    staleTime: 30_000,
    retry: false,
  });
}
export function getWorkspaceSupplier(client: QueryClient, uid: string, email: string) {
  return client.fetchQuery(supplierIdentityOptions(uid, email));
}
