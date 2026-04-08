"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { usePlatformAuth } from "@/lib/platform-auth-context";
import {
  fetchAIInsights,
  fetchAllProductForecasts,
  fetchRegionalDemand,
  fetchSupplierIntelligence,
  type AIInsight,
  type ProductForecast,
  type RegionalDemand,
  type SupplierIntelligence,
} from "@/lib/analytics-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  XCircle,
  Zap,
  MapPin,
  DollarSign,
  Package,
  BarChart,
  Truck,
  CheckCircle2,
  Info,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Line,
  Bar,
} from "recharts";

export default function AIInsightsPage() {
  const { session, isLoading: isAuthLoading } = usePlatformAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stockAlerts, setStockAlerts] = useState<AIInsight[]>([]);
  const [productForecasts, setProductForecasts] = useState<ProductForecast[]>([]);
  const [regionalDemand, setRegionalDemand] = useState<RegionalDemand | null>(null);
  const [supplierIntelligence, setSupplierIntelligence] = useState<SupplierIntelligence[]>([]);
  const [pricingSuggestions, setPricingSuggestions] = useState<any[]>([]);

  useEffect(() => {
    const loadInsights = async () => {
      if (!session?.pharmacyId) return;

      try {
        setLoading(true);
        setError(null);

        // Load all AI insights data
        const [insightsData, forecastsData, demandData, supplierData] = await Promise.all([
          fetchAIInsights().catch(err => {
            console.error('Failed to fetch insights:', err);
            return [];
          }),
          fetchAllProductForecasts().catch(err => {
            console.error('Failed to fetch forecasts:', err);
            return [];
          }),
          fetchRegionalDemand().catch(err => {
            console.error('Failed to fetch regional demand:', err);
            return null;
          }),
          fetchSupplierIntelligence().catch(err => {
            console.error('Failed to fetch supplier intelligence:', err);
            return [];
          })
        ]);

        setStockAlerts(insightsData);
        setProductForecasts(forecastsData);
        setRegionalDemand(demandData);
        setSupplierIntelligence(supplierData);

        // Mock pricing suggestions for now
        const fetchedPricingSuggestions = [
          {
            product_name: "Amoxicillin 250mg",
            current_price: 15.99,
            market_average: 18.50,
            optimal_range: [17.99, 19.99]
          },
          {
            product_name: "Paracetamol 500mg", 
            current_price: 8.99,
            market_average: 7.50,
            optimal_range: [6.99, 8.49]
          }
        ];
        setPricingSuggestions(fetchedPricingSuggestions);

      } catch (err) {
        console.error("Failed to load AI insights:", err);
        setError("Failed to load AI insights. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    loadInsights();
  }, [session?.pharmacyId, isAuthLoading]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <Loader2 className="h-12 w-12 text-emerald-500 animate-spin" />
        <p className="mt-4 text-lg text-muted-foreground">Loading AI Insights...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 text-red-600">
        <AlertCircle className="h-12 w-12 mb-4" />
        <p className="text-lg font-semibold">{error}</p>
        <Button onClick={() => window.location.reload()} className="mt-4">Retry</Button>
      </div>
    );
  }

  return (
    <DashboardLayout
      title="AI Insights"
      subtitle="Pharmacy Intelligence Dashboard"
      navItems={[]}
      userName={session?.displayName}
      userRole={session?.role}
    >
      <div className="p-4 space-y-6">
        <h1 className="text-3xl font-bold text-foreground">AI Insights Dashboard</h1>

        {/* AI Insights Overview */}
        <section>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" /> AI Insights Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Stock Alerts */}
              <div className="space-y-2">
                <h3 className="font-semibold text-lg">Stock Alerts</h3>
                {stockAlerts.length > 0 ? (
                  stockAlerts.map((alert, index) => {
                    const isCritical = alert.priority === "high";
                    const parts = alert.message.split(" - ");
                    const productName = parts[0];
                    const status = parts.length > 1 ? parts[1] : "";

                    return (
                      <div key={index} className={cn("flex items-center justify-between p-3 rounded-lg",
                        isCritical ? "bg-red-50 border border-red-200 text-red-700" :
                        "bg-amber-50 border border-amber-200 text-amber-700"
                      )}>
                        <div className="flex items-center gap-2">
                          {isCritical ? <XCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
                          <div>
                            <p className="text-sm font-medium">{productName}</p>
                            <p className="text-xs text-muted-foreground">{status}</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" className="text-xs">{alert.action}</Button>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground">No critical stock alerts.</p>
                )}
              </div>

              {/* Regional Demand Trends */}
              <div className="space-y-2">
                <h3 className="font-semibold text-lg">Regional Demand Trends</h3>
                {regionalDemand ? (
                  <>
                    {/* Static heatmap visualization to avoid Leaflet initialization issues */}
                    <div className="relative h-64 w-full bg-gradient-to-br from-blue-50 to-green-50 rounded-lg overflow-hidden border border-gray-200">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center">
                          <div className="grid grid-cols-3 gap-2 mb-4">
                            {regionalDemand.hotspots.slice(0, 9).map((hotspot: any, index: number) => (
                              <div
                                key={index}
                                className={`w-12 h-12 rounded-full opacity-60 ${
                                  hotspot.intensity > 0.7 
                                    ? 'bg-red-500' 
                                    : hotspot.intensity > 0.4 
                                    ? 'bg-orange-500' 
                                    : 'bg-yellow-500'
                                }`}
                                title={`${hotspot.product_name || 'Hotspot'}: ${(hotspot.intensity * 100).toFixed(0)}%`}
                              />
                            ))}
                          </div>
                          <div className="text-sm font-medium text-gray-700 mb-2">
                            Regional Demand Heatmap
                          </div>
                          <div className="text-xs text-gray-500">
                            {regionalDemand.region} • {regionalDemand.growthRate} growth
                          </div>
                        </div>
                      </div>
                      {/* Legend */}
                      <div className="absolute top-2 right-2 bg-white/90 rounded p-2 text-xs">
                        <div className="flex items-center gap-1 mb-1">
                          <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                          <span>High Demand</span>
                        </div>
                        <div className="flex items-center gap-1 mb-1">
                          <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                          <span>Medium Demand</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                          <span>Low Demand</span>
                        </div>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 mt-2">
                      <p className="text-sm">Demand in {regionalDemand.region} is up <span className="font-bold">{regionalDemand.growthRate}</span> for <span className="font-bold">{regionalDemand.topCategories.join(", ")}</span>.</p>
                      <Button variant="ghost" size="sm" className="text-xs mt-2">View Full Analytics <ChevronRight className="h-3 w-3 ml-1" /></Button>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">No regional demand data available.</p>
                )}
              </div>

              {/* Pricing Opportunities */}
              <div className="space-y-2">
                <h3 className="font-semibold text-lg">Pricing Opportunities</h3>
                {pricingSuggestions.length > 0 ? (
                  pricingSuggestions.map((suggestion, index) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-green-50 border border-green-200 text-green-700">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5" />
                        <div>
                          <p className="text-sm font-medium">{suggestion.product_name}</p>
                          <p className="text-xs text-muted-foreground">Current: ${suggestion.current_price.toFixed(2)} - Market Avg: ${suggestion.market_average.toFixed(2)}</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" className="text-xs">Adjust to ${suggestion.optimal_range[0].toFixed(2)} - ${suggestion.optimal_range[1].toFixed(2)}</Button>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No pricing opportunities.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Inventory Management */}
        <section>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" /> Inventory Management
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <h3 className="font-semibold text-lg">Inventory Forecast</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-muted-foreground">
                  <thead className="text-xs text-foreground uppercase bg-muted/50">
                    <tr>
                      <th scope="col" className="px-4 py-2">Product</th>
                      <th scope="col" className="px-4 py-2">Current Stock</th>
                      <th scope="col" className="px-4 py-2">Days Left</th>
                      <th scope="col" className="px-4 py-2">Risk</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productForecasts.length > 0 ? (
                      productForecasts.map((forecast) => (
                        <tr key={forecast.productId} className="bg-card border-b last:border-0">
                          <td className="px-4 py-2 font-medium text-foreground">{forecast.productName}</td>
                          <td className="px-4 py-2">{forecast.currentStock} units</td>
                          <td className="px-4 py-2">{forecast.daysRemaining}</td>
                          <td className="px-4 py-2">
                            <Badge variant="outline" className={cn(
                              forecast.riskLevel === "high" && "bg-red-100 text-red-700",
                              forecast.riskLevel === "medium" && "bg-amber-100 text-amber-700",
                              forecast.riskLevel === "low" && "bg-green-100 text-green-700"
                            )}>
                              {forecast.riskLevel}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-4 py-2 text-center">No product forecasts available.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </DashboardLayout>
  );
}
