"use client";

import { useEffect, useState } from "react";
import { 
  TrendingUp, 
  MapPin, 
  ArrowUpRight, 
  ArrowDownRight,
  ArrowRight,
  Loader2,
  RefreshCcw,
  Globe,
  PieChart as PieChartIcon,
  Activity
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fetchPlatformDemandTrends, type PlatformDemandTrends } from "@/lib/platform-api";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function DemandTrendsPage() {
  const [trends, setTrends] = useState<PlatformDemandTrends | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTrends();
  }, []);

  const loadTrends = async () => {
    try {
      setLoading(true);
      const data = await fetchPlatformDemandTrends();
      setTrends(data);
    } catch (err) {
      toast.error("Failed to load demand trends");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
      </div>
    );
  }

  const categoryData = trends?.top_categories.map((cat, idx) => ({
    name: cat.charAt(0).toUpperCase() + cat.slice(1),
    value: 100 - (idx * 15) // Mocking values for the chart based on order
  })) || [];

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <TrendingUp className="h-8 w-8 text-blue-600" />
            Platform Demand Trends
          </h1>
          <p className="text-muted-foreground mt-1">
            Regional demand analysis and high-growth category tracking.
          </p>
        </div>
        <Button variant="outline" onClick={loadTrends}>
          <RefreshCcw className="h-4 w-4 mr-2" />
          Refresh Analysis
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 border-l-4 border-l-blue-500">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Primary Region</p>
          <h2 className="text-3xl font-bold text-blue-900 mt-1">{trends?.region}</h2>
          <div className="flex items-center mt-2 text-blue-600 text-xs font-bold">
            <Globe className="h-3 w-3 mr-1" />
            National Coverage
          </div>
        </Card>

        <Card className="p-6 border-l-4 border-l-emerald-500">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Demand Index</p>
          <h2 className="text-3xl font-bold text-emerald-900 mt-1">{(trends?.demand_index || 0 * 100).toFixed(1)}%</h2>
          <div className="flex items-center mt-2 text-emerald-600 text-xs font-bold">
            <ArrowUpRight className="h-3 w-3 mr-1" />
            High Market Activity
          </div>
        </Card>

        <Card className="p-6 border-l-4 border-l-purple-500">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Growth Rate</p>
          <h2 className="text-3xl font-bold text-purple-900 mt-1">{trends?.growth_rate}</h2>
          <div className="flex items-center mt-2 text-purple-600 text-xs font-bold">
            <Activity className="h-3 w-3 mr-1" />
            Month-over-Month
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
            <PieChartIcon className="h-5 w-5 text-blue-600" />
            Top Demanded Categories
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
            <MapPin className="h-5 w-5 text-blue-600" />
            Demand Hotspots (GIS)
          </h3>
          <div className="h-[300px] bg-muted/30 rounded-xl flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]" />
            <div className="text-center z-10 p-6">
              <MapPin className="h-12 w-12 text-blue-400 mx-auto mb-4 animate-bounce" />
              <p className="font-medium text-foreground">Interactive Map Visualization</p>
              <p className="text-sm text-muted-foreground mt-1">
                Detected {trends?.hotspots.length} high-intensity demand clusters in {trends?.region}.
              </p>
              <div className="mt-6 flex justify-center gap-4">
                {trends?.hotspots.slice(0, 3).map((_, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <div className="h-3 w-3 rounded-full bg-red-500 animate-ping" />
                    <span className="text-[10px] mt-1 font-bold">Zone {i+1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="font-bold text-lg mb-4">Market Recommendations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
            <h4 className="font-bold text-blue-900 flex items-center gap-2">
              <ArrowUpRight className="h-4 w-4" />
              Inventory Optimization
            </h4>
            <p className="text-sm text-blue-800 mt-1">
              High demand detected in <b>{trends?.top_categories[0]}</b>. Recommend advising tenants to increase stock levels by 20% for the next quarter.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
            <h4 className="font-bold text-purple-900 flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Expansion Opportunity
            </h4>
            <p className="text-sm text-purple-800 mt-1">
              Unmet demand hotspots identified in regional clusters. Opportunity for new pharmacy onboarding in high-intensity zones.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
