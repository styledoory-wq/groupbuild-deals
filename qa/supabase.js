// Isolated visual test double. This module never imports the real backend client.
// Every mutation and function invocation is rejected, regardless of user role.
import categories from './catalog.json';
import stages from './stages.json';
import { QA_USER_ID, qaRole } from './store';
import { SHOWCASE_SUPPLIER, SHOWCASE_DEALS, SHOWCASE_LEADS, SHOWCASE_ANALYTICS } from '../src/lib/showcase';

const user = () => ({ id: QA_USER_ID, email: 'review@example.invalid', user_metadata: { full_name: 'יעקב · נתוני הדגמה' } });
const supplier = { ...SHOWCASE_SUPPLIER, user_id: QA_USER_ID, logo_url: '/brand/groupbuild-mark.png', categories: ['sc-kitchen','sc-doors','sc-floor'], serves_all_country: true, is_deleted: false, created_at: new Date().toISOString() };
const project = { id: 'qa-project', name: 'וילה בגליל · נתוני הדגמה', city: 'בר יוחאי', is_active: true, is_deleted: false, current_stage: 'structure', status: 'construction', building_count: 1, apartment_count: 1, created_at: new Date().toISOString() };
const profile = () => ({ id: QA_USER_ID, user_id: QA_USER_ID, email: 'review@example.invalid', full_name: 'יעקב · חשבון לדוגמה', phone: '0500000000', city: 'בר יוחאי', project_id: 'qa-project', current_stage: 'structure', journey: 'new_build', user_type: qaRole(), terms_accepted: true, terms_version: 'v3', avatar_url: null });
const deny = () => ({ data: null, error: { message: 'תצוגת בדיקה — שינויים ותשלומים חסומים', code: 'QA_READ_ONLY' } });
const tableData = table => ({
  categories: categories.map(c => ({ ...c, is_active: true, is_deleted: false })), category_project_stages: stages,
  suppliers: [supplier], profiles: [profile()], user_roles: [{ user_id: QA_USER_ID, role: qaRole() }], projects: [project],
  deals: SHOWCASE_DEALS.map(d => ({ ...d, suppliers: supplier, is_deleted: false, created_at: new Date().toISOString() })),
  deal_interests: SHOWCASE_LEADS.map(l => ({ ...l, profiles: profile(), deals: SHOWCASE_DEALS.find(d => d.id === l.deal_id) })),
  user_projects: [{ ...project, owner_id: QA_USER_ID }], user_project_members: [{ id: 'qa-member', project_id: 'qa-project', user_id: QA_USER_ID, role: 'owner' }],
  supplier_categories: supplier.categories.map(category_id => ({ supplier_id: supplier.id, category_id })),
  regions: [{ id: 'qa-north', name_he: 'הצפון', slug: 'north', name: 'הצפון', is_active: true }],
  cities: [{ id: 'qa-city', name_he: 'בר יוחאי', region_id: 'qa-north', is_active: true }],
  notifications: [], user_project_data: [], favorites: [], deposits: [], supplier_regions: [], supplier_cities: [],
}[table] || []);
function query(table) {
  let rows = tableData(table), one = false, mutation = false;
  const result = () => mutation ? deny() : { data: one ? rows[0] || null : rows, count: rows.length, error: null };
  let proxy;
  proxy = new Proxy({}, { get(_, key) {
    if (key === 'then') return (resolve, reject) => Promise.resolve(result()).then(resolve, reject);
    if (key === 'single' || key === 'maybeSingle') return () => { one = true; return proxy; };
    if (['insert','update','upsert','delete'].includes(key)) return () => { mutation = true; return proxy; };
    if (key === 'eq') return (column, value) => { rows = rows.filter(r => r[column] === undefined || r[column] === value); return proxy; };
    if (key === 'in') return (column, values) => { rows = rows.filter(r => r[column] === undefined || values.includes(r[column])); return proxy; };
    if (key === 'limit') return value => { rows = rows.slice(0, value); return proxy; };
    if (key === 'range') return (a, b) => { rows = rows.slice(a, b + 1); return proxy; };
    if (key === 'is') return (column, value) => { rows = rows.filter(r => r[column] === undefined || r[column] === value); return proxy; };
    return () => proxy;
  }});
  return proxy;
}
const session = () => ({ user: user(), access_token: 'visual-test-only-not-a-real-token' });
export const supabase = {
  from: query,
  rpc: async (name, params = {}) => {
    const analytics = { supplier_analytics_summary: SHOWCASE_ANALYTICS.summary, supplier_analytics_timeseries: SHOWCASE_ANALYTICS.series, supplier_analytics_sources: SHOWCASE_ANALYTICS.sources, supplier_analytics_search_terms: SHOWCASE_ANALYTICS.terms };
    if (analytics[name]) return { data: analytics[name], error: null };
    if (name.includes('search_catalog')) return { data: categories.filter(c => c.name.includes(params.search_query || params.q || params.p_query || '')).map(c => ({ ...c, level: 3, path: '', supplier_count: 0 })), error: null };
    if (name.includes('joiner')) return { data: SHOWCASE_DEALS.map(d => ({ deal_id: d.id, count: d.joiners, joiners_count: d.joiners })), error: null };
    if (name.includes('credit_summary')) return { data: { program_enabled: false, reward_amount: 0, balance: 0 }, error: null };
    if (name === 'has_role') return { data: qaRole() === 'admin', error: null };
    if (/^(get|list|search|supplier_analytics|count)/.test(name)) return { data: [], error: null };
    return deny();
  },
  auth: {
    getSession: async () => ({ data: { session: session() }, error: null }), getUser: async () => ({ data: { user: user() }, error: null }),
    onAuthStateChange: callback => { queueMicrotask(() => callback('INITIAL_SESSION', session())); return { data: { subscription: { unsubscribe() {} } } }; },
    signOut: async () => deny(), signInWithPassword: async () => deny(), signUp: async () => deny(), updateUser: async () => deny(),
  },
  functions: { invoke: async () => deny() },
  storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: path.startsWith('/') ? path : '/brand/groupbuild-mark.png' } }), createSignedUrl: async () => ({ data: { signedUrl: '/brand/groupbuild-mark.png' }, error: null }), upload: async () => deny(), remove: async () => deny(), list: async () => ({ data: [], error: null }) }) },
  channel: () => { const ch = { on: () => ch, subscribe: () => ch, unsubscribe() {} }; return ch; }, removeChannel() {},
};
