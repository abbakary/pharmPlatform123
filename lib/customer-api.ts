import { apiFetchJson } from "@/lib/api-client";
import { getPlatformAccessToken } from "@/lib/platform-auth";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  total_orders: number;
  total_spent: number;
  last_order: string | null;
}

export interface CustomerAnalytics {
  total_customers: number;
  active_customers: number;
  vip_customers: number;
  segments: Array<{ name: string; value: number }>;
  top_customers: Array<{ name: string; orders: number; spent: number }>;
}

export async function fetchAllCustomers(): Promise<Customer[]> {
  const token = getPlatformAccessToken();
  return apiFetchJson<Customer[]>("/customers", {
    method: "GET",
    accessToken: token,
  });
}

export async function fetchCustomerAnalytics(): Promise<CustomerAnalytics> {
  const token = getPlatformAccessToken();
  return apiFetchJson<CustomerAnalytics>("/customers/analytics", {
    method: "GET",
    accessToken: token,
  });
}
