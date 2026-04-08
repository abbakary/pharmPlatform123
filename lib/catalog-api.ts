import { isApiConfigured } from "@/lib/api-config";
import { apiFetchJson } from "@/lib/api-client";
import type { Pharmacy, Product } from "@/lib/mock-data";
import { apiPharmacyToPharmacy } from "@/lib/pharmacy-mapper";
import { apiProductToProduct, type ApiProductJson } from "@/lib/product-mapper";

export async function fetchPublicPharmacies(): Promise<Pharmacy[] | null> {
  if (!isApiConfigured()) return null;
  const rows = await apiFetchJson<unknown[]>("/public/pharmacies", { method: "GET" });
  return rows.map((r) => apiPharmacyToPharmacy(r as Record<string, unknown>));
}

export async function fetchPublicProducts(subdomain: string): Promise<Product[] | null> {
  if (!isApiConfigured()) return null;
  const sub = subdomain.trim().toLowerCase();
  const rows = await apiFetchJson<unknown[]>(`/public/pharmacies/${encodeURIComponent(sub)}/products`, {
    method: "GET",
  });
  return rows.map((r) => apiProductToProduct(r as ApiProductJson));
}

export async function fetchFeaturedProducts(subdomain: string): Promise<Product[] | null> {
  if (!isApiConfigured()) return null;
  const sub = subdomain.trim().toLowerCase();
  const rows = await apiFetchJson<unknown[]>(`/public/pharmacies/${encodeURIComponent(sub)}/featured`, {
    method: "GET",
  });
  return rows.map((r) => apiProductToProduct(r as ApiProductJson));
}

export async function fetchStaffProducts(): Promise<Product[] | null> {
  if (!isApiConfigured()) return null;
  const { getPlatformAccessToken } = await import("@/lib/platform-auth");
  const token = getPlatformAccessToken();
  if (!token) return null;
  const rows = await apiFetchJson<unknown[]>(`/products`, {
    method: "GET",
    accessToken: token,
  });
  return rows.map((r) => apiProductToProduct(r as ApiProductJson));
}
