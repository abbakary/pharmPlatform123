"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Users,
  AlertCircle,
  TrendingUp,
  CreditCard,
  FileText,
  Brain,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { fetchPlatformStats, type PlatformStats } from "@/lib/platform-api";
import { formatTZS, cn } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function SuperAdminDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<PlatformStats | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await fetchPlatformStats();
      setStats(data);
    } catch (err) {
      console.error("Failed to load dashboard stats", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout
      title="Super Admin Dashboard"
      subtitle="System Management & Intelligence Hub"
      navItems={[]}
      userRole="Super Admin"
      userName="System Admin"
      userAvatar="SA"
      hideSidebar
    >
      <div className="space-y-6">
        <h2 className="text-3xl font-bold text-foreground">Welcome Back!</h2>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Active Pharmacies</p>
                {loading || !stats ? (
                  <Loader2 className="h-6 w-6 animate-spin mt-2" />
                ) : (
                  <p className="text-3xl font-bold text-foreground mt-2">{stats.active_pharmacies}</p>
                )}
              </div>
              <Building2 className="h-12 w-12 text-emerald-500/20" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Total Users</p>
                {loading || !stats ? (
                  <Loader2 className="h-6 w-6 animate-spin mt-2" />
                ) : (
                  <p className="text-3xl font-bold text-foreground mt-2">{stats.total_users.toLocaleString()}</p>
                )}
              </div>
              <Users className="h-12 w-12 text-blue-500/20" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Total Revenue</p>
                {loading || !stats ? (
                  <Loader2 className="h-6 w-6 animate-spin mt-2" />
                ) : (
                  <p className="text-xl font-bold text-foreground mt-2">{formatTZS(stats.total_revenue)}</p>
                )}
              </div>
              <CreditCard className="h-12 w-12 text-green-500/20" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm font-medium">Transactions</p>
                {loading || !stats ? (
                  <Loader2 className="h-6 w-6 animate-spin mt-2" />
                ) : (
                  <p className="text-3xl font-bold text-foreground mt-2">{stats.total_sales.toLocaleString()}</p>
                )}
              </div>
              <TrendingUp className="h-12 w-12 text-orange-500/20" />
            </div>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="text-lg font-bold text-foreground mb-6">Revenue Growth (Last 6 Months)</h3>
            <div className="h-[300px] w-full">
              {loading || !stats ? (
                <div className="h-full w-full flex items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.growth_data}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      tickFormatter={(v) => `TSh ${v >= 1000000 ? (v/1000000).toFixed(1) + 'M' : (v/1000).toFixed(0) + 'K'}`}
                    />
                    <Tooltip 
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      formatter={(v: number) => [formatTZS(v), 'Revenue']}
                    />
                    <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-bold text-foreground mb-6">Category Distribution</h3>
            <div className="h-[300px] w-full">
              {loading || !stats ? (
                <div className="h-full w-full flex items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.category_data}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {stats.category_data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            {!loading && stats && (
              <div className="mt-4 flex flex-wrap justify-center gap-4">
                {stats.category_data.map((entry, index) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                    <span className="text-xs text-muted-foreground">{entry.name} ({entry.value}%)</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-6 lg:col-span-2">
            <h3 className="text-lg font-bold text-foreground mb-4">System Status</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                <div>
                  <p className="font-medium text-green-900">Database</p>
                  <p className="text-sm text-green-700">All systems operational</p>
                </div>
                <div className="h-3 w-3 rounded-full bg-green-500"></div>
              </div>
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                <div>
                  <p className="font-medium text-green-900">API Server</p>
                  <p className="text-sm text-green-700">Running smoothly</p>
                </div>
                <div className="h-3 w-3 rounded-full bg-green-500"></div>
              </div>
              <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <div>
                  <p className="font-medium text-yellow-900">Cache Server</p>
                  <p className="text-sm text-yellow-700">83% capacity</p>
                </div>
                <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <Button
                type="button"
                className="w-full justify-start bg-emerald-500 hover:bg-emerald-600 text-white"
                onClick={() => router.push("/super-admin/pharmacies/create")}
              >
                <Building2 className="h-4 w-4 mr-2" />
                Create Pharmacy
              </Button>
              <Button
                type="button"
                className="w-full justify-start bg-blue-500 hover:bg-blue-600 text-white"
                onClick={() => router.push("/super-admin/users")}
              >
                <Users className="h-4 w-4 mr-2" />
                Manage Users
              </Button>
              <Button
                type="button"
                className="w-full justify-start bg-purple-500 hover:bg-purple-600 text-white"
                onClick={() => router.push("/super-admin/intelligence/insights")}
              >
                <Brain className="h-4 w-4 mr-2" />
                View Intelligence
              </Button>
              <Button
                type="button"
                className="w-full justify-start bg-orange-500 hover:bg-orange-600 text-white"
                onClick={() => router.push("/super-admin/reports/sales-report")}
              >
                <FileText className="h-4 w-4 mr-2" />
                Generate Reports
              </Button>
            </div>
          </Card>
        </div>

        {/* Alerts */}
        <Card className="p-6 border-yellow-200 bg-yellow-50">
          <div className="flex gap-4">
            <AlertCircle className="h-6 w-6 text-yellow-600 shrink-0 mt-1" />
            <div>
              <h4 className="font-bold text-yellow-900">System Alert</h4>
              <p className="text-sm text-yellow-800 mt-1">3 pharmacies require license renewal within the next 30 days</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3 border-yellow-300 text-yellow-900 hover:bg-yellow-100"
                onClick={() => router.push("/super-admin/activity-logs")}
              >
                View Details
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
