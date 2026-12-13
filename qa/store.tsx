/* eslint-disable react-refresh/only-export-components -- QA provider exports the production store API. */
import { createContext, useContext, useState, type ReactNode } from "react";
import catalog from "./catalog.json";
import type { Category, User } from "../src/types";
export const QA_USER_ID = "11111111-1111-4111-8111-111111111111";
export function qaRole(): User["role"] {
  return location.pathname.startsWith("/admin") ? "admin" : location.pathname.startsWith("/supplier") ? "supplier" : "resident";
}
export const QA_CATEGORIES: Category[] = catalog.map(c => ({ id: c.id, name: c.name, icon: "", parentId: c.parent_id, level: c.id.startsWith("d-") ? 1 : c.id.startsWith("c-") ? 2 : c.id.startsWith("sc-") ? 3 : 4 }));
export const QA_PROJECTS = [{ id: "qa-project", name: "וילה בגליל · פרויקט לדוגמה", city: "בר יוחאי", buildingCount: 1, apartmentCount: 1, status: "construction" as const }];
const Context = createContext<ReturnType<typeof makeState> | null>(null);
function makeState(user: User | null) {
  return {
    user, setUser: (_user: User | null) => {}, logout: async () => {}, authReady: true, needsOnboarding: false,
    projects: QA_PROJECTS, setProjects: () => {}, categories: QA_CATEGORIES, setCategories: () => {},
    notifications: [], unreadCount: 0, notificationsLoading: false, notificationsError: false,
    refreshNotifications: async () => {}, markNotificationsRead: async () => {},
  };
}
export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>({ id: QA_USER_ID, role: qaRole(), name: "יעקב · חשבון לדוגמה", phone: "0500000000", email: "review@example.invalid", projectId: "qa-project" });
  return <Context.Provider value={{ ...makeState(user), setUser }}>{children}</Context.Provider>;
}
export function useApp() { const state = useContext(Context); if (!state) throw Error("QA provider missing"); return state; }
export function formatILS(n: number) { return new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 }).format(n); }
