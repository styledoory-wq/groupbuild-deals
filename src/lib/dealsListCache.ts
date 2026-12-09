import { supabase } from "@/integrations/supabase/client";
import { cachedQuery, getCachedValue, peekCachedValue, prefetchQuery } from "@/lib/clientCache";
import { fetchDealJoinerCounts } from "@/lib/dealCounts";
import type { RealDealCardData } from "@/components/deals/RealDealCard";
import type { OfferTier } from "@/lib/offerPricing";

export type DealsListPayload = {
  deals: RealDealCardData[];
  counts: Record<string, number>;
};

export const DEALS_LIST_ALL_KEY = "deals-list:v2:all";

export function dealsListCacheKey(scope: string) {
  return `deals-list:v2:${scope}`;
}

export function peekDealsList(scope = "all"): DealsListPayload | null {
  const key = dealsListCacheKey(scope);
  return getCachedValue<DealsListPayload>(key, 5 * 60_000) ?? peekCachedValue<DealsListPayload>(key);
}

async function loadDealsList(scope: {
  categoryId?: string;
  stageCategoryIds?: string[];
}): Promise<DealsListPayload> {
  let query = supabase
    .from("deals")
    .select(
      "id,title,status,category_id,supplier_id,offer_type,listing_type,original_price,discounted_price,discount_percentage,base_price,tiers,ends_at,cover_image_url,gallery_images,visibility_type,visibility_project_id,target_participants,join_deadline,redemption_deadline,auto_closed_at,suppliers!inner(business_name,logo_url,is_active,approval_status)",
    )
    .in("status", ["active", "closed"])
    .order("created_at", { ascending: false });

  if (scope.categoryId) query = query.eq("category_id", scope.categoryId);
  else if (scope.stageCategoryIds?.length) query = query.in("category_id", scope.stageCategoryIds);

  const { data, error } = await query;
  if (error) throw error;

  const rows = (data ?? []) as Array<Record<string, unknown>>;
  const mapped: RealDealCardData[] = rows
    .filter((r) => {
      const s = r.suppliers as { is_active?: boolean; approval_status?: string } | null;
      if (!s) return false;
      return s.is_active === true && (s.approval_status === "approved" || s.approval_status === "active");
    })
    .map((r) => {
      const s = r.suppliers as { business_name?: string; logo_url?: string | null } | null;
      return {
        id: String(r.id),
        title: String(r.title ?? ""),
        status: String(r.status ?? "active"),
        category_id: (r.category_id as string | null) ?? null,
        supplier_id: String(r.supplier_id),
        supplier_name: s?.business_name ?? null,
        supplier_logo_url: s?.logo_url ?? null,
        offer_type: (r.offer_type as string | null) ?? "percentage",
        original_price: (r.original_price as number | null) ?? null,
        discounted_price: (r.discounted_price as number | null) ?? null,
        discount_percentage: (r.discount_percentage as number | null) ?? null,
        base_price: (r.base_price as number | null) ?? null,
        tiers: (Array.isArray(r.tiers) ? (r.tiers as OfferTier[]) : []) as OfferTier[],
        ends_at: (r.ends_at as string | null) ?? null,
        visibility_type: (r.visibility_type as string | null) ?? "public",
        visibility_project_id: (r.visibility_project_id as string | null) ?? null,
        cover_image_url: (r.cover_image_url as string | null) ?? null,
        gallery_images: (Array.isArray(r.gallery_images) ? (r.gallery_images as string[]) : []) as string[],
        target_participants: (r.target_participants as number | null) ?? null,
        join_deadline: (r.join_deadline as string | null) ?? null,
        redemption_deadline: (r.redemption_deadline as string | null) ?? null,
        auto_closed_at: (r.auto_closed_at as string | null) ?? null,
        listing_type: (r.listing_type as string | null) ?? "group_buy",
      };
    });

  const counts = mapped.length ? await fetchDealJoinerCounts(mapped.map((d) => d.id)) : {};
  return { deals: mapped, counts };
}

export function loadDealsListCached(scopeKey: string, scope: {
  categoryId?: string;
  stageCategoryIds?: string[];
} = {}) {
  return cachedQuery(dealsListCacheKey(scopeKey), () => loadDealsList(scope), 5 * 60_000);
}

/** Warm the exact cache key DealsList reads for the main tab. */
export function prefetchDealsListTab() {
  prefetchQuery(DEALS_LIST_ALL_KEY, () => loadDealsList({}), 5 * 60_000);
}
