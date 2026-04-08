"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { isApiConfigured } from "@/lib/api-config";
import { apiFetchJson, ApiError } from "@/lib/api-client";
import {
  getCustomerAccessToken,
  setCustomerAccessToken,
} from "@/lib/customer-token";
import { getPlatformAccessToken } from "@/lib/platform-auth";

export interface UserLocation {
  lat: number;
  lng: number;
  address: string;
}

export interface CustomerUser {
  id: string;
  fullName: string;
  username: string;
  phone: string;
  email?: string;
  location: UserLocation | null;
  shareLocation: boolean;
  createdAt: string;
  pharmacySubdomain?: string;
  pharmacyId?: string;
  createdByStaff?: boolean;
}

export interface StaffCreateCustomerInput {
  fullName: string;
  phone: string;
  email?: string;
  username?: string;
  password?: string;
  pin?: string;
  location: UserLocation | null;
  pharmacySubdomain: string;
}

export interface StaffCreateCustomerResult {
  success: boolean;
  error?: string;
  credentials?: {
    username: string;
    password: string;
    pin: string;
  };
  /** Present when API returns the created customer profile */
  user?: CustomerUser;
}

interface AuthContextType {
  user: CustomerUser | null;
  isLoading: boolean;
  login: (
    username: string,
    password: string,
    pharmacySubdomain: string
  ) => Promise<{ success: boolean; error?: string }>;
  loginWithPin: (
    username: string,
    pin: string,
    pharmacySubdomain: string
  ) => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
  createCustomerAccountByStaff: (data: StaffCreateCustomerInput) => Promise<StaffCreateCustomerResult>;
  logout: () => void;
  updateProfile: (data: Partial<CustomerUser>) => void;
  updateLocation: (location: UserLocation) => Promise<{ success: boolean; error?: string }>;
  updateLocationPreference: (share: boolean) => Promise<{ success: boolean; error?: string }>;
}

interface RegisterData {
  fullName: string;
  username: string;
  phone: string;
  password: string;
  pin?: string;
  email?: string;
  location: UserLocation | null;
  shareLocation?: boolean;
  acceptedTerms: boolean;
  pharmacySubdomain: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = "medicare_customer_user";

const mockUsers: Array<CustomerUser & { password: string; pin?: string }> = [
  {
    id: "user-001",
    fullName: "John Mwalimu",
    username: "johnmwalimu",
    email: "john.mwalimu@email.com",
    phone: "+255 712 345 678",
    password: "password123",
    pin: "1234",
    location: {
      lat: -6.7924,
      lng: 39.2083,
      address: "Mikocheni, Dar es Salaam",
    },
    shareLocation: true,
    createdAt: "2023-06-15",
    pharmacySubdomain: "medicare",
  },
];

const USERS_KEY = "medicare_registered_users";

function generateUsernameFromPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const tail = digits.slice(-8) || Date.now().toString().slice(-8);
  return `c${tail}`;
}

function generatePassword(): string {
  const raw =
    Math.random().toString(36).slice(2, 10) +
    Math.random().toString(36).slice(2, 6);
  return `${raw}A1`;
}

