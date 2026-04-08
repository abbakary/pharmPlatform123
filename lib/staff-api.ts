import { apiFetchJson } from "@/lib/api-client";
import { getPlatformAccessToken } from "@/lib/platform-auth";

export interface StaffMember {
  id: string;
  fullName: string;
  username: string; // Keep as username in interface to avoid breaking UI components using it
  role: string;
  status: "active" | "inactive";
  lastActive: string;
}

export async function fetchPharmacyStaff(): Promise<StaffMember[]> {
  const token = getPlatformAccessToken();
  const rows = await apiFetchJson<any[]>("/staff", {
    method: "GET",
    accessToken: token,
  });
  return rows.map(r => ({
    id: r.id,
    fullName: r.full_name || r.fullName,
    username: r.email,
    role: r.role,
    status: r.status,
    lastActive: r.last_active || r.lastActive || "Never",
  }));
}

export async function createStaffMember(data: any): Promise<StaffMember> {
  const token = getPlatformAccessToken();
  const res = await apiFetchJson<any>("/staff", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(data),
  });
  return {
    id: res.id,
    fullName: res.full_name || res.fullName,
    username: res.email,
    role: res.role,
    status: res.status,
    lastActive: res.last_active || res.lastActive || "Never",
  };
}

export async function updateStaffMember(id: string, data: any): Promise<StaffMember> {
  const token = getPlatformAccessToken();
  const res = await apiFetchJson<any>(`/staff/${id}`, {
    method: "PATCH",
    accessToken: token,
    body: JSON.stringify(data),
  });
  return {
    id: res.id,
    fullName: res.full_name || res.fullName,
    username: res.email,
    role: res.role,
    status: res.status,
    lastActive: res.last_active || res.lastActive || "Never",
  };
}

export async function deleteStaffMember(id: string): Promise<void> {
  const token = getPlatformAccessToken();
  await apiFetchJson(`/staff/${id}`, {
    method: "DELETE",
    accessToken: token,
  });
}
