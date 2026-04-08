"use client";

import { useEffect, useMemo, useState } from "react";
import { formatTZS } from "@/lib/utils";
import type { Product } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Search, 
  Package, 
  AlertTriangle, 
  RefreshCw, 
  Sparkles, 
  TrendingUp, 
  Info, 
  Loader2,
  ChevronDown,
  ChevronUp,
  Beaker,
  Calendar,
  Tag,
  Box,
  BarChart3,
  Layers,
  Filter
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isApiConfigured } from "@/lib/api-config";
import { fetchStaffProducts } from "@/lib/catalog-api";
import { fetchAllProductForecasts, type ProductForecast } from "@/lib/analytics-api";
import { getPlatformAccessToken } from "@/lib/platform-auth";
import { toast } from "sonner";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { INVENTORY_DATA } from "@/lib/inventory-data";
import { formatStockBreakdown } from "@/lib/packaging";

function daysUntil(dateStr: string) {
  if (!dateStr) return 999;
  const t = new Date(dateStr).getTime();
  const now = new Date().getTime();
  return Math.ceil((t - now) / 86400000);
}

interface EnhancedProduct extends Product {
  subcategory?: string;
  batches?: Array<{
    id: string;
    batchNo: string;
    expiryDate: string;
    quantity: number;
    buyPrice: number;
    sellPrice: number;
  }>;
  packagingLevels?: any[];
  isNew?: boolean; // Flag for newly added products
}

