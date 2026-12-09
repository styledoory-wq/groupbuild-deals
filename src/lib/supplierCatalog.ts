import { supabase } from "@/integrations/supabase/client";
import { cachedQuery, getCachedValue, peekCachedValue, prefetchQuery } from "@/lib/clientCache";

export type CatalogSupplier = {
  id: string;
  business_name: string;
  short_description: string | null;
  description: string | null;
  logo_url: string | null;
  categories: string[];
  service_areas: string[];
  serves_all_country: boolean;
  is_active: boolean;
  approval_status: string;
  supplier_kind: "service" | "product" | null;
  offers_services: boolean | null;
  offers_products: boolean | null;
};

export type SupplierAreaMaps = {
  regions: Record<string, string[]>;
  cities: Record<string, string[]>;
  councils: Record<string, string[]>;
};

type SupplierCategoryRow = { supplier_id: string; category_id: string };

/** Shared with CategoryStages / ProjectManagement / prefetch. */
export const SUPPLIERS_LITE_KEY = "categories:suppliers:v2";
export const SUPPLIERS_FULL_KEY = "categories:suppliers:full:v1";
export const SUPPLIERS_AREAS_KEY = "categories:suppliers:areas:v1";
export const CATEGORY_STAGES_KEY = "category_project_stages:v1";

const CATEGORY_ID_ALIASES: Record<string, string> = {
  architect: "sc-arch",
  "interior-designer": "sc-interior",
  consultant: "sc-consultants",
  "construction-supervisor": "sc-supervision",
  contractor: "sc-contractors",
  "turnkey-contractor": "s-cont-turnkey",
  skeleton: "sc-skeleton",
  cladding: "sc-cladding",
  windows: "sc-windows",
  doors: "sc-doors",
  "security-door": "s-door-security",
  electric: "sc-elec",
  lighting: "sc-lighting",
  plumbing: "sc-plumb",
  ac: "sc-climate",
  "smart-home": "sc-smart",
  painting: "sc-paint",
  flooring: "sc-floor",
  gypsum: "sc-gypsum",
  carpentry: "sc-carpentry",
  closets: "sc-closets",
  kitchen: "sc-kitchen",
  bath: "sc-bath",
  sanitary: "s-bath-sanitary",
  showers: "s-bath-showers",
  garden: "sc-garden",
  pergola: "s-hard-pergola",
  cleaning: "sc-cleaning",
  intercom: "sc-security",
  elevators: "s-mnt-elevator",
  c_1778448823740: "sc-solar",
};

export function aliasCategoryId(id: string) {
  return CATEGORY_ID_ALIASES[id] ?? id;
}

async function loadFullSuppliers(): Promise<CatalogSupplier[]> {
  const { data, error } = await supabase
    .from("suppliers")
    .select(
      "id,business_name,short_description,description,logo_url,categories,service_areas,serves_all_country,is_active,approval_status,supplier_kind,offers_services,offers_products",
    )
    .eq("is_active", true)
    .eq("is_deleted", false)
    .in("approval_status", ["approved", "active"])
    .order("business_name");
  if (error) throw error;

  const list = ((data ?? []) as CatalogSupplier[]).map((s) => ({
    ...s,
    categories: s.categories ?? [],
    service_areas: s.service_areas ?? [],
  }));
  const supplierIds = list.map((s) => s.id);
  const { data: categoryJoins } = supplierIds.length
    ? await supabase.from("supplier_categories").select("supplier_id,category_id").in("supplier_id", supplierIds)
    : { data: [] };

  const categoriesBySupplier: Record<string, string[]> = {};
  ((categoryJoins ?? []) as SupplierCategoryRow[]).forEach((row) => {
    (categoriesBySupplier[row.supplier_id] ||= []).push(row.category_id);
  });

  return list.map((s) => {
    const legacy = (s.categories ?? []).map(aliasCategoryId);
    const joined = categoriesBySupplier[s.id] ?? [];
    return { ...s, categories: Array.from(new Set([...joined, ...legacy])) };
  });
}

async function loadAreaMaps(): Promise<SupplierAreaMaps> {
  const [regionsResult, citiesResult, councilsResult] = await Promise.all([
    supabase.from("supplier_regions").select("supplier_id,region_id"),
    supabase.from("supplier_cities").select("supplier_id,city_id"),
    supabase.from("supplier_councils").select("supplier_id,council_id"),
  ]);

  const regions: Record<string, string[]> = {};
  (regionsResult.data ?? []).forEach((row: { supplier_id: string; region_id: string }) => {
    regions[row.supplier_id] = [...(regions[row.supplier_id] ?? []), row.region_id];
  });
  const cities: Record<string, string[]> = {};
  (citiesResult.data ?? []).forEach((row: { supplier_id: string; city_id: string }) => {
    cities[row.supplier_id] = [...(cities[row.supplier_id] ?? []), row.city_id];
  });
  const councils: Record<string, string[]> = {};
  (councilsResult.data ?? []).forEach((row: { supplier_id: string; council_id: string }) => {
    councils[row.supplier_id] = [...(councils[row.supplier_id] ?? []), row.council_id];
  });
  return { regions, cities, councils };
}

export function peekFullSuppliers(): CatalogSupplier[] | null {
  return getCachedValue<CatalogSupplier[]>(SUPPLIERS_FULL_KEY) ?? peekCachedValue<CatalogSupplier[]>(SUPPLIERS_FULL_KEY);
}

export function peekSupplierAreas(): SupplierAreaMaps | null {
  return getCachedValue<SupplierAreaMaps>(SUPPLIERS_AREAS_KEY) ?? peekCachedValue<SupplierAreaMaps>(SUPPLIERS_AREAS_KEY);
}

export function loadFullSuppliersCached() {
  return cachedQuery(SUPPLIERS_FULL_KEY, loadFullSuppliers);
}

export function loadSupplierAreasCached() {
  return cachedQuery(SUPPLIERS_AREAS_KEY, loadAreaMaps);
}

/** Warm the supplier caches used by categories / search drill-downs. */
export function prefetchSupplierCatalog() {
  prefetchQuery(SUPPLIERS_FULL_KEY, loadFullSuppliers);
  prefetchQuery(SUPPLIERS_AREAS_KEY, loadAreaMaps);
  // Keep lite key warm for CategoryStages / ProjectManagement counts.
  prefetchQuery(SUPPLIERS_LITE_KEY, async () => {
    const full = await loadFullSuppliersCached();
    return full.map((s) => ({
      id: s.id,
      business_name: s.business_name,
      short_description: s.short_description,
      logo_url: s.logo_url,
      categories: s.categories,
    }));
  });
}

export type StageRow = {
  project_type: string;
  stage_key: string;
  category_id: string;
  display_order: number;
};

export function loadCategoryProjectStages() {
  return cachedQuery(CATEGORY_STAGES_KEY, async () => {
    const { data, error } = await supabase
      .from("category_project_stages")
      .select("project_type,stage_key,category_id,display_order")
      .order("display_order", { ascending: true });
    if (error) throw error;
    return (data ?? []) as StageRow[];
  }, 15 * 60_000);
}

export function peekCategoryProjectStages(): StageRow[] | null {
  return getCachedValue<StageRow[]>(CATEGORY_STAGES_KEY, 15 * 60_000)
    ?? peekCachedValue<StageRow[]>(CATEGORY_STAGES_KEY);
}
