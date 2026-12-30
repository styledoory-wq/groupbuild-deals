import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AppNotification, Category, Project, Role, User } from "@/types";
import { supabase } from "@/integrations/supabase/client";
import { withTimeout } from "@/lib/safeAsync";
import { preloadRoute } from "@/lib/routePreload";
import { getWorkspaceSupplier } from "@/lib/supplierIdentityQuery";
import { isAdminEmail, setAdminSession } from "@/lib/auth";

const CACHE_TTL = 5 * 60_000;
const LAST_ROLE_KEY = "gb:last-role";
const LAST_UID_KEY = "gb:last-uid";
const LAST_NAME_KEY = "gb:last-name";
let projectsCache: { data: Project[]; at: number } | null = null;
let categoriesCache: { data: Category[]; at: number } | null = null;
let projectsInflight: Promise<Project[]> | null = null;
let categoriesInflight: Promise<Category[]> | null = null;
const notificationsCache: Record<string, { data: AppNotification[]; at: number }> = {};

function readCachedRole(email: string, uid: string): Role | null {
  if (isAdminEmail(email)) return "admin";
  try {
    if (localStorage.getItem(LAST_UID_KEY) !== uid) return null;
    const r = localStorage.getItem(LAST_ROLE_KEY);
    if (r === "resident" || r === "supplier" || r === "admin") return r;
  } catch { /* noop */ }
  return null;
}

function persistIdentity(uid: string, role: Role, name: string) {
  try {
    localStorage.setItem(LAST_ROLE_KEY, role);
    localStorage.setItem(LAST_UID_KEY, uid);
    localStorage.setItem(LAST_NAME_KEY, name);
  } catch { /* noop */ }
}

function readCachedName(email: string, uid: string) {
  try {
    return localStorage.getItem(LAST_UID_KEY) === uid ? localStorage.getItem(LAST_NAME_KEY) || email : email;
  } catch {
    return email;
  }
}

interface AppState {
  user: User | null;
  setUser: (u: User | null) => void;
  logout: () => Promise<void>;
  authReady: boolean;
  identityReady: boolean;
  identityError: boolean;
  needsOnboarding: boolean;

  projects: Project[];
  setProjects: (p: Project[]) => void;
  categories: Category[];
  setCategories: (c: Category[]) => void;

  notifications: AppNotification[];
  unreadCount: number;
  /** True while the first/next notifications fetch is in flight. */
  notificationsLoading: boolean;
  /** True when the last notifications fetch failed (network/permission). */
  notificationsError: boolean;
  refreshNotifications: () => Promise<void>;
  markNotificationsRead: () => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

type DbCategoryRow = {
  id: string;
  name: string;
  icon: string | null;
  parent_id: string | null;
  level: number | null;
  description: string | null;
};

type DbNotificationRow = {
  id: string;
  title: string;
  body: string | null;
  type: string | null;
  is_read: boolean | null;
  created_at: string;
};

const loadProjectsOnce = async () => {
  if (projectsCache && Date.now() - projectsCache.at < CACHE_TTL) return projectsCache.data;
  if (projectsInflight) return projectsInflight;
  projectsInflight = (async () => {
    const { data, error } = await withTimeout(supabase
      .from("projects")
      .select("id,name,city,building_count,apartment_count,status")
      .eq("is_active", true)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false }), "טעינת פרויקטים");
    if (error) throw error;
    const mapped = (data ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      city: p.city,
      buildingCount: p.building_count ?? 0,
      apartmentCount: p.apartment_count ?? 0,
      status: (p.status as Project["status"]) ?? "planning",
    }));
    projectsCache = { data: mapped, at: Date.now() };
    projectsInflight = null;
    return mapped;
  })().catch((err) => { projectsInflight = null; throw err; });
  return projectsInflight;
};

