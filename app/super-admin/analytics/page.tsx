"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  Building2,
  Users,
  DollarSign,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Globe,
  Loader2,
  Brain,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { fetchPlatformStats, type PlatformStats } from "@/lib/platform-api";
import { formatTZS } from "@/lib/mock-data";
import { toast } from "sonner";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function SuperAdminAnalyticsPage() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await fetchPlatformStats();
      setStats(data);
    } catch (err) {
      toast.error("Failed to load platform analytics");
    } finally {
      setLoading(false);
    }
  };

  // Data from backend or fallback to mock if empty
  const growthData = stats?.growth_data?.length ? stats.growth_data : [
    { name: "Jan", revenue: 0 },
    { name: "Feb", revenue: 0 },
    { name: "Mar", revenue: 0 },
    { name: "Apr", revenue: 0 },
    { name: "May", revenue: 0 },
    { name: "Jun", revenue: 0 },
  ];

  const categoryData = stats?.category_data?.length ? stats.category_data : [
    { name: "No Data", value: 100 },
  ];

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto" />
          <p className="text-muted-foreground mt-4 font-medium">Analyzing platform data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <Globe className="h-8 w-8 text-blue-600" />
            Global Platform Analytics
          </h1>
          <p className="text-muted-foreground mt-1">
            Real-time insights across all {stats?.total_pharmacies} pharmacy tenants.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadStats}>
            <Activity className="h-4 w-4 mr-2" />
            Refresh Data
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <TrendingUp className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-6 border-l-4 border-l-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Gross Revenue</p>
              <p className="text-2xl font-bold text-blue-900 mt-1">
                {formatTZS(stats?.total_revenue || 0)}
              </p>
              <div className="flex items-center mt-2 text-emerald-600 text-xs font-bold">
                <ArrowUpRight className="h-3 w-3 mr-1" />
                +14.2% from last month
              </div>
            </div>
            <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
              <DollarSign className="h-6 w-6" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Sales</p>
              <p className="text-2xl font-bold text-emerald-900 mt-1">
                {stats?.total_sales.toLocaleString()}
              </p>
              <div className="flex items-center mt-2 text-emerald-600 text-xs font-bold">
                <ArrowUpRight className="h-3 w-3 mr-1" />
                +8.5% from last week
              </div>
            </div>
            <div className="p-3 bg-emerald-100 rounded-xl text-emerald-600">
              <Activity className="h-6 w-6" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-l-4 border-l-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Active Tenants</p>
              <p className="text-2xl font-bold text-purple-900 mt-1">
                {stats?.active_pharmacies} / {stats?.total_pharmacies}
              </p>
              <div className="flex items-center mt-2 text-blue-600 text-xs font-bold">
                <Building2 className="h-3 w-3 mr-1" />
                92% platform uptime
              </div>
            </div>
            <div className="p-3 bg-purple-100 rounded-xl text-purple-600">
              <Building2 className="h-6 w-6" />
            </div>
          </div>
        </Card>

        <Card className="p-6 border-l-4 border-l-orange-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Rx Orders</p>
              <p className="text-2xl font-bold text-orange-900 mt-1">
                {stats?.total_rx_orders.toLocaleString()}
              </p>
              <div className="flex items-center mt-2 text-orange-600 text-xs font-bold">
                <TrendingUp className="h-3 w-3 mr-1" />
                AI accuracy: 98.4%
              </div>
            </div>
            <div className="p-3 bg-orange-100 rounded-xl text-orange-600">
              <Brain className="h-6 w-6" />
            </div>
          </div>
        </Card>
      </div>

      {/* Intelligence Hub Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 hover:shadow-lg transition-shadow border-t-4 border-t-blue-600">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
              <Brain className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Insights Hub</h3>
              <p className="text-xs text-muted-foreground">AI Recommendations</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Proactive AI-driven signals and tenant optimization suggestions.
          </p>
          <Button asChild className="w-full bg-blue-600 hover:bg-blue-700">
            <a href="/super-admin/intelligence/insights">
              Open Hub
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
          </Button>
        </Card>

        <Card className="p-6 hover:shadow-lg transition-shadow border-t-4 border-t-emerald-600">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-emerald-100 rounded-xl text-emerald-600">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Demand Trends</h3>
              <p className="text-xs text-muted-foreground">Market Analysis</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Regional GIS hotspots and high-growth product category tracking.
          </p>
          <Button asChild variant="outline" className="w-full border-emerald-600 text-emerald-600 hover:bg-emerald-50">
            <a href="/super-admin/intelligence/demand-trends">
              View Trends
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
          </Button>
        </Card>

        <Card className="p-6 hover:shadow-lg transition-shadow border-t-4 border-t-purple-600">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-purple-100 rounded-xl text-purple-600">
              <DollarSign className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Pricing Analytics</h3>
              <p className="text-xs text-muted-foreground">Global Intelligence</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Competitive pricing analysis across all tenants and market averages.
          </p>
          <Button asChild variant="outline" className="w-full border-purple-600 text-purple-600 hover:bg-purple-50">
            <a href="/super-admin/intelligence/pricing-analytics">
              Analyze Pricing
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
          </Button>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Growth Chart */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg text-foreground">Revenue Growth (6 Months)</h3>
            <Badge variant="outline" className="bg-blue-50 text-blue-700">Platform-Wide</Badge>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#fff", borderRadius: "8px", border: "1px solid #e2e8f0", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Product Mix Chart */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg text-foreground">Global Product Mix</h3>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Sparkles className="h-3 w-3 text-blue-500" />
              AI Categorization
            </div>
          </div>
          <div className="h-[300px] flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {categoryData.map((c, i) => (
                <div key={c.name} className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                  <span className="text-xs font-medium text-muted-foreground">{c.name}</span>
                  <span className="text-xs font-bold text-foreground ml-auto">{c.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
