/**
 * Portal auth: Super Admin, Pharmacy Owner, Staff.
 * Uses FastAPI when `NEXT_PUBLIC_API_BASE_URL` is set; otherwise demo localStorage users.
 */

import { getApiBaseUrl, isApiConfigured } from "@/lib/api-config";
import { apiFetchJson, ApiError } from "@/lib/api-client";

export type PlatformRole = "super_admin" | "pharmacy_owner" | "staff";

export interface PlatformSession {
  email: string;
  displayName: string;
  role: PlatformRole;
  pharmacyId?: string | null;
  pharmacySlug?: string | null;
  userId?: string;
  /** JWT from API; absent in offline demo mode */
  accessToken?: string;
}

const STORAGE_KEY = "medicare_platform_session";
const PASSWORD_OVERRIDE_KEY = "medicare_platform_password_overrides";

const DEMO_USERS: Array<{
  email: string;
  password: string;
  displayName: string;
  role: PlatformRole;
  redirect: string;
}> = [
  {
    email: "admin@example.com",
    password: "password",
    displayName: "Platform Admin",
    role: "super_admin",
    redirect: "/super-admin",
  },
  {
    email: "admin@medicare.tz",
    password: "Admin123!",
    displayName: "Super Admin",
    role: "super_admin",
    redirect: "/super-admin",
  },
  {
    email: "owner@medicare.tz",
    password: "Owner123!",
    displayName: "Pharmacy Owner",
    role: "pharmacy_owner",
    redirect: "/pharmacy-owner",
  },
  {
    email: "staff@medicare.tz",
    password: "Staff123!",
    displayName: "Pharmacy Staff",
    role: "staff",
    redirect: "/staff",
  },
];

function readPasswordOverrides(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PASSWORD_OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function effectivePasswordForEmail(normalizedEmail: string): string | null {
  const row = DEMO_USERS.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!row) return null;
  const override = readPasswordOverrides()[normalizedEmail];
  return override ?? row.password;
}

export function getPlatformAccessToken(): string | null {
  const s = getPlatformSession();
  return s?.accessToken ?? null;
}

export function getPlatformSession(): PlatformSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlatformSession;
    if (!parsed?.email || !parsed?.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setPlatformSession(session: PlatformSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearPlatformSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}

type LoginOk = { ok: true; session: PlatformSession; redirect: string };
type LoginFail = { ok: false; error: string };

export async function tryPlatformLogin(email: string, password: string): Promise<LoginOk | LoginFail> {
  const e = email.trim().toLowerCase();

  if (isApiConfigured()) {
    try {
      const data = await apiFetchJson<{
        access_token: string;
        user: {
          id: string;
          email: string;
          display_name?: string;
          role: PlatformRole;
          pharmacy_id: string | null;
          pharmacy_slug?: string | null;
        };
      }>("/auth/platform/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const u = data.user;
      const session: PlatformSession = {
        email: u.email,
        displayName: u.display_name ?? u.email,
        role: u.role,
        pharmacyId: u.pharmacy_id,
        pharmacySlug: u.pharmacy_slug,
        userId: u.id,
        accessToken: data.access_token,
      };
      const redirect =
        session.role === "super_admin"
          ? "/super-admin"
          : session.role === "pharmacy_owner"
            ? "/pharmacy-owner"
            : "/staff";
      return { ok: true, session, redirect };
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.detail : err instanceof Error ? err.message : "Login failed";
      return { ok: false, error: msg };
    }
  }

  const row = DEMO_USERS.find((u) => u.email.toLowerCase() === e);
  const expected = row ? effectivePasswordForEmail(e) : null;
  if (!row || expected !== password) {
    return { ok: false, error: "Invalid email or password" };
  }
  const session: PlatformSession = {
    email: row.email,
    displayName: row.displayName,
    role: row.role,
    pharmacyId: row.role === "pharmacy_owner" ? "demo-pharmacy-id" : undefined,
    pharmacySlug: row.role === "pharmacy_owner" ? "demo-pharmacy" : undefined, // Demo pharmacy slug
    accessToken: undefined,
  };
  return { ok: true, session, redirect: row.redirect };
}

/** Validates session against API when using JWT; no-op for demo mode. */
export async function refreshPlatformSession(): Promise<PlatformSession | null> {
  const s = getPlatformSession();
  if (!s?.accessToken || !isApiConfigured()) return s;
  try {
    const me = await apiFetchJson<{
      id: string;
      email: string;
      display_name?: string;
      role: PlatformRole;
      pharmacy_id: string | null;
      pharmacy_slug?: string | null;
    }>("/auth/platform/me", { accessToken: s.accessToken, method: "GET" });
    const next: PlatformSession = {
      ...s,
      email: me.email,
      displayName: me.display_name ?? me.email,
      role: me.role,
      pharmacyId: me.pharmacy_id,
      pharmacySlug: me.pharmacy_slug,
      userId: me.id,
    };
    setPlatformSession(next);
    return next;
  } catch {
    clearPlatformSession();
    return null;
  }
}

export async function changePlatformPassword(currentPassword: string, newPassword: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const s = getPlatformSession();
  if (!s) return { ok: false, error: "Not signed in" };

  if (isApiConfigured() && s.accessToken) {
    try {
      await apiFetchJson("/auth/platform/me/password", {
        method: "PATCH",
        accessToken: s.accessToken,
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not update password";
      return { ok: false, error: msg };
    }
  }

  if (!verifyPortalPasswordLocal(s.email, currentPassword)) {
    return { ok: false, error: "Current password is incorrect" };
  }
  setPortalPasswordOverride(s.email, newPassword);
  return { ok: true };
}

function verifyPortalPasswordLocal(email: string, password: string): boolean {
  const ex = effectivePasswordForEmail(email.trim().toLowerCase());
  return ex !== null && ex === password;
}

export async function verifyPortalPassword(email: string, password: string): Promise<boolean> {
  if (isApiConfigured()) {
    try {
      await apiFetchJson("/auth/platform/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      return true;
    } catch {
      return false;
    }
  }
  return verifyPortalPasswordLocal(email, password);
}

export function setPortalPasswordOverride(email: string, newPassword: string): void {
  const e = email.trim().toLowerCase();
  if (!DEMO_USERS.some((u) => u.email.toLowerCase() === e)) return;
  const all = readPasswordOverrides();
  all[e] = newPassword;
  localStorage.setItem(PASSWORD_OVERRIDE_KEY, JSON.stringify(all));
}

export const PLATFORM_LOGIN_HINTS = [
  { label: "Super Admin", email: "admin@example.com", password: "password" },
  { label: "Owner", email: "owner@medicare.tz", password: "Owner123!" },
  { label: "Staff", email: "staff@medicare.tz", password: "Staff123!" },
] as const;
