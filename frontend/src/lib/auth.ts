"use client";

import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
const KEY = "wms-session";
const EVENT = "wms-auth-changed";

export type Role = "ADMIN" | "MANAGER" | "OPERATOR";
export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: boolean;
};
export type Session = { token: string; expiresMs: number; user: SessionUser };

export const roleLabel = (role: Role): string =>
  ({
    ADMIN: "Administrator",
    MANAGER: "Warehouse Manager",
    OPERATOR: "Warehouse Operator",
  })[role];

/** Managers and admins may create/confirm/cancel orders and edit master data. */
export const canManage = (role?: Role): boolean =>
  role === "ADMIN" || role === "MANAGER";

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!s.token || !(s.expiresMs > Date.now())) {
      window.localStorage.removeItem(KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

function notify() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export function clearSession() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
  notify();
}

export function logout() {
  clearSession();
}

function toMs(expiresAt: unknown): number {
  // The backend sends an ISO date string; be tolerant of epoch seconds too.
  if (typeof expiresAt === "number")
    return expiresAt < 1e12 ? expiresAt * 1000 : expiresAt;
  const parsed = Date.parse(String(expiresAt));
  return Number.isFinite(parsed) ? parsed : Date.now() + 8 * 3600 * 1000;
}

export async function login(email: string, password: string): Promise<Session> {
  const res = await fetch(`${API}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Login failed (${res.status})`);
  const session: Session = {
    token: body.token,
    expiresMs: toMs(body.expiresAt),
    user: body.user,
  };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    /* storage unavailable: the user will have to log in again on reload */
  }
  notify();
  return session;
}

/** fetch() that sends the login token and returns to the login page when it is rejected. */
export async function authFetch(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getSession()?.token;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(input, { ...init, headers });
  if (res.status === 401) {
    clearSession();
    if (
      typeof window !== "undefined" &&
      window.location.pathname !== "/login"
    ) {
      window.location.href = "/login";
    }
  }
  return res;
}

/** The logged-in user. `ready` is false until the browser storage has been read. */
export function useSession(): { session: Session | null; ready: boolean } {
  const [state, setState] = useState<{
    session: Session | null;
    ready: boolean;
  }>({
    session: null,
    ready: false,
  });
  useEffect(() => {
    const sync = () => setState({ session: getSession(), ready: true });
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return state;
}

// export type Session = {
//   email: string;
//   name: string;
//   role: string;
//   loggedInAt: string;
// };

// export const AUTH_KEY = "wms-auth";
