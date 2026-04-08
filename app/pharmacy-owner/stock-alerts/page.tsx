"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Search, MoreHorizontal, ArrowRight, Eye, Package, Loader2, Sparkles, TrendingUp, Clock, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { fetchInventory } from "@/lib/inventory-api";
import { fetchAllProductForecasts, type ProductForecast } from "@/lib/analytics-api";
import { formatTZS } from "@/lib/utils";
import type { Product } from "@/lib/mock-data";
import { useEffect } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface StockAlert {
  id: string;
  productId: string;
  productName: string;
  type: "low_stock" | "out_of_stock" | "expiring_soon";
  severity: "critical" | "warning";
  message: string;
}

export default function StockAlertsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [forecasts, setForecasts] = useState<ProductForecast[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<StockAlert | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [inv, fore] = await Promise.all([
        fetchInventory(),
        fetchAllProductForecasts()
      ]);
      setProducts(inv);
      setForecasts(fore);
    } catch (err) {
      toast.error("Failed to load stock alerts");
    } finally {
      setLoading(false);
    }
  };

  const alerts = useMemo(() => {
    const list: StockAlert[] = [];
    products.forEach(p => {
      const forecast = forecasts.find(f => f.productId === p.id);
      
      if (p.stock === 0) {
        list.push({
          id: `out-${p.id}`,
          productId: p.id,
          productName: p.name,
          type: "out_of_stock",
          severity: "critical",
          message: "Product is completely out of stock."
        });
      } else if (p.stock < 10 || (forecast && forecast.riskLevel === "high")) {
        list.push({
          id: `low-${p.id}`,
          productId: p.id,
          productName: p.name,
          type: "low_stock",
          severity: forecast?.riskLevel === "high" ? "critical" : "warning",
          message: forecast?.riskLevel === "high" 
            ? `High velocity detected. Predicted out by ${forecast.predictedOutDate}.`
            : "Stock level is below threshold (10 units)."
        });
      }
    });
    return list;
  }, [products, forecasts]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return alerts.filter((a) => {
      if (!query) return true;
      return a.productName.toLowerCase().includes(query) || a.message.toLowerCase().includes(query);
    });
  }, [alerts, q]);

  const stats = useMemo(() => ({
    critical: alerts.filter(a => a.severity === "critical").length,
    warning: alerts.filter(a => a.severity === "warning").length,
    outOfStock: alerts.filter(a => a.type === "out_of_stock").length
  }), [alerts]);

  const acknowledge = (id: string) => {
    toast.success("Alert acknowledged");
  };

  const openDetails = (a: StockAlert) => {
    setSelected(a);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Stock Alerts</h1>
          <p className="mt-2 text-muted-foreground">AI-driven inventory monitoring and restock triggers.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="gap-2" onClick={loadData}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            Sync
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 border-l-4 border-l-red-500">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Critical Alerts</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{stats.critical}</p>
          <p className="text-[10px] text-red-600 font-medium mt-1 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" /> Immediate action required
          </p>
        </Card>
        <Card className="p-4 border-l-4 border-l-yellow-500">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Warning Alerts</p>
          <p className="text-2xl font-bold text-yellow-700 mt-1">{stats.warning}</p>
          <p className="text-[10px] text-yellow-600 font-medium mt-1 flex items-center gap-1">
            <Clock className="h-3 w-3" /> Monitor velocity
          </p>
        </Card>
        <Card className="p-4 border-l-4 border-l-blue-500">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Out of Stock</p>
          <p className="text-2xl font-bold text-blue-700 mt-1">{stats.outOfStock}</p>
          <p className="text-[10px] text-blue-600 font-medium mt-1">Lost revenue opportunity</p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search alerts by product..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10"
            />
          </div>
          <Badge variant="outline" className="h-9 px-3 border-emerald-200 bg-emerald-50 text-emerald-800">
            <Sparkles className="h-3 w-3 mr-2" />
            AI Predictive Restock
          </Badge>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Issue</TableHead>
                  <TableHead>Intelligence</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-32 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-emerald-500" />
                    </TableCell>
                  </TableRow>
                ) : filtered.length > 0 ? (
                  filtered.map((a) => {
                    const product = products.find(p => p.id === a.productId);
                    return (
                      <TableRow key={a.id} className="hover:bg-muted/30">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
                              <Package className="h-5 w-5 text-muted-foreground" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold">{a.productName}</p>
                              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{product?.category.replace('_', ' ')}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn(
                            "font-bold text-[10px]",
                            a.severity === "critical" ? "bg-red-50 text-red-700 border-red-200" : "bg-yellow-50 text-yellow-700 border-yellow-200"
                          )}>
                            {a.type.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate italic">
                          {a.message}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem className="cursor-pointer gap-2" onClick={() => openDetails(a)}>
                                <Eye className="h-4 w-4" />
                                <span>Detailed Analysis</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem className="cursor-pointer gap-2 text-emerald-600 font-bold" onClick={() => window.location.href='/pharmacy-owner/suppliers'}>
                                <TrendingUp className="h-4 w-4" />
                                <span>Order from Supplier</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem className="cursor-pointer gap-2" onClick={() => acknowledge(a.id)}>
                                <CheckCircle2 className="h-4 w-4" />
                                <span>Acknowledge</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="py-20 text-center text-muted-foreground">
                      <CheckCircle2 className="h-10 w-10 mx-auto opacity-10 mb-4 text-emerald-500" />
                      <p className="font-medium">All products are within safe thresholds.</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </div>

        <div className="lg:col-span-1 space-y-6">
          <Card className="p-6">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              Restock Optimization
            </h3>
            <p className="text-xs text-muted-foreground mt-1">AI suggestions based on platform velocity.</p>
            <div className="mt-4 space-y-3">
              <div className="p-3 rounded-lg border border-border bg-muted/30">
                <p className="text-xs font-bold text-foreground">Bulk Discount Window</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Ordering 5+ critical items together from Shelys can save 12% in shipping.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-muted/30">
                <p className="text-xs font-bold text-foreground">Next-Day Eligibility</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Beta Healthcare has 4 of your low-stock items available for immediate Dar restock.
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-bold text-foreground">Quick Navigation</h3>
            <div className="mt-4 grid grid-cols-1 gap-2">
              <Button type="button" variant="outline" onClick={() => (window.location.href = "/pharmacy-owner/inventory")} className="justify-start gap-2 h-9 text-xs">
                <Package className="h-3 w-3" />
                Inventory Master
              </Button>
              <Button type="button" variant="outline" onClick={() => (window.location.href = "/pharmacy-owner/suppliers")} className="justify-start gap-2 h-9 text-xs">
                <TrendingUp className="h-3 w-3" />
                Procurement
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Stock Intelligence Analysis</DialogTitle>
            <DialogDescription>AI-driven root cause and recommendation.</DialogDescription>
          </DialogHeader>

          {selected ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-bold text-foreground">{selected.productName}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Product ID: {selected.productId}</p>
                  </div>
                  <Badge variant="outline" className={cn(
                    "font-bold",
                    selected.severity === "critical" ? "bg-red-50 text-red-700 border-red-200" : "bg-yellow-50 text-yellow-700 border-yellow-200"
                  )}>
                    {selected.severity.toUpperCase()}
                  </Badge>
                </div>
                <div className="mt-4 p-3 rounded bg-background border border-border">
                  <p className="text-xs text-foreground italic">"{selected.message}"</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-border bg-emerald-50/30">
                  <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-widest">Platform Average</p>
                  <p className="text-lg font-bold text-emerald-900 mt-1">2.4 units/day</p>
                  <p className="text-[10px] text-emerald-700 mt-1">Market velocity</p>
                </div>
                <div className="p-4 rounded-lg border border-border bg-blue-50/30">
                  <p className="text-[10px] font-bold text-blue-800 uppercase tracking-widest">Reorder Point</p>
                  <p className="text-lg font-bold text-blue-900 mt-1">15 units</p>
                  <p className="text-[10px] text-blue-700 mt-1">Suggested threshold</p>
                </div>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                  <Sparkles className="h-4 w-4" /> AI Recommendation
                </p>
                <p className="text-xs text-emerald-800 mt-2 leading-relaxed">
                  {selected.type === "out_of_stock" 
                    ? "Immediate restock required. You are currently losing approximately 12,000 TZS in daily revenue for this SKU." 
                    : "Based on 7-day velocity, we suggest ordering at least 50 units today to maintain 21 days of safety stock."}
                </p>
              </div>
            </div>
          ) : null}
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="flex-1">
              Close
            </Button>
            <Button onClick={() => window.location.href='/pharmacy-owner/suppliers'} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
              Restock Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