function generatePin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function mapApiCustomer(raw: Record<string, unknown>): CustomerUser {
  const loc = raw.location as UserLocation | null | undefined;
  const created =
    typeof raw.created_at === "string"
      ? raw.created_at.split("T")[0]
      : String(raw.createdAt ?? "");
  return {
    id: String(raw.id),
    fullName: String(raw.full_name ?? raw.fullName ?? ""),
    username: String(raw.username),
    phone: String(raw.phone),
    email: raw.email ? String(raw.email) : undefined,
    location: loc && typeof loc === "object" ? loc : null,
    shareLocation: Boolean(raw.share_location ?? raw.shareLocation ?? true),
    createdAt: created,
    pharmacySubdomain: (() => {
      const v = raw.pharmacy_subdomain ?? raw.pharmacySubdomain;
      return v != null && v !== "" ? String(v) : undefined;
    })(),
    pharmacyId: raw.pharmacy_id ? String(raw.pharmacy_id) : undefined,
    createdByStaff: Boolean(raw.created_by_staff ?? raw.createdByStaff),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CustomerUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      if (isApiConfigured()) {
        const token = getCustomerAccessToken();
        if (token) {
          try {
            const me = await apiFetchJson<Record<string, unknown>>("/auth/customer/me", {
              method: "GET",
              accessToken: token,
            });
            setUser(mapApiCustomer(me));
          } catch {
            setCustomerAccessToken(null);
            localStorage.removeItem(STORAGE_KEY);
          }
        }
        setIsLoading(false);
        return;
      }

      const storedUser = localStorage.getItem(STORAGE_KEY);
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser) as CustomerUser);
        } catch {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
      setIsLoading(false);
    };
    void run();
  }, []);

  const getUsers = (): Array<CustomerUser & { password: string; pin?: string }> => {
    const stored = localStorage.getItem(USERS_KEY);
    if (stored) {
      try {
        return [...mockUsers, ...JSON.parse(stored)];
      } catch {
        return mockUsers;
      }
    }
    return mockUsers;
  };

  const saveUser = (newUser: CustomerUser & { password: string; pin?: string }) => {
    const existing = localStorage.getItem(USERS_KEY);
    const users = existing ? JSON.parse(existing) : [];
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  };

  const login = async (
    username: string,
    password: string,
    pharmacySubdomain: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (isApiConfigured()) {
      try {
        const data = await apiFetchJson<{
          access_token: string;
          user: Record<string, unknown>;
        }>("/auth/customer/login", {
          method: "POST",
          body: JSON.stringify({
            username: username.trim(),
            password,
            pharmacy_subdomain: pharmacySubdomain.trim().toLowerCase(),
          }),
        });
        setCustomerAccessToken(data.access_token);
        const u = mapApiCustomer(data.user);
        setUser(u);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
        return { success: true };
      } catch (e: unknown) {
        const msg = e instanceof ApiError ? e.detail : "Login failed";
        return { success: false, error: msg };
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 400));
    const users = getUsers();
    const foundUser = users.find(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() &&
        u.password === password &&
        (!u.pharmacySubdomain || u.pharmacySubdomain === pharmacySubdomain)
    );
    if (foundUser) {
      const { password: _, pin: __, ...rest } = foundUser;
      setUser(rest);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
      return { success: true };
    }
    return { success: false, error: "Invalid username or password" };
  };

  const loginWithPin = async (
    username: string,
    pin: string,
    pharmacySubdomain: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (isApiConfigured()) {
      try {
        const data = await apiFetchJson<{
          access_token: string;
          user: Record<string, unknown>;
        }>("/auth/customer/login/pin", {
          method: "POST",
          body: JSON.stringify({
            username: username.trim(),
            pin,
            pharmacy_subdomain: pharmacySubdomain.trim().toLowerCase(),
          }),
        });
        setCustomerAccessToken(data.access_token);
        const u = mapApiCustomer(data.user);
        setUser(u);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
        return { success: true };
      } catch (e: unknown) {
        const msg = e instanceof ApiError ? e.detail : "Invalid username or PIN";
        return { success: false, error: msg };
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 400));
    const users = getUsers();
    const foundUser = users.find(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() &&
        u.pin === pin &&
        (!u.pharmacySubdomain || u.pharmacySubdomain === pharmacySubdomain)
    );
    if (foundUser) {
      const { password: _, pin: __, ...rest } = foundUser;
      setUser(rest);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rest));
      return { success: true };
    }
    return { success: false, error: "Invalid username or PIN" };
  };

  const register = async (
    data: RegisterData
  ): Promise<{ success: boolean; error?: string }> => {
    if (isApiConfigured()) {
      if (!data.acceptedTerms) {
        return { success: false, error: "You must accept the Terms & Conditions and Privacy Policy" };
      }
      try {
        const payload: Record<string, unknown> = {
          full_name: data.fullName,
          username: data.username.trim().toLowerCase(),
          phone: data.phone.trim(),
          password: data.password,
          pharmacy_subdomain: data.pharmacySubdomain.trim().toLowerCase(),
          accepted_terms: data.acceptedTerms,
          location: data.location,
          share_location: data.shareLocation ?? true,
        };
        if (data.email?.trim()) payload.email = data.email.trim();
        if (data.pin) payload.pin = data.pin;
        const res = await apiFetchJson<{
          access_token: string;
          user: Record<string, unknown>;
        }>("/auth/customer/register", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setCustomerAccessToken(res.access_token);
        const u = mapApiCustomer(res.user);
        setUser(u);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
        return { success: true };
      } catch (e: unknown) {
        const msg = e instanceof ApiError ? e.detail : "Registration failed";
        return { success: false, error: msg };
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 600));
    if (!data.acceptedTerms) {
      return { success: false, error: "You must accept the Terms & Conditions and Privacy Policy" };
    }
    const users = getUsers();
    if (users.some((u) => u.username.toLowerCase() === data.username.toLowerCase())) {
      return { success: false, error: "Username already taken" };
    }
    if (users.some((u) => u.phone === data.phone)) {
      return { success: false, error: "Phone number already registered" };
    }
    const newUser: CustomerUser & { password: string; pin?: string } = {
      id: `user-${Date.now()}`,
      fullName: data.fullName,
      username: data.username,
      phone: data.phone,
      password: data.password,
      pin: data.pin,
      location: data.location,
      shareLocation: data.shareLocation ?? true,
      createdAt: new Date().toISOString().split("T")[0],
      pharmacySubdomain: data.pharmacySubdomain,
    };
    saveUser(newUser);
    const { password: _, pin: __, ...userWithoutCredentials } = newUser;
    setUser(userWithoutCredentials);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userWithoutCredentials));
    return { success: true };
  };

  const createCustomerAccountByStaff = async (
    data: StaffCreateCustomerInput
  ): Promise<StaffCreateCustomerResult> => {
    if (isApiConfigured()) {
      const token = getPlatformAccessToken();
      if (!token) {
        return { success: false, error: "Staff session expired — sign in again." };
      }
      try {
        const res = await apiFetchJson<{
          success: boolean;
          error?: string;
          credentials?: { username: string; password: string; pin: string };
          user?: Record<string, unknown>;
        }>("/customers/staff-create", {
          method: "POST",
          accessToken: token,
          body: JSON.stringify({
            full_name: data.fullName.trim(),
            phone: data.phone.trim(),
            email: data.email?.trim() || undefined,
            username: data.username?.trim() || undefined,
            password: data.password?.trim() || undefined,
            pin: data.pin?.trim() || undefined,
            location: data.location,
          }),
        });
        if (!res.success) {
          return { success: false, error: res.error || "Could not create account" };
        }
        return {
          success: true,
          credentials: res.credentials,
          user: res.user ? mapApiCustomer(res.user) : undefined,
        };
      } catch (e: unknown) {
        const msg = e instanceof ApiError ? e.detail : "Could not create account";
        return { success: false, error: msg };
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 600));
    const users = getUsers();
    const phone = data.phone.trim();
    if (!data.fullName.trim() || !phone) {
      return { success: false, error: "Name and phone are required" };
    }
    if (users.some((u) => u.phone === phone)) {
      return { success: false, error: "This phone number is already registered" };
    }
    const username = (data.username?.trim() || generateUsernameFromPhone(phone)).toLowerCase();
    if (users.some((u) => u.username.toLowerCase() === username)) {
      return { success: false, error: "Username already taken" };
    }
    const password = data.password?.trim() || generatePassword();
    let pin: string;
    if (data.pin?.trim()) {
      const p = data.pin.trim();
      if (!/^\d{4}$/.test(p)) {
        return { success: false, error: "PIN must be exactly 4 digits" };
      }
      pin = p;
    } else {
      pin = generatePin();
    }
    if (!data.location || !data.location.address?.trim()) {
      return { success: false, error: "Delivery location is required (map or address)" };
    }
    const newUser: CustomerUser & { password: string; pin?: string } = {
      id: `user-${Date.now()}`,
      fullName: data.fullName.trim(),
      username,
      phone,
      email: data.email?.trim() || undefined,
      password,
      pin,
      location: data.location,
      createdAt: new Date().toISOString().split("T")[0],
      pharmacySubdomain: data.pharmacySubdomain.trim(),
      createdByStaff: true,
    };
    saveUser(newUser);
    return {
      success: true,
      credentials: { username, password, pin },
    };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
    setCustomerAccessToken(null);
  };

  const updateProfile = (data: Partial<CustomerUser>) => {
    if (user) {
      const updatedUser = { ...user, ...data };
      setUser(updatedUser);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUser));
    }
  };

  const updateLocation = async (location: UserLocation): Promise<{ success: boolean; error?: string }> => {
    if (isApiConfigured()) {
      const token = getCustomerAccessToken();
      if (!token) return { success: false, error: "No active session" };
      try {
        const res = await apiFetchJson<Record<string, unknown>>("/auth/customer/location", {
          method: "PUT",
          accessToken: token,
          body: JSON.stringify({ location }),
        });
        const u = mapApiCustomer(res);
        setUser(u);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
        return { success: true };
      } catch (e: unknown) {
        const msg = e instanceof ApiError ? e.detail : "Failed to update location";
        return { success: false, error: msg };
      }
    }

    if (user) {
      const updatedUser = { ...user, location };
      setUser(updatedUser);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUser));
      return { success: true };
    }
    return { success: false, error: "No user to update" };
  };

  const updateLocationPreference = async (share: boolean): Promise<{ success: boolean; error?: string }> => {
    if (isApiConfigured()) {
      const token = getCustomerAccessToken();
      if (!token) return { success: false, error: "No active session" };
      try {
        const res = await apiFetchJson<Record<string, unknown>>("/auth/customer/location", {
          method: "PUT",
          accessToken: token,
          body: JSON.stringify({ share_location: share }),
        });
        const u = mapApiCustomer(res);
        setUser(u);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
        return { success: true };
      } catch (e: unknown) {
        const msg = e instanceof ApiError ? e.detail : "Failed to update preference";
        return { success: false, error: msg };
      }
    }

    if (user) {
      const updatedUser = { ...user, shareLocation: share };
      setUser(updatedUser);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedUser));
      return { success: true };
    }
    return { success: false, error: "No user to update" };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        loginWithPin,
        register,
        createCustomerAccountByStaff,
        logout,
        updateProfile,
        updateLocation,
        updateLocationPreference,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