const loadCategoriesOnce = async () => {
  if (categoriesCache && Date.now() - categoriesCache.at < CACHE_TTL) return categoriesCache.data;
  if (categoriesInflight) return categoriesInflight;
  categoriesInflight = (async () => {
    const { data, error } = await withTimeout(supabase
      .from("categories")
      .select("id,name,icon,parent_id,level,description")
      .eq("is_active", true)
      .eq("is_deleted", false)
      .order("display_order", { ascending: true }), "טעינת תחומים");
    if (error) throw error;
    const mapped = ((data ?? []) as DbCategoryRow[]).map((c) => ({
      id: c.id,
      name: c.name,
      icon: c.icon ?? "📦",
      parentId: c.parent_id,
      level: c.level,
      description: c.description,
    }));
    categoriesCache = { data: mapped, at: Date.now() };
    categoriesInflight = null;
    return mapped;
  })().catch((err) => { categoriesInflight = null; throw err; });
  return categoriesInflight;
};

export function AppProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const clearResidentSnapshots = () => {
    qc.removeQueries({ queryKey: ["project-data"] });
    qc.removeQueries({ queryKey: ["resident-savings"] });
    qc.removeQueries({ queryKey: ["supplier-workspace"] });
  };
  const hydratingUserRef = useRef<string | null>(null);
  const activeSessionIdRef = useRef<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [identityReady, setIdentityReady] = useState(false);
  const [identityError, setIdentityError] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [projects, setProjects] = useState<Project[]>(() => projectsCache?.data ?? []);
  const [categories, setCategories] = useState<Category[]>(() => categoriesCache?.data ?? []);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState(false);


  const logout = async () => {
    clearResidentSnapshots();
    try { await supabase.auth.signOut(); } catch (e) { console.warn("[AppStore] signOut", e); }
    setAdminSession(false);
    hydratingUserRef.current = null;
    activeSessionIdRef.current = null;
    setIdentityReady(true);
    setIdentityError(false);
    setUser(null);
    setNotifications([]);
  };

  // Hydrate user from existing Supabase session (with timeout + safe fallback)
  useEffect(() => {
    let cancelled = false;
    let receivedAuthEvent = false;
    // Download only the current screen's public code while the session is verified.
    // No workspace data is fetched before authentication.
    if (/^\/supplier(?:\/(?:leads|offers|revenue|account))?\/?$/.test(window.location.pathname)) {
      void preloadRoute(window.location.pathname.replace(/\/$/, ""));
    }

    const hydrate = async (uid: string, email: string) => {
      if (hydratingUserRef.current === uid) return;
      hydratingUserRef.current = uid;
      setIdentityReady(!!readCachedRole(email, uid));
      setIdentityError(false);
      try {
        const supplierTab = /^\/supplier(?:\/(?:leads|offers|revenue|account))?\/?$/.test(window.location.pathname);
        const knownSupplier = supplierTab || /^\/auth\/supplier\/?$/.test(window.location.pathname);
        const supplierRequest = knownSupplier
          ? getWorkspaceSupplier(qc, uid, email).then(data => ({ data, error: null }))
          : withTimeout(supabase.from("suppliers").select("id").eq("user_id", uid).maybeSingle(), "טעינת ספק", 4500);
        const [profileRes, rolesRes, supplierRes] = await Promise.all([
          withTimeout(supabase.from("profiles").select("id,full_name,business_name,phone,email,project_id,user_type,onboarding_completed").eq("id", uid).maybeSingle(), "טעינת פרופיל", 4500),
          withTimeout(supabase.from("user_roles").select("role").eq("user_id", uid), "טעינת הרשאות", 4500),
          supplierRequest,
        ]);

        const profile = profileRes.data as { full_name?: string | null; business_name?: string | null; phone?: string | null; email?: string | null; project_id?: string | null; user_type?: string | null; onboarding_completed?: boolean | null } | null;
        const roles = (rolesRes.data ?? []) as { role: string }[];
        const supplierRow = supplierRes.data as { id?: string } | null;

        let resolvedRole: Role = "resident";
        if (roles.some((r) => r.role === "admin") || isAdminEmail(email)) resolvedRole = "admin";
        else if (roles.some((r) => r.role === "supplier")) resolvedRole = "supplier";
        else if (profile?.user_type === "supplier") resolvedRole = "supplier";
        else if (supplierRow?.id) resolvedRole = "supplier";

        if (profileRes.error || rolesRes.error || supplierRes.error) throw profileRes.error || rolesRes.error || supplierRes.error;
        const isAdmin = resolvedRole === "admin";
        const onboarding =
          !isAdmin &&
          profile?.onboarding_completed === false &&
          roles.length === 0 &&
          !supplierRow?.id;

        if (cancelled || activeSessionIdRef.current !== uid) return;
        const nextUser = {
          id: uid,
          role: resolvedRole,
          name: profile?.full_name ?? profile?.business_name ?? email,
          phone: profile?.phone ?? "",
          email: profile?.email ?? email,
          projectId: profile?.project_id ?? undefined,
        };
        setUser(nextUser);
        persistIdentity(uid, resolvedRole, nextUser.name);
        setNeedsOnboarding(onboarding);
        if (resolvedRole === "admin") setAdminSession(true);
      } catch (err) {
        console.error("[AppStore] hydrate failed", err);
        // Allow the next auth event / token refresh to retry the full hydrate.
        // Without this reset, one transient Supabase failure can pin this user
        // to the fallback state until a full app restart.
        if (hydratingUserRef.current === uid) hydratingUserRef.current = null;
        if (cancelled || activeSessionIdRef.current !== uid) return;
        // Never overwrite a verified role with a guessed resident role.
        const cachedRole = readCachedRole(email, uid);
        setIdentityError(!cachedRole);
        if (cachedRole) setUser(prev => prev?.id === uid ? { ...prev, role: cachedRole } : {
          id: uid, role: cachedRole, name: readCachedName(email, uid), phone: "", email,
        });
      } finally {
        if (!cancelled && activeSessionIdRef.current === uid) { setAuthReady(true); setIdentityReady(true); }
      }
    };

    void (async () => {
      try {
        const { data, error } = await withTimeout(supabase.auth.getSession(), "בדיקת התחברות", 2500);
        if (cancelled || receivedAuthEvent) return;
        if (error) throw error;
        const session = data.session;
        if (!session) {
          if (!cancelled) { setUser(null); setAuthReady(true); setIdentityReady(true); }
          return;
        }
        const email = session.user.email ?? "";
        activeSessionIdRef.current = session.user.id;
        // Unlock splash/UI immediately with last-known role; refine in background.
        if (!cancelled) {
          setUser({
            id: session.user.id,
            role: readCachedRole(email, session.user.id) ?? "resident",
            name: readCachedName(email, session.user.id),
            phone: "",
            email,
          });
          setIdentityReady(!!readCachedRole(email, session.user.id));
          setAuthReady(true);
        }
        void hydrate(session.user.id, email);
        void import("@/lib/welcomeMail").then(m => m.requestPendingWelcome(session.user.id, email));
      } catch (err) {
        console.error("[AppStore] session check failed", err);
        if (!cancelled && !receivedAuthEvent) { setIdentityError(true); setAuthReady(true); setIdentityReady(true); }
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      receivedAuthEvent = true;
      const nextId = session?.user.id ?? null;
      if (activeSessionIdRef.current !== nextId) {
        clearResidentSnapshots();
        setIdentityReady(!!(session && readCachedRole(session.user.email ?? "", session.user.id)));
        setIdentityError(false);
      }
      activeSessionIdRef.current = nextId;
      if (!session) {
        hydratingUserRef.current = null;
        setUser(null);
        setIdentityError(false);
        setAdminSession(false);
        setAuthReady(true);
        setIdentityReady(true);
        return;
      }
      const email = session.user.email ?? "";
      // Fresh sign-in: unlock immediately, then hydrate.
      setUser((prev) => prev?.id === session.user.id ? prev : {
        id: session.user.id,
        role: readCachedRole(email, session.user.id) ?? "resident",
        name: readCachedName(email, session.user.id),
        phone: "",
        email,
      });
      setAuthReady(true);
      // Supabase auth callbacks run under an auth lock. Defer all client calls.
      window.setTimeout(() => {
        if (cancelled || activeSessionIdRef.current !== session.user.id) return;
        void hydrate(session.user.id, email);
        void import("@/lib/welcomeMail").then(m => m.requestPendingWelcome(session.user.id, email));
        void import("@/lib/appleIdentity").then(m => m.backfillOAuthProfileName(session.user.id)).catch(() => {});
        void import("@/lib/pushNotifications").then(m => m.registerPushNotifications(session.user.id)).catch(() => {});
      }, 0);
    });
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, []);

  // Load projects (active, not deleted) once on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await loadProjectsOnce();
        if (active) setProjects(data);
      } catch (error) {
        console.error("[AppStore] projects load failed", error);
      }
    })();
    return () => { active = false; };
  }, []);

  // Load categories from Supabase
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await loadCategoriesOnce();
        if (active) setCategories(data);
      } catch (error) {
        console.error("[AppStore] categories load failed", error);
      }
    })();
    return () => { active = false; };
  }, []);

  // Load notifications for current authenticated user (and refresh on auth change)
  const refreshNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    setNotificationsError(false);
    try {
      const uid = user?.id;
      if (!uid) {
        setNotifications([]);
        setNotificationsLoading(false);
        return;
      }
      const cached = notificationsCache[uid];
      if (cached && Date.now() - cached.at < 45_000) {
        setNotifications(cached.data);
        setNotificationsLoading(false);
        return;
      }
      const { resolveMyProjectId } = await import("@/lib/projectClient");
      const pid = await resolveMyProjectId(uid);
      const notifQ = supabase
        .from("notifications")
        .select("id,title,body,type,is_read,created_at")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false })
        .limit(50);
      const { data, error } = await withTimeout(
        pid ? notifQ.eq("project_id", pid) : notifQ.eq("user_id", uid),
        "טעינת התראות"
      );
      if (error) {
        console.error("[AppStore] notifications load failed", error);
        setNotificationsError(true);
        setNotificationsLoading(false);
        return;
      }
      const mapped = ((data ?? []) as DbNotificationRow[]).map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body ?? "",
        type: ((n.type as AppNotification["type"]) ?? "system"),
        unread: !n.is_read,
        createdAt: n.created_at,
      }));
      notificationsCache[uid] = { data: mapped, at: Date.now() };
      setNotifications(mapped);
      setNotificationsLoading(false);
    } catch (error) {
      console.error("[AppStore] notifications load failed", error);
      setNotificationsError(true);
      setNotificationsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (!authReady) return;
    void refreshNotifications();
  }, [authReady, refreshNotifications]);

  const markNotificationsRead = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (!uid) return;
    const { resolveMyProjectId } = await import("@/lib/projectClient");
    const pid = await resolveMyProjectId(uid);
    const updQ = supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("is_read", false);
    const { error } = await (pid ? updQ.eq("project_id", pid) : updQ.eq("user_id", uid));
    if (error) {
      console.error("[AppStore] mark read failed", error);
      return;
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (notificationsCache[uid]) {
      notificationsCache[uid] = { data: notificationsCache[uid].data.map((n) => ({ ...n, unread: false })), at: Date.now() };
    }
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  const value = useMemo<AppState>(
    () => ({
      user, setUser, logout, authReady, identityReady, identityError, needsOnboarding,
      projects, setProjects,
      categories, setCategories,
      notifications, unreadCount, notificationsLoading, notificationsError,
      refreshNotifications, markNotificationsRead,
    }),
    [user, authReady, identityReady, identityError, needsOnboarding, projects, categories, notifications, unreadCount,
     notificationsLoading, notificationsError, refreshNotifications]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

export function formatILS(n: number) {
  return new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 }).format(n);
}
