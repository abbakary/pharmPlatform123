"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, PieChart, Pie, Cell } from "recharts";
import { formatShortTZS, categoryStats, monthlyRevenueData, platformStats } from "@/lib/mock-data";
import { Brain, TrendingUp, TrendingDown, RefreshCw, Sparkles, Loader2, Map as MapIcon } from "lucide-react";
import { fetchAIInsights, fetchRegionalDemand, fetchAllProductForecasts, type AIInsight, type RegionalDemand, type ProductForecast } from "@/lib/analytics-api";

export default function AnalyticsPage() {
  const [range, setRange] = useState<"month" | "week">("month");
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [regionalDemand, setRegionalDemand] = useState<RegionalDemand | null>(null);
  const [forecasts, setForecasts] = useState<ProductForecast[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ins, reg, fore] = await Promise.all([
        fetchAIInsights(),
        fetchRegionalDemand(),
        fetchAllProductForecasts()
      ]);
      setInsights(ins);
      setRegionalDemand(reg);
      setForecasts(fore);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const growth = useMemo(() => {
    // Use monthly revenue as base and switch labels depending on range.
    const base = monthlyRevenueData;
    if (range === "week") {
      return base.map((x) => ({ label: x.month, value: x.revenue / 1_000_000 }));
    }
    return base.map((x) => ({ label: x.month, value: x.revenue / 1_000_000 }));
  }, [range]);

  const totalRevenue = platformStats.monthlyRevenue;
  const lowStock = platformStats.lowStockProducts;
  const expiring = platformStats.expiringProducts;

  const categoryPie = useMemo(() => {
    return categoryStats.map((c) => ({
      name: c.category,
      value: c.percentage,
    }));
  }, []);

  const COLORS = ["#10b981", "#3b82f6", "#8b5cf6", "#06b6d4"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Analytics</h1>
          <p className="mt-2 text-muted-foreground">Business insights and performance trends for Florisse.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button type="button" size="sm" variant={range === "week" ? "default" : "outline"} onClick={() => setRange("week")}>
            This Week
          </Button>
          <Button type="button" size="sm" variant={range === "month" ? "default" : "outline"} onClick={() => setRange("month")}>
            This Month
          </Button>
          <Button type="button" size="sm" variant="outline" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Monthly Revenue</p>
          <p className="text-3xl font-bold mt-2">{formatShortTZS(totalRevenue)}</p>
          <p className="text-xs text-emerald-600 mt-1">+12% vs last period</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Low Stock Alerts</p>
          <p className="text-3xl font-bold mt-2 text-yellow-700">{lowStock}</p>
          <p className="text-xs text-muted-foreground mt-1">Products need attention</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Expiring Soon</p>
          <p className="text-3xl font-bold mt-2 text-blue-700">{expiring}</p>
          <p className="text-xs text-muted-foreground mt-1">Within next 60 days</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">AI Insight Score</p>
          <p className="text-3xl font-bold mt-2">92</p>
          <p className="text-xs text-emerald-600 mt-1">High confidence</p>
        </Card>
      </div>

      {/* Detailed Demand Forecasting Table */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-foreground">Demand Forecasting & Inventory Intelligence</h2>
            <p className="text-sm text-muted-foreground mt-1">
              ML-driven predictions for product demand and stock longevity.
            </p>
          </div>
          <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50">
            <Sparkles className="h-3 w-3 mr-1" />
            XGBoost Active
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border">
                <th className="py-3 px-4 text-sm font-semibold text-muted-foreground">Product</th>
                <th className="py-3 px-4 text-sm font-semibold text-muted-foreground">Category</th>
                <th className="py-3 px-4 text-sm font-semibold text-muted-foreground">Velocity (units/day)</th>
                <th className="py-3 px-4 text-sm font-semibold text-muted-foreground">Predicted Out</th>
                <th className="py-3 px-4 text-sm font-semibold text-muted-foreground">Risk</th>
                <th className="py-3 px-4 text-sm font-semibold text-muted-foreground">Model</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3].map(i => (
                  <tr key={i} className="border-b border-border animate-pulse">
                    <td colSpan={6} className="py-4 px-4 h-12 bg-muted/20"></td>
                  </tr>
                ))
              ) : forecasts.length > 0 ? (
                forecasts.map((f) => (
                  <tr key={f.productId} className="border-b border-border hover:bg-muted/10 transition-colors">
                    <td className="py-4 px-4">
                      <p className="font-medium text-sm text-foreground">{f.productName}</p>
                      <p className="text-[10px] text-muted-foreground">ID: {f.productId.slice(0, 8)}</p>
                    </td>
                    <td className="py-4 px-4 capitalize">
                      <Badge variant="secondary" className="text-[10px] font-normal">
                        {f.category.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-3 w-3 text-emerald-500" />
                        <span className="text-sm font-bold">{f.avgVelocity}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <p className="text-sm font-medium">{f.predictedOutDate}</p>
                      <p className="text-[10px] text-muted-foreground">{f.daysRemaining} days left</p>
                    </td>
                    <td className="py-4 px-4">
                      <Badge className={f.riskLevel === 'high' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}>
                        {f.riskLevel.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-[10px] font-mono text-muted-foreground">{f.modelType}</span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted-foreground italic">
                    No forecasting data available. Start making sales to train the model.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-foreground">Revenue Trend</h2>
              <p className="text-sm text-muted-foreground mt-1">{range === "week" ? "Daily pattern preview" : "Monthly performance"}</p>
            </div>
            <Badge className="bg-emerald-100 text-emerald-800 gap-2 flex items-center">
              <TrendingUp className="h-4 w-4" />
              Growing
            </Badge>
          </div>
          <div className="h-80 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2} name="Revenue (M TZS)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-bold text-foreground">Sales by Category</h2>
          <p className="text-sm text-muted-foreground mt-1">Share of products based on category weights.</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryPie}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  labelLine={false}
                >
                  {categoryPie.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-foreground">GIS Location Intelligence</h2>
              <p className="text-sm text-muted-foreground mt-1">Regional demand hotspots and trend clusters.</p>
            </div>
            {regionalDemand && (
              <Badge className="bg-blue-100 text-blue-800 gap-2">
                <MapIcon className="h-3 w-3" />
                {regionalDemand.region}
              </Badge>
            )}
          </div>
          {loading ? (
            <div className="h-64 bg-muted/30 rounded-lg flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
            </div>
          ) : regionalDemand ? (
            <div className="space-y-4">
              <div className="h-64 bg-emerald-50/50 rounded-xl border-2 border-dashed border-emerald-200 flex flex-col items-center justify-center p-6 text-center">
                <MapIcon className="h-12 w-12 text-emerald-200 mb-2" />
                <p className="text-sm font-medium text-emerald-800">GIS Heatmap Visualization</p>
                <p className="text-xs text-emerald-600 mt-1 max-w-xs">
                  {regionalDemand.hotspots.length} high-intensity demand clusters detected in {regionalDemand.region}.
                </p>
                <div className="mt-4 flex gap-4">
                  <div className="text-center">
                    <p className="text-lg font-bold text-emerald-700">{regionalDemand.demandIndex * 100}%</p>
                    <p className="text-[10px] text-muted-foreground uppercase">Demand Index</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-emerald-700">{regionalDemand.growthRate}</p>
                    <p className="text-[10px] text-muted-foreground uppercase">Growth Rate</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {regionalDemand.topCategories.map(cat => (
                  <div key={cat} className="p-3 rounded-lg bg-card border border-border flex items-center justify-between">
                    <span className="text-xs font-medium capitalize">{cat}</span>
                    <Badge variant="outline" className="text-[10px] border-emerald-200 text-emerald-700">Trending</Badge>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-64 bg-muted/10 rounded-lg flex items-center justify-center">
              <p className="text-sm text-muted-foreground">No regional data available.</p>
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-foreground">AI Insights</h2>
          </div>
          <div className="space-y-3">
            {loading ? (
              [1, 2, 3].map(i => (
                <div key={i} className="h-24 bg-muted/30 animate-pulse rounded-lg" />
              ))
            ) : insights.length > 0 ? (
              insights.map((ins, idx) => (
                <div key={idx} className="rounded-lg border border-border bg-muted/30 p-3">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-emerald-600" />
                    <p className="font-medium text-sm">{ins.type === 'stock_alert' ? 'Inventory Risk' : 'Market Trend'}</p>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{ins.message}</p>
                  {ins.action && (
                    <div className="mt-3">
                      <Button type="button" variant="outline" size="sm" className="h-7 text-[10px] gap-2">
                        {ins.action}
                        <TrendingUp className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-10">AI Agent is analyzing your data...</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
