import { apiFetchJson } from "@/lib/api-client";
import { getPlatformAccessToken } from "@/lib/platform-auth";

export interface PlatformUser {
  id: string;
  fullName: string;
  username: string;
  role: string;
  pharmacyName: string;
  isActive: boolean;
  createdAt: string;
}

export interface PlatformStats {
  total_pharmacies: number;
  active_pharmacies: number;
  total_users: number;
  total_sales: number;
  total_revenue: number;
  total_rx_orders: number;
  growth_data: { name: string; revenue: number }[];
  category_data: { name: string; value: number }[];
}

export interface PlatformSalesReport {
  id: string;
  pharmacy_name: string;
  amount: number;
  items_count: number;
  payment_method: string;
  date: string;
}

export interface PlatformInventoryReport {
  id: string;
  name: string;
  pharmacy_name: string;
  category: string;
  stock: number;
  price: number;
  expiry_date: string;
}

export interface PlatformInsight {
  type: "stock_alert" | "trend" | "pricing";
  priority: "high" | "medium" | "low";
  message: string;
  action: string;
  pharmacy_name: string;
}

export interface PlatformDemandTrends {
  region: string;
  top_categories: string[];
  demand_index: number;
  growth_rate: string;
  hotspots: { lat: number; lng: number; intensity: number }[];
}

export interface PlatformPricingAnalytics {
  product_name: string;
  pharmacy_name: string;
  current_price: number;
  market_avg: number;
  suggestion: "increase" | "decrease" | "stable";
}

export interface RecentActivity {
  type: "sale" | "pharmacy_reg" | "user_login";
  message: string;
  time: string;
  amount?: number;
  status?: string;
}

export async function fetchAllPlatformUsers(): Promise<PlatformUser[]> {
  const token = getPlatformAccessToken();
  const rows = await apiFetchJson<any[]>("/platform/users", {
    method: "GET",
    accessToken: token,
  });
  return rows.map(r => ({
    id: r.id,
    fullName: r.full_name,
    username: r.username,
    role: r.role,
    pharmacyName: r.pharmacy_name,
    isActive: r.is_active,
    createdAt: r.created_at,
  }));
}

export async function createPlatformUser(data: any): Promise<any> {
  const token = getPlatformAccessToken();
  return apiFetchJson<any>("/platform/users", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(data),
  });
}

export async function fetchPlatformStats(): Promise<PlatformStats> {
  const token = getPlatformAccessToken();
  return apiFetchJson<PlatformStats>("/platform/stats", {
    method: "GET",
    accessToken: token,
  });
}

export async function fetchPlatformSalesReport(): Promise<PlatformSalesReport[]> {
  const token = getPlatformAccessToken();
  return apiFetchJson<PlatformSalesReport[]>("/platform/reports/sales", {
    method: "GET",
    accessToken: token,
  });
}

export async function fetchPlatformInventoryReport(): Promise<PlatformInventoryReport[]> {
  const token = getPlatformAccessToken();
  return apiFetchJson<PlatformInventoryReport[]>("/platform/reports/inventory", {
    method: "GET",
    accessToken: token,
  });
}

export async function fetchPlatformInsights(): Promise<PlatformInsight[]> {
  const token = getPlatformAccessToken();
  return apiFetchJson<PlatformInsight[]>("/platform/intelligence/insights", {
    method: "GET",
    accessToken: token,
  });
}

export async function fetchPlatformDemandTrends(): Promise<PlatformDemandTrends> {
  const token = getPlatformAccessToken();
  return apiFetchJson<PlatformDemandTrends>("/platform/intelligence/demand-trends", {
    method: "GET",
    accessToken: token,
  });
}

export async function fetchPlatformPricingAnalytics(): Promise<PlatformPricingAnalytics[]> {
  const token = getPlatformAccessToken();
  return apiFetchJson<PlatformPricingAnalytics[]>("/platform/intelligence/pricing", {
    method: "GET",
    accessToken: token,
  });
}

export async function fetchRecentActivity(): Promise<RecentActivity[]> {
  const token = getPlatformAccessToken();
  return apiFetchJson<RecentActivity[]>("/platform/recent-activity", {
    method: "GET",
    accessToken: token,
  });
}
