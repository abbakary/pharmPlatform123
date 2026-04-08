"use client";

import { useState, useEffect, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { Star, RefreshCw, Loader2 } from "lucide-react";
import { fetchCustomerAnalytics, type CustomerAnalytics } from "@/lib/customer-api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function CustomersAnalyticsPage() {
  const [data, setData] = useState<CustomerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const res = await fetchCustomerAnalytics();
      setData(res);
    } catch (err) {
      toast.error("Failed to load customer analytics");
    } finally {
      setLoading(false);
    }
  };

  const segments = useMemo(() => data?.segments || [], [data]);
  const COLORS = ["#10b981", "#3b82f6", "#8b5cf6"];

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Customers Analytics</h1>
          <p className="mt-2 text-muted-foreground">AI-driven behavior and loyalty trends.</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={loadAnalytics}>
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Total Customers</p>
          <p className="text-3xl font-bold mt-2">{data?.total_customers}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Active Customers</p>
          <p className="text-3xl font-bold mt-2 text-emerald-700">{data?.active_customers}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">VIP Customers</p>
          <p className="text-3xl font-bold mt-2 text-purple-700">{data?.vip_customers}</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-foreground">Customer Segments</h2>
            <Badge className="bg-emerald-100 text-emerald-800 flex items-center gap-2">
              <Star className="h-4 w-4" />
              Loyalty view
            </Badge>
          </div>
          <div className="mt-4 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={segments} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={110} labelLine={false}>
                  {segments.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-bold text-foreground">Recent Customer Activity</h2>
          <p className="text-sm text-muted-foreground mt-1">Top customers by orders.</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={(data?.top_customers || []).map((c) => ({ 
                  name: c.name.split(" ")[0], 
                  orders: c.orders 
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={false} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="orders" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}

