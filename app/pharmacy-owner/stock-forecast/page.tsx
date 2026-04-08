"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircle, Loader2, RefreshCw, Search, TrendingUp, Package, CalendarClock, CheckCircle2, Brain } from "lucide-react";
import {
  fetchAIInsights,
  fetchAllProductForecasts,
  fetchPharmacyDashboardStats,
  fetchRegionalDemand,
  type AIInsight,
  type DashboardStats,
  type ProductForecast,
  type RegionalDemand,
} from "@/lib/analytics-api";
import { formatTZS } from "@/lib/utils";

type RiskFilter = "all" | "high" | "low";

function riskBadgeClass(risk: string) {
  return risk === "high"
    ? "bg-red-100 text-red-800 border-red-200"
    : "bg-emerald-100 text-emerald-800 border-emerald-200";
}

export default function StockForecastPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forecasts, setForecasts] = useState<ProductForecast[]>([]);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [regionalDemand, setRegionalDemand] = useState<RegionalDemand | null>(null);
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("all");

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [forecastRows, insightRows, statsRow, demandRow] = await Promise.all([
        fetchAllProductForecasts().catch(() => []),
        fetchAIInsights().catch(() => []),
        fetchPharmacyDashboardStats().catch(() => null),
        fetchRegionalDemand().catch(() => null),
      ]);
      setForecasts(forecastRows);
      setInsights(insightRows);
      setStats(statsRow);
      setRegionalDemand(demandRow);
    } catch {
      setError("Could not load stock forecasting data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredForecasts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return forecasts.filter((f) => {
      const matchesSearch =
        !q ||
        f.productName.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.productId.toLowerCase().includes(q);
      const matchesRisk = riskFilter === "all" || f.riskLevel === riskFilter;
      return matchesSearch && matchesRisk;
    });
  }, [forecasts, search, riskFilter]);

  const decisionSummary = useMemo(() => {
    const highRisk = forecasts.filter((f) => f.riskLevel === "high");
    const urgent = highRisk.filter((f) => f.daysRemaining <= 7);
    const mediumWindow = highRisk.filter((f) => f.daysRemaining > 7 && f.daysRemaining <= 21);
    return {
      highRiskCount: highRisk.length,
      urgentCount: urgent.length,
      mediumWindowCount: mediumWindow.length,
      lowStockNow: stats?.low_stock_count ?? 0,
    };
  }, [forecasts, stats]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading stock forecast dashboard...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Card className="p-6 border-red-200 bg-red-50">
          <div className="flex items-center gap-2 text-red-700">
            <AlertCircle className="h-5 w-5" />
            <p className="font-semibold">{error}</p>
          </div>
          <Button className="mt-4" onClick={() => void loadData()}>
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Stock Forecasting Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            AI-assisted demand planning to help you reorder earlier, reduce stockouts, and make better weekly decisions.
          </p>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => void loadData()}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">High-Risk Products</p>
          <p className="mt-2 text-2xl font-bold text-red-700">{decisionSummary.highRiskCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Urgent ({`<=`} 7 days)</p>
          <p className="mt-2 text-2xl font-bold text-amber-700">{decisionSummary.urgentCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Low Stock (Current)</p>
          <p className="mt-2 text-2xl font-bold">{decisionSummary.lowStockNow}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Today Sales</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{formatTZS(stats?.today_sales ?? 0)}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold">Decision Support (Owner Focus)</h2>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
              <span className="font-semibold">Immediate action:</span> Place orders now for products with risk `high` and `days remaining {"<="} 7`.
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-800">
              <span className="font-semibold">This week:</span> Prepare purchase plan for high-risk products with `8-21` days remaining.
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-800">
              <span className="font-semibold">Optimization:</span> Use regional demand and AI insights below to prioritize fast-moving categories first.
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold">Regional Signal</h2>
          </div>
          <div className="mt-3 space-y-2 text-sm">
            <p><span className="font-semibold">Region:</span> {regionalDemand?.region ?? "N/A"}</p>
            <p><span className="font-semibold">Demand Index:</span> {regionalDemand?.demandIndex ?? 0}</p>
            <p><span className="font-semibold">Growth:</span> {regionalDemand?.growthRate ?? "N/A"}</p>
            <div className="pt-2">
              <p className="mb-1 font-semibold">Top Categories</p>
              <div className="flex flex-wrap gap-1">
                {(regionalDemand?.topCategories ?? []).slice(0, 4).map((c) => (
                  <Badge key={c} variant="outline">{c}</Badge>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Product Forecast Table</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product/category/id"
                className="pl-9"
              />
            </div>
            <Select value={riskFilter} onValueChange={(v) => setRiskFilter(v as RiskFilter)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Risks</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="text-right">Avg Velocity</TableHead>
              <TableHead className="text-right">Days Left</TableHead>
              <TableHead>Predicted Out Date</TableHead>
              <TableHead>Risk</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredForecasts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  No forecasts available for this filter.
                </TableCell>
              </TableRow>
            ) : (
              filteredForecasts.map((f) => (
                <TableRow key={f.productId}>
                  <TableCell className="font-medium">{f.productName}</TableCell>
                  <TableCell>{f.category}</TableCell>
                  <TableCell className="text-right">{f.currentStock}</TableCell>
                  <TableCell className="text-right">{f.avgVelocity.toFixed(1)}</TableCell>
                  <TableCell className="text-right">{f.daysRemaining}</TableCell>
                  <TableCell>{f.predictedOutDate}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={riskBadgeClass(f.riskLevel)}>
                      {f.riskLevel}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-semibold">AI Insights</h2>
          </div>
          <div className="mt-3 space-y-2">
            {(insights || []).slice(0, 6).map((ins, idx) => (
              <div key={idx} className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{ins.message}</p>
                  <Badge variant="outline" className={ins.priority === "high" ? "text-red-700 border-red-200" : "text-amber-700 border-amber-200"}>
                    {ins.priority}
                  </Badge>
                </div>
                {ins.action ? <p className="mt-1 text-xs text-muted-foreground">Action: {ins.action}</p> : null}
              </div>
            ))}
            {(insights || []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No AI insight messages returned yet.</p>
            ) : null}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold">Development Steps (Execution Plan)</h2>
          </div>
          <div className="mt-3 space-y-3 text-sm">
            <div className="flex gap-2 rounded-lg border border-slate-200 p-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
              <p><span className="font-semibold">Daily:</span> Review urgent ({`<=`} 7 days) products and place supplier orders before noon.</p>
            </div>
            <div className="flex gap-2 rounded-lg border border-slate-200 p-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
              <p><span className="font-semibold">Weekly:</span> Compare AI forecast with actual sales and adjust reorder threshold by category.</p>
            </div>
            <div className="flex gap-2 rounded-lg border border-slate-200 p-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
              <p><span className="font-semibold">Process:</span> Assign one staff owner for replenishment and track fill-rate KPI.</p>
            </div>
            <div className="flex gap-2 rounded-lg border border-slate-200 p-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
              <p><span className="font-semibold">Product strategy:</span> Increase depth for top-demand categories from regional signals.</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

