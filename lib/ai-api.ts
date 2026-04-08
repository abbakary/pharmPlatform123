import { apiFetchJson } from "@/lib/api-client";
import { Product } from "@/lib/mock-data"; // Assuming Product type is available

export async function fetchRegionalDemand(pharmacyId: string) {
  return apiFetchJson(`/analytics/regional-demand?pharmacy_id=${pharmacyId}`);
}

export async function fetchSupplierIntelligence(pharmacyId: string) {
  return apiFetchJson(`/analytics/supplier-intelligence?pharmacy_id=${pharmacyId}`);
}

export async function fetchAllProductForecasts(pharmacyId: string) {
  return apiFetchJson(`/analytics/forecast/all?pharmacy_id=${pharmacyId}`);
}

export async function fetchProactiveInsights(pharmacyId: string) {
  return apiFetchJson(`/analytics/insights?pharmacy_id=${pharmacyId}`);
}

export async function fetchPricingAdvice(pharmacyId: string, productId: string) {
  return apiFetchJson(`/analytics/pricing-advisor/${productId}?pharmacy_id=${pharmacyId}`);
}
