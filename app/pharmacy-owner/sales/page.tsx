"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  FileText, 
  RefreshCw, 
  TrendingUp, 
  ShoppingCart, 
  Users, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight, 
  Activity, 
  PieChart, 
  Calendar, 
  Download, 
  RefreshCcw, 
  Sparkles,
  Clock
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import { 
  dailySalesData, 
  salesData, 
  formatTZS, 
  topSellingProducts, 
  products, 
  categoryStats as categoryPerformance 
} from "@/lib/mock-data";

const inventoryValue = 1500000;
import { cn } from "@/lib/utils";

type SaleRow = (typeof salesData)[number];

function paymentBadge(method: SaleRow["paymentMethod"]) {
  switch (method) {
    case "mpesa":
      return "bg-emerald-100 text-emerald-800";
    case "tigopesa":
      return "bg-blue-100 text-blue-800";
    case "ligopesa":
      return "bg-purple-100 text-purple-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function statusBadge(status: SaleRow["status"]) {
  switch (status) {
    case "completed":
      return "bg-emerald-100 text-emerald-800";
    case "pending":
      return "bg-yellow-100 text-yellow-800";
    case "refunded":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function buildInvoiceItems(sale: SaleRow) {
  const picks = topSellingProducts.slice(0, 3).map((t) => {
    const p = products.find((x) => x.name.toLowerCase().includes(t.name.toLowerCase().split(" ")[0].toLowerCase()));
    return {
      name: t.name,
      qty: 1,
      lineTotal: t.revenue / 3,
      unit: (p?.price ?? Math.round(t.revenue / 3)) as number,
    };
  });

  // Scale quantities using items count
  const totalItems = sale.items;
  let remaining = totalItems;
  return picks.map((it, idx) => {
    const qty = idx === picks.length - 1 ? remaining : Math.max(1, Math.floor(totalItems / picks.length));
    remaining = remaining - qty;
    const lineTotal = qty * it.unit;
    return { ...it, qty, lineTotal };
  });
}

export default function SalesPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | SaleRow["status"]>("all");
  const [selected, setSelected] = useState<SaleRow | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [sales, setSales] = useState<SaleRow[]>(salesData);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return sales.filter((s) => {
      const matchesQ = !query || s.id.toLowerCase().includes(query) || s.paymentMethod.toLowerCase().includes(query);
      const matchesStatus = status === "all" || s.status === status;
      return matchesQ && matchesStatus;
    });
  }, [q, sales, status]);

  const totals = useMemo(() => {
    const completed = sales.filter((s) => s.status === "completed");
    const pending = sales.filter((s) => s.status === "pending");
    const refunded = sales.filter((s) => s.status === "refunded");
    return {
      completed: completed.length,
      pending: pending.length,
      refunded: refunded.length,
      revenue: completed.reduce((sum, s) => sum + s.total, 0),
    };
  }, [sales]);

  const openInvoice = (s: SaleRow) => {
    setSelected(s);
    setInvoiceOpen(true);
  };

  const refund = (saleId: string) => {
    setSales((prev) => prev.map((s) => (s.id === saleId ? { ...s, status: "refunded" as const } : s)));
  };

  const totalRevenue = salesData.reduce((acc, curr) => acc + curr.total, 0);
  const totalOrders = salesData.length;
  const avgOrderValue = totalRevenue / totalOrders;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Sales & Revenue</h1>
          <p className="mt-2 text-muted-foreground">AI-driven financial performance and pricing intelligence.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <Calendar className="h-4 w-4" />
            Last 30 Days
          </Button>
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 border-l-4 border-l-emerald-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Revenue</p>
              <p className="text-2xl font-bold text-emerald-900 mt-1">{formatTZS(totalRevenue)}</p>
            </div>
            <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-emerald-600">
            <ArrowUpRight className="h-3 w-3" /> +12.5% from last month
          </div>
        </Card>

        <Card className="p-4 border-l-4 border-l-blue-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Orders</p>
              <p className="text-2xl font-bold text-blue-900 mt-1">{totalOrders}</p>
            </div>
            <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
              <ShoppingCart className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-blue-600">
            <ArrowUpRight className="h-3 w-3" /> +5.2% from last week
          </div>
        </Card>

        <Card className="p-4 border-l-4 border-l-purple-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Avg. Order Value</p>
              <p className="text-2xl font-bold text-purple-900 mt-1">{formatTZS(avgOrderValue)}</p>
            </div>
            <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-purple-600">
            <ArrowUpRight className="h-3 w-3" /> +2.1% improvement
          </div>
        </Card>

        <Card className="p-4 border-l-4 border-l-orange-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Inventory Value</p>
              <p className="text-2xl font-bold text-orange-900 mt-1">{formatTZS(inventoryValue)}</p>
            </div>
            <div className="p-2 bg-orange-100 rounded-lg text-orange-600">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1 text-[10px] font-bold text-orange-600">
            <Clock className="h-3 w-3" /> Real-time valuation
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-emerald-600" />
              Revenue Growth
            </h3>
            <Tabs defaultValue="daily">
              <TabsList className="h-8">
                <TabsTrigger value="daily" className="text-xs">Daily</TabsTrigger>
                <TabsTrigger value="weekly" className="text-xs">Weekly</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="h-[300px] w-full bg-muted/20 rounded-xl border-2 border-dashed border-border flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]" />
            <div className="text-center z-10">
              <TrendingUp className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-sm font-medium text-muted-foreground">Interactive Revenue Visualization</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Showing data for {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
            </div>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="p-6 border-t-4 border-t-purple-500">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-500" />
              Pricing Intelligence
            </h3>
            <div className="mt-4 space-y-3">
              <div className="p-3 rounded-lg bg-purple-50 border border-purple-100">
                <p className="text-xs font-bold text-purple-900">Margin Optimization</p>
                <p className="text-[10px] text-purple-800 mt-1">
                  Raising prices by 3% on top-selling cosmetics could increase monthly net profit by 85,000 TZS.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100">
                <p className="text-xs font-bold text-emerald-900">Promotion Success</p>
                <p className="text-[10px] text-emerald-800 mt-1">
                  Last week's "Vitamin C Bundle" increased supplement sales by 24%.
                </p>
              </div>
            </div>
            <Button variant="outline" className="w-full mt-4 h-9 text-xs gap-2">
              <TrendingUp className="h-3 w-3" />
              Adjust Pricing Strategy
            </Button>
          </Card>

          <Card className="p-6">
            <h3 className="font-bold text-foreground flex items-center gap-2 mb-4">
              <PieChart className="h-4 w-4 text-blue-600" />
              Top Categories
            </h3>
            <div className="space-y-4">
              {categoryPerformance.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-muted-foreground">{cat.name}</span>
                    <span className="font-bold">{cat.percentage}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full rounded-full",
                        cat.name === "Medicines" ? "bg-emerald-500" : 
                        cat.name === "Cosmetics" ? "bg-blue-500" : 
                        "bg-purple-500"
                      )}
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by sale id or payment method..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {(["all", "completed", "pending", "refunded"] as const).map((s) => (
              <Button
                key={s}
                type="button"
                size="sm"
                variant={status === s ? "default" : "outline"}
                onClick={() => setStatus(s)}
                className="capitalize"
              >
                {s}
              </Button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sale</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="w-10 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length > 0 ? (
                filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.id}</TableCell>
                    <TableCell>{s.date}</TableCell>
                    <TableCell>
                      <Badge className={paymentBadge(s.paymentMethod)}>{s.paymentMethod}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={statusBadge(s.status)}>{s.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold">{formatTZS(s.total)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button type="button" size="sm" variant="secondary" onClick={() => openInvoice(s)} className="gap-2">
                          <FileText className="h-4 w-4" />
                          View
                        </Button>
                        {s.status === "completed" ? (
                          <Button type="button" size="sm" variant="outline" onClick={() => refund(s.id)} className="text-red-600">
                            Refund
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    No sales found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog
        open={invoiceOpen}
        onOpenChange={(open) => {
          setInvoiceOpen(open);
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Invoice</DialogTitle>
            <DialogDescription>Preview sale totals and line items.</DialogDescription>
          </DialogHeader>

          {selected ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Sale ID</p>
                  <p className="font-semibold">{selected.id}</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Payment</p>
                  <Badge className={paymentBadge(selected.paymentMethod)}>{selected.paymentMethod}</Badge>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge className={statusBadge(selected.status)}>{selected.status}</Badge>
                </div>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="w-24 text-right">Qty</TableHead>
                    <TableHead className="w-32 text-right">Unit</TableHead>
                    <TableHead className="w-40 text-right">Line total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {buildInvoiceItems(selected).map((it) => (
                    <TableRow key={it.name}>
                      <TableCell className="font-medium">{it.name}</TableCell>
                      <TableCell className="text-right">{it.qty}</TableCell>
                      <TableCell className="text-right">{formatTZS(it.unit)}</TableCell>
                      <TableCell className="text-right">{formatTZS(it.lineTotal)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="rounded-lg border border-border bg-muted/30 p-4 flex items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-xl font-bold">{formatTZS(selected.total)}</p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
