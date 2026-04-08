import { apiFetchJson } from "@/lib/api-client";
import { getPlatformAccessToken } from "@/lib/platform-auth";

export interface AIInsight {
  type: "stock_alert" | "trend" | "pricing" | "anomaly";
  priority: "low" | "medium" | "high";
  message: string;
  action?: string;
}

export interface ProductForecast {
  productId: string;
  productName: string;
  category: string;
  currentStock: number;
  avgVelocity: number;
  daysRemaining: number;
  predictedOutDate: string;
  riskLevel: "low" | "high";
  modelType: string;
}

export interface RegionalDemand {
  region: string;
  topCategories: string[];
  demandIndex: number;
  growthRate: string;
  hotspots: Array<{ lat: number; lng: number; intensity: number }>;
  topProducts?: Array<{ rank: number; name: string; note: string }>;
}

export interface SupplierIntelligence {
  productHint: string;
  bestPrice: { supplierId: string; supplierName: string; note: string };
  fastest: { supplierId: string; supplierName: string; note: string };
}

export interface PricingAdvice {
  currentPrice: number;
  marketAverage: number;
  suggestion: "increase" | "decrease" | "stable";
  optimalRange: [number, number];
}

export interface DashboardStats {
  today_sales: number;
  total_products: number;
  low_stock_count: number;
  active_orders: number;
  total_customers: number;
  weekly_revenue: Array<{ day: string; revenue: number }>;
}

export async function fetchPharmacyDashboardStats(): Promise<DashboardStats> {
  const token = getPlatformAccessToken();
  return apiFetchJson<DashboardStats>("/analytics/dashboard-stats", {
    method: "GET",
    accessToken: token,
  });
}

export async function fetchAIInsights(): Promise<AIInsight[]> {
  const token = getPlatformAccessToken();
  return apiFetchJson<AIInsight[]>("/analytics/insights", {
    method: "GET",
    accessToken: token,
  });
}

export async function fetchProductForecast(productId: string): Promise<ProductForecast> {
  const token = getPlatformAccessToken();
  const res = await apiFetchJson<any>(`/analytics/forecast/${productId}`, {
    method: "GET",
    accessToken: token,
  });
  return {
    productId: res.product_id,
    productName: res.product_name,
    category: res.category,
    currentStock: res.current_stock,
    avgVelocity: res.avg_velocity,
    daysRemaining: res.days_remaining,
    predictedOutDate: res.predicted_out_date,
    riskLevel: res.risk_level,
    modelType: res.model_type,
  };
}

export async function fetchAllProductForecasts(): Promise<ProductForecast[]> {
  const token = getPlatformAccessToken();
  const rows = await apiFetchJson<any[]>("/analytics/forecast/all", {
    method: "GET",
    accessToken: token,
  });
  return rows.map((res) => ({
    productId: res.product_id,
    productName: res.product_name,
    category: res.category,
    currentStock: res.current_stock,
    avgVelocity: res.avg_velocity,
    daysRemaining: res.days_remaining,
    predictedOutDate: res.predicted_out_date,
    riskLevel: res.risk_level,
    modelType: res.model_type,
  }));
}

export async function fetchRegionalDemand(): Promise<RegionalDemand> {
  const token = getPlatformAccessToken();
  const res = await apiFetchJson<any>("/analytics/regional-demand", {
    method: "GET",
    accessToken: token,
  });
  return {
    region: res.region,
    topCategories: res.top_categories,
    demandIndex: res.demand_index,
    growthRate: res.growth_rate,
    hotspots: res.hotspots,
    topProducts: res.top_products,
  };
}

export async function fetchSupplierIntelligence(): Promise<SupplierIntelligence[]> {
  const token = getPlatformAccessToken();
  return apiFetchJson<SupplierIntelligence[]>("/analytics/supplier-intelligence", {
    method: "GET",
    accessToken: token,
  });
}

export async function fetchPricingAdvice(productId: string): Promise<PricingAdvice> {
  const token = getPlatformAccessToken();
  const res = await apiFetchJson<any>(`/analytics/pricing-advisor/${productId}`, {
    method: "GET",
    accessToken: token,
  });
  return {
    currentPrice: res.current_price,
    marketAverage: res.market_average,
    suggestion: res.suggestion,
    optimalRange: res.optimal_range,
  };
}
