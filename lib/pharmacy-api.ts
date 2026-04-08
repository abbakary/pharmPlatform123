import { apiFetchJson } from "@/lib/api-client";
import { getPlatformAccessToken } from "@/lib/platform-auth";
import { apiPharmacyToPharmacy } from "@/lib/pharmacy-mapper";
import type { Pharmacy } from "@/lib/mock-data";

export async function fetchAllPharmacies(): Promise<Pharmacy[]> {
  const token = getPlatformAccessToken();
  const rows = await apiFetchJson<any[]>("/pharmacies", {
    method: "GET",
    accessToken: token,
  });
  return rows.map(apiPharmacyToPharmacy);
}

export async function createPharmacy(data: any): Promise<Pharmacy> {
  const token = getPlatformAccessToken();
  const res = await apiFetchJson<any>("/pharmacies", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(data),
  });
  return apiPharmacyToPharmacy(res);
}

export async function updatePharmacy(id: string, data: any): Promise<Pharmacy> {
  const token = getPlatformAccessToken();
  const res = await apiFetchJson<any>(`/pharmacies/${id}`, {
    method: "PATCH",
    accessToken: token,
    body: JSON.stringify(data),
  });
  return apiPharmacyToPharmacy(res);
}

export async function deletePharmacy(id: string): Promise<void> {
  const token = getPlatformAccessToken();
  await apiFetchJson(`/pharmacies/${id}`, {
    method: "DELETE",
    accessToken: token,
  });
}
