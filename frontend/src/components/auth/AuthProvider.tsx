"use client";

import { createContext, useContext, useCallback } from "react";
import { useLocalStorage } from "@/lib/use-local-storage";
import { useHydrated } from "@/lib/use-hydrated";
import { AUTH_KEY, type Session } from "@/lib/auth";

type AuthContextType = {
  user: Session | null;
  loading: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
};

const Ctx = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const [user, setUser] = useLocalStorage<Session | null>(AUTH_KEY, null);

  const login = useCallback(
    async (email: string, password: string) => {
      if (!email.trim()) return { ok: false, error: "Email is required" };
      if (!password) return { ok: false, error: "Password is required" };
      if (password.length < 4)
        return { ok: false, error: "Password must be at least 4 characters" };

      // Simulate network latency
      await new Promise((r) => setTimeout(r, 500));

      const namePart = email.split("@")[0];
      const name =
        namePart
          .replace(/[._-]/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase())
          .trim() || "User";

      setUser({
        email: email.trim(),
        name,
        role: "Warehouse Manager",
        loggedInAt: new Date().toISOString(),
      });
      return { ok: true };
    },
    [setUser],
  );

  const logout = useCallback(() => setUser(null), [setUser]);

  return (
    <Ctx.Provider value={{ user, loading: !hydrated, login, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