export default function StaffInventoryPage() {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<EnhancedProduct[]>([]);
  const [forecasts, setForecasts] = useState<Record<string, ProductForecast>>({});
  const [loading, setLoading] = useState(true);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [rxFilter, setRxFilter] = useState<string>("all"); // all, rx, otc

  useEffect(() => {
    const loadInventory = async () => {
      try {
        setLoading(true);
        const [products, forecastData] = await Promise.all([
          fetchStaffProducts(),
          fetchAllProductForecasts(),
        ]);
        if (products) setRows(products);
        if (forecastData) {
          const fMap = forecastData.reduce((acc, f) => ({ ...acc, [f.productId]: f }), {});
          setForecasts(fMap);
        }
      } catch (err) {
        toast.error("Failed to load inventory data");
      } finally {
        setLoading(false);
      }
    };
    loadInventory();

    // Listen for inventory updates from pharmacy owner dashboard
    const handleInventoryUpdate = (event: CustomEvent) => {
      if (event.detail?.product) {
        setRows(prev => {
          const existingIndex = prev.findIndex(p => p.id === event.detail.product.id);
          if (existingIndex >= 0) {
            // Update existing product
            const updated = [...prev];
            updated[existingIndex] = event.detail.product;
            return updated;
          } else {
            // Add new product with highlight animation
            const newProduct = { ...event.detail.product, isNew: true };
            return [newProduct, ...prev];
          }
        });
        
        // Show success notification
        if (event.detail?.message) {
          toast.success(event.detail.message);
        }
        
        // Remove highlight after 3 seconds
        setTimeout(() => {
          setRows(prev => prev.map(p => ({ ...p, isNew: false })));
        }, 3000);
      }
      
      // Handle deletion events
      if (event.detail?.action === 'delete' && event.detail?.productId) {
        setRows(prev => prev.filter(p => p.id !== event.detail.productId));
        if (event.detail?.message) {
          toast.success(event.detail.message);
        }
      }
    };

    // Add event listener for inventory updates
    window.addEventListener('inventoryUpdate', handleInventoryUpdate as EventListener);

    // Cleanup event listener on unmount
    return () => {
      window.removeEventListener('inventoryUpdate', handleInventoryUpdate as EventListener);
    };
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((p) => {
      const matchSearch = !s ||
        p.name.toLowerCase().includes(s) ||
        p.category.toLowerCase().includes(s) ||
        p.description.toLowerCase().includes(s) ||
        p.subcategory?.toLowerCase().includes(s) ||
        (p as any).genericName?.toLowerCase().includes(s);
      
      const matchCategory = categoryFilter === "all" || p.category === categoryFilter;
      const matchRx = rxFilter === "all" || 
        (rxFilter === "rx" && p.requiresPrescription) || 
        (rxFilter === "otc" && !p.requiresPrescription);
      
      return matchSearch && matchCategory && matchRx;
    });
  }, [rows, q, categoryFilter]);

  const stats = useMemo(() => {
    const low = rows.filter((p) => p.stock > 0 && p.stock <= 25).length;
    const out = rows.filter((p) => p.stock === 0).length;
    const expSoon = rows.filter((p) => {
      if (!p.expiryDate) return false;
      const days = daysUntil(p.expiryDate);
      return days <= 90 && days >= 0;
    }).length;
    const stockRisks = Object.values(forecasts).filter(f => f.riskLevel === "high").length;
    const categories = new Set(rows.map(p => p.category)).size;
    const rxProducts = rows.filter(p => p.requiresPrescription).length;
    const otcProducts = rows.filter(p => !p.requiresPrescription).length;
    return { low, out, expSoon, stockRisks, categories, rxProducts, otcProducts };
  }, [rows, forecasts]);

  const allCategories = useMemo(() => {
    const cats = new Set(rows.map(i => i.category));
    return Array.from(cats);
  }, [rows]);

  const groupedByCategory = useMemo(() => {
    const groups: Record<string, EnhancedProduct[]> = {};
    filtered.forEach(item => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    });
    return groups;
  }, [filtered]);

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getCategoryIcon = (catName: string) => {
    const cat = INVENTORY_DATA.find(c => c.name === catName);
    return cat?.icon || "📦";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-cyan-700 to-teal-600 bg-clip-text text-transparent dark:from-cyan-400 dark:to-teal-300">
          Inventory
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Read-only shelf view for floor staff — contact a manager to adjust stock.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-4">
        <Card className="p-5 border-amber-200/50 bg-gradient-to-br from-white to-amber-50/50 dark:from-card dark:to-amber-950/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Low stock</p>
              <p className="text-2xl font-bold">{stats.low}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 border-red-200/50 bg-gradient-to-br from-white to-red-50/40 dark:from-card dark:to-red-950/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Out of stock</p>
              <p className="text-2xl font-bold">{stats.out}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 border-violet-200/50 bg-gradient-to-br from-white to-violet-50/40 dark:from-card dark:to-violet-950/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Expiring ≤90d</p>
              <p className="text-2xl font-bold">{stats.expSoon}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 border-emerald-200/50 bg-gradient-to-br from-white to-emerald-50/40 dark:from-card dark:to-emerald-950/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Stock Risks (AI)</p>
              <p className="text-2xl font-bold text-emerald-700">{stats.stockRisks}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 border-blue-200/50 bg-gradient-to-br from-white to-blue-50/40 dark:from-card dark:to-blue-950/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200">
              <Box className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Categories</p>
              <p className="text-2xl font-bold text-blue-700">{stats.categories}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 border-purple-200/50 bg-gradient-to-br from-white to-purple-50/40 dark:from-card dark:to-purple-950/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Rx Products</p>
              <p className="text-2xl font-bold text-purple-700">{stats.rxProducts}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 border-green-200/50 bg-gradient-to-br from-white to-green-50/40 dark:from-card dark:to-green-950/20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200">
              <Info className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">OTC Products</p>
              <p className="text-2xl font-bold text-green-700">{stats.otcProducts}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="border-cyan-200/40 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-border/80 bg-muted/20 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products, categories, generics..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10"
            />
          </div>
          
          {/* Category Filter */}
          {allCategories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto">
              <button
                onClick={() => setCategoryFilter("all")}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border",
                  categoryFilter === "all"
                    ? "bg-[#1e3a5f] text-white border-[#1e3a5f] shadow-md"
                    : "bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                <Filter className="h-3 w-3" /> All ({rows.length})
              </button>
              {allCategories.map(cat => {
                const count = rows.filter(i => i.category === cat).length;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border",
                      categoryFilter === cat
                        ? "bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-100"
                        : "bg-white text-slate-500 border-slate-200 hover:border-emerald-200 hover:bg-emerald-50"
                    )}
                  >
                    <span>{getCategoryIcon(cat)}</span> {cat} ({count})
                  </button>
                );
              })}
            </div>
          )}
          
          {/* Rx/OTC Filter */}
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setRxFilter("all")}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border",
                rxFilter === "all"
                  ? "bg-slate-600 text-white border-slate-600 shadow-md"
                  : "bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              <Tag className="h-3 w-3" /> All Types
            </button>
            <button
              onClick={() => setRxFilter("rx")}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border",
                rxFilter === "rx"
                  ? "bg-purple-500 text-white border-purple-500 shadow-md shadow-purple-100"
                  : "bg-white text-slate-500 border-slate-200 hover:border-purple-200 hover:bg-purple-50"
              )}
            >
              <Tag className="h-3 w-3" /> Rx Only ({stats.rxProducts})
            </button>
            <button
              onClick={() => setRxFilter("otc")}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border",
                rxFilter === "otc"
                  ? "bg-green-500 text-white border-green-500 shadow-md shadow-green-100"
                  : "bg-white text-slate-500 border-slate-200 hover:border-green-200 hover:bg-green-50"
              )}
            >
              <Info className="h-3 w-3" /> OTC Only ({stats.otcProducts})
            </button>
          </div>
          
          <p className="text-sm text-muted-foreground whitespace-nowrap">
            Showing {filtered.length} of {rows.length}
          </p>
        </div>
        <div className="overflow-x-auto">
          {/* Grouped Display by Category */}
          {Object.keys(groupedByCategory).length > 0 ? (
            <div className="p-4 space-y-6">
              {Object.entries(groupedByCategory).map(([catName, items]) => (
                <div key={catName} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                  {/* Category Header */}
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-xl">{getCategoryIcon(catName)}</span>
                    <h3 className="font-black text-[#1e3a5f] text-sm uppercase tracking-wider">{catName}</h3>
                    <div className="flex-1 h-px bg-slate-100" />
                    <Badge className="bg-slate-100 text-slate-500 border-none text-[10px]">
                      {items.length} items
                    </Badge>
                  </div>

                  {/* Products in this Category */}
                  <div className="space-y-3">
                    {items.map((p) => {
                      const d = daysUntil(p.expiryDate);
                      const forecast = forecasts[p.id];
                      const stockStyle =
                        p.stock === 0
                          ? "text-red-600 font-semibold"
                          : p.stock <= 25
                            ? "text-amber-700 font-medium"
                            : "";

                      return (
                      <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 hover:border-green-200">
                        <div className="flex items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-800 text-sm truncate">{p.name}</p>
                          {p.requiresPrescription ? (
                            <Badge className="bg-purple-50 text-purple-700 border-purple-200 text-[9px] px-2 h-4 shrink-0 font-bold">
                              <Tag className="h-2.5 w-2.5 mr-1" /> Rx
                            </Badge>
                          ) : (
                            <Badge className="bg-green-50 text-green-700 border-green-200 text-[9px] px-2 h-4 shrink-0 font-bold">
                              <Info className="h-2.5 w-2.5 mr-1" /> OTC
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 font-medium italic truncate">
                          {(p as any).genericName || "Standard Form"} • {p.category}
                          {p.subcategory && ` • ${p.subcategory}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                              {/* Stock Status */}
                              <div className="text-right">
                                <div className="flex items-center gap-1.5 justify-end">
                                  <div className={cn(
                                    "h-2 w-2 rounded-full",
                                    p.stock === 0 ? "bg-rose-500" : p.stock <= 25 ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
                                  )} />
                                  <span className={cn(
                                    "text-sm font-black",
                                    p.stock === 0 ? "text-rose-600" : p.stock <= 25 ? "text-amber-600" : "text-slate-700"
                                  )}>
                                    {p.stock.toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-400 font-medium">units</p>
                              </div>

                              {/* Price */}
                              <div className="text-right min-w-[80px]">
                                <p className="font-black text-emerald-600 text-sm">{formatTZS(p.price)}</p>
                                <p className="text-[10px] text-slate-300 font-bold">{(p as any).batches?.length || 0} batch{(p as any).batches?.length !== 1 ? "es" : ""}</p>
                              </div>

                              {/* Expand/Collapse Icon */}
                              {isExpanded ? 
                                <ChevronUp className="h-4 w-4 text-emerald-500" /> : 
                                <ChevronDown className="h-4 w-4 text-slate-300" />
                              }
                            </div>
                          </div>

                          {/* Expanded Details */}
                          {isExpanded && (
                            <div className="border-t border-emerald-100 p-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                              {/* Product Info Grid */}
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                                  <p className="text-[9px] uppercase text-slate-400 font-bold mb-0.5">Category</p>
                                  <p className="text-xs font-bold text-slate-700">{p.category}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                                  <p className="text-[9px] uppercase text-slate-400 font-bold mb-0.5">Subcategory</p>
                                  <p className="text-xs font-bold text-slate-700">{p.subcategory || "N/A"}</p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                                  <p className="text-[9px] uppercase text-slate-400 font-bold mb-0.5">Type</p>
                                  <p className="text-xs font-bold text-slate-700">
                                    {p.requiresPrescription ? (
                                      <span className="text-purple-600 font-bold">Prescription Required</span>
                                    ) : (
                                      <span className="text-green-600 font-bold">Over the Counter</span>
                                    )}
                                  </p>
                                </div>
                                <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                                  <p className="text-[9px] uppercase text-slate-400 font-bold mb-0.5">Stock Breakdown</p>
                                  <p className="text-xs font-bold text-slate-700">
                                    {formatStockBreakdown(p.stock, (p as any).packagingLevels || [], "unit")}
                                  </p>
                                </div>
                              </div>

                              {/* Additional Details */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                                  <p className="text-[9px] uppercase text-emerald-600 font-bold mb-1">Stock Status</p>
                                  <div className="flex items-center gap-2">
                                    <div className={cn(
                                      "h-2 w-2 rounded-full",
                                      p.stock === 0 ? "bg-rose-500" : p.stock <= 25 ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
                                    )} />
                                    <span className={cn(
                                      "text-sm font-bold",
                                      p.stock === 0 ? "text-rose-600" : p.stock <= 25 ? "text-amber-600" : "text-emerald-600"
                                    )}>
                                      {p.stock === 0 ? "Out of Stock" : p.stock <= 25 ? "Low Stock" : "In Stock"}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 mt-1">{p.stock.toLocaleString()} units available</p>
                                </div>

                                <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                                  <p className="text-[9px] uppercase text-blue-600 font-bold mb-1">Pricing</p>
                                  <p className="text-lg font-bold text-blue-700">{formatTZS(p.price)}</p>
                                  <p className="text-xs text-slate-600">Per unit</p>
                                </div>
                              </div>

                              {/* Batches Table */}
                              {(p as any).batches && (p as any).batches.length > 0 && (
                                <div>
                                  <p className="text-[10px] uppercase text-slate-400 font-bold mb-2 flex items-center gap-1.5">
                                    <Layers className="h-3 w-3" /> Batch Details
                                  </p>
                                  <div className="rounded-xl border border-slate-100 overflow-hidden">
                                    <table className="w-full text-xs">
                                      <thead>
                                        <tr className="bg-slate-50/80">
                                          <th className="text-left p-2.5 font-bold text-slate-400 text-[10px] uppercase">Batch</th>
                                          <th className="text-left p-2.5 font-bold text-slate-400 text-[10px] uppercase">Expiry</th>
                                          <th className="text-right p-2.5 font-bold text-slate-400 text-[10px] uppercase">Qty</th>
                                          <th className="text-right p-2.5 font-bold text-slate-400 text-[10px] uppercase">Sell Price</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {(p as any).batches.map((batch: any) => (
                                          <tr key={batch.id} className="border-t border-slate-50 hover:bg-slate-50/50">
                                            <td className="p-2.5 font-bold text-slate-700">{batch.batchNo}</td>
                                            <td className="p-2.5">
                                              <div className="flex items-center gap-1.5">
                                                <Calendar className="h-3 w-3 text-slate-400" />
                                                <span className="font-medium text-slate-600">
                                                  {batch.expiryDate || "N/A"}
                                                </span>
                                              </div>
                                            </td>
                                            <td className="p-2.5 text-right font-black text-slate-700">{batch.quantity}</td>
                                            <td className="p-2.5 text-right font-bold text-emerald-600">{formatTZS(batch.sellPrice)}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}

                              {/* AI Forecast */}
                              {forecast && (
                                <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                                  <p className="text-[10px] uppercase text-blue-500 font-bold mb-2 flex items-center gap-1.5">
                                    <TrendingUp className="h-3 w-3" /> AI Forecast ({forecast.modelType})
                                  </p>
                                  <div className="grid grid-cols-3 gap-3 text-xs">
                                    <div>
                                      <p className="text-slate-500">Velocity</p>
                                      <p className="font-bold text-slate-700">{forecast.avgVelocity.toFixed(1)} units/day</p>
                                    </div>
                                    <div>
                                      <p className="text-slate-500">Days Remaining</p>
                                      <p className="font-bold text-slate-700">{forecast.daysRemaining} days</p>
                                    </div>
                                    <div>
                                      <p className="text-slate-500">Predicted Out</p>
                                      <p className="font-bold text-slate-700">{new Date(forecast.predictedOutDate).toLocaleDateString()}</p>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Important Notice for Rx Products */}
                              {p.requiresPrescription && (
                                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200">
                                  <p className="text-[10px] uppercase text-purple-500 font-bold mb-1 flex items-center gap-1.5">
                                    <Tag className="h-3 w-3" /> Prescription Required
                                  </p>
                                  <div className="text-xs text-purple-700 space-y-1">
                                    <p>• This product requires a valid prescription from a licensed practitioner</p>
                                    <p>• Verify prescription authenticity before dispensing</p>
                                    <p>• Record prescription details in the system</p>
                                    <p>• Follow all regulatory requirements for controlled substances</p>
                                  </div>
                                </div>
                              )}

                              {/* OTC Notice */}
                              {!p.requiresPrescription && (
                                <div className="p-3 rounded-xl bg-green-50 border border-green-200">
                                  <p className="text-[10px] uppercase text-green-500 font-bold mb-1 flex items-center gap-1.5">
                                    <Info className="h-3 w-3" /> Over the Counter
                                  </p>
                                  <div className="text-xs text-green-700 space-y-1">
                                    <p>• This product can be sold without prescription</p>
                                    <p>• Provide customer guidance on proper usage</p>
                                    <p>• Monitor for potential abuse or misuse</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            // Fallback to Table View if no grouping
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">On hand</TableHead>
                  <TableHead>Forecast (AI)</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Rx</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => {
                  const d = daysUntil(p.expiryDate);
                  const forecast = forecasts[p.id];
                  const stockStyle =
                    p.stock === 0
                      ? "text-red-600 font-semibold"
                      : p.stock <= 25
                        ? "text-amber-700 font-medium"
                        : "";
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium max-w-[220px]">
                        <div className="flex items-center gap-2">
                          <p className="truncate">{p.name}</p>
                          {p.requiresPrescription ? (
                            <Badge className="bg-purple-50 text-purple-700 border-purple-200 text-[9px] px-2 h-4 shrink-0 font-bold">
                              <Tag className="h-2.5 w-2.5 mr-1" /> Rx
                            </Badge>
                          ) : (
                            <Badge className="bg-green-50 text-green-700 border-green-200 text-[9px] px-2 h-4 shrink-0 font-bold">
                              <Info className="h-2.5 w-2.5 mr-1" /> OTC
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground capitalize">{p.category.replace(/_/g, " ")}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatTZS(p.price)}</TableCell>
                      <TableCell className={cn("text-right tabular-nums", stockStyle)}>{p.stock}</TableCell>
                      <TableCell>
                        {forecast ? (
                          <div className="flex items-center gap-2">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="flex items-center gap-1.5 cursor-help">
                                    {forecast.riskLevel === "high" ? (
                                      <TrendingUp className="h-3.5 w-3.5 text-rose-500" />
                                    ) : (
                                      <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                                    )}
                                    <span className={cn(
                                      "text-xs font-medium",
                                      forecast.riskLevel === "high" ? "text-rose-600" : "text-emerald-600"
                                    )}>
                                      {forecast.daysRemaining}d left
                                    </span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <div className="text-xs space-y-1">
                                    <p className="font-bold">AI Forecast ({forecast.modelType})</p>
                                    <p>Velocity: {forecast.avgVelocity.toFixed(1)} units/day</p>
                                    <p>Predicted out: {new Date(forecast.predictedOutDate).toLocaleDateString()}</p>
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs italic">Analyzing...</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                        {d < 0 ? <span className="text-red-600 font-medium">Expired</span> : `${d}d`}
                      </TableCell>
                      <TableCell>
                        {p.requiresPrescription ? (
                          <Badge className="bg-purple-50 text-purple-700 border-purple-200 text-[9px] px-2 h-4 font-bold">
                            <Tag className="h-2.5 w-2.5 mr-1" /> Rx
                          </Badge>
                        ) : (
                          <Badge className="bg-green-50 text-green-700 border-green-200 text-[9px] px-2 h-4 font-bold">
                            <Info className="h-2.5 w-2.5 mr-1" /> OTC
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </Card>
    </div>
  );
}
