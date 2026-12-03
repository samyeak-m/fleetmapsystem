"use client";
import * as React from "react";
import type { Role } from "@/types";

/** DEVELOPMENT-ONLY mock session. No real authentication — it lets you switch role to preview
 *  each dashboard. Replaced by a real cookie/JWT session (gobaldev pattern) with the backend. */

export interface MockUser {
  name: string;
  email: string;
  role: Role;
}

const DEFAULT_USERS: Record<Role, MockUser> = {
  buyer: { name: "Anita Shrestha", email: "buyer@demo.np", role: "buyer" },
  supplier: { name: "Himalaya Depot", email: "supplier@demo.np", role: "supplier" },
  transport: { name: "Valley Movers", email: "transport@demo.np", role: "transport" },
  dispatcher: { name: "Dispatch Desk", email: "dispatch@demo.np", role: "dispatcher" },
  admin: { name: "Platform Admin", email: "admin@demo.np", role: "admin" },
  driver: { name: "Ram Bahadur", email: "driver@demo.np", role: "driver" },
};

export const ROLE_HOME: Record<Role, string> = {
  buyer: "/buyer",
  supplier: "/supplier",
  transport: "/transport",
  dispatcher: "/dispatcher",
  admin: "/admin",
  driver: "/driver",
};

export const ROLE_LABEL: Record<Role, string> = {
  buyer: "Buyer",
  supplier: "Supplier",
  transport: "Transport provider",
  dispatcher: "Dispatcher",
  admin: "Administrator",
  driver: "Driver",
};

interface AuthState {
  user: MockUser | null;
  setRole: (role: Role) => void;
  signOut: () => void;
}

const AuthContext = React.createContext<AuthState | null>(null);
const STORAGE_KEY = "cml.mock.role";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<MockUser | null>(null);

  React.useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as Role | null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate mock role from storage on mount (SSR can't read localStorage)
    setUser(stored ? DEFAULT_USERS[stored] : DEFAULT_USERS.buyer);
  }, []);

  const setRole = React.useCallback((role: Role) => {
    localStorage.setItem(STORAGE_KEY, role);
    setUser(DEFAULT_USERS[role]);
  }, []);

  const signOut = React.useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, setRole, signOut }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
