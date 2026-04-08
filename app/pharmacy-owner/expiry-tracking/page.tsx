"use client";

import { useMemo, useState } from "react";
import { Clock, Search, RefreshCw, BellPlus, MoreHorizontal, AlertTriangle, TrendingDown, ArrowRight, Loader2, Sparkles, Eye } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatTZS, type Product } from "@/lib/mock-data";
import { fetchInventory } from "@/lib/inventory-api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useEffect } from "react";

function daysUntil(dateStr: string) {
  const now = new Date();
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 0;
  const diff = d.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function expiryBadge(days: number) {
  if (days < 0) return "bg-red-100 text-red-800 border-red-200";
  if (days <= 30) return "bg-orange-100 text-orange-800 border-orange-200";
  if (days <= 90) return "bg-yellow-100 text-yellow-800 border-yellow-200";
  return "bg-emerald-100 text-emerald-800 border-emerald-200";
}

export default function ExpiryTrackingPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [reminders, setReminders] = useState<{ productId: string; message: string; at: string }[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    loadInventory();
  }, []);

  const loadInventory = async () => {
    try {
      setLoading(true);
      const data = await fetchInventory();
      setProducts(data);
    } catch (err) {
      toast.error("Failed to load inventory for expiry tracking");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return products
      .filter((p) => {
        if (!p.expiryDate) return false;
        const d = daysUntil(p.expiryDate);
        if (d > 180) return false; // Show products expiring within 6 months
        if (!query) return true;
        return p.name.toLowerCase().includes(query) || (p.description && p.description.toLowerCase().includes(query));
      })
      .sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));
  }, [products, q]);

  const stats = useMemo(() => {
    const now = products.filter(p => p.expiryDate && daysUntil(p.expiryDate) < 0).length;
    const soon = products.filter(p => p.expiryDate && daysUntil(p.expiryDate) >= 0 && daysUntil(p.expiryDate) <= 30).length;
    const warning = products.filter(p => p.expiryDate && daysUntil(p.expiryDate) > 30 && daysUntil(p.expiryDate) <= 90).length;
    const totalValue = products
      .filter(p => p.expiryDate && daysUntil(p.expiryDate) <= 90)
      .reduce((acc, p) => acc + (p.price * p.stock), 0);

    return { now, soon, warning, totalValue };
  }, [products]);

  const addReminder = (product: Product) => {
    const d = daysUntil(product.expiryDate);
    const at = new Date().toLocaleString();
    const message = d < 0 ? `Expired: ${product.name}` : `Expires in ${d} days: ${product.name}`;
    setReminders((prev) => [{ productId: product.id, message, at }, ...prev].slice(0, 10));
    toast.success("Reminder set");
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setSelected(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Expiry Tracking</h1>
          <p className="mt-2 text-muted-foreground">AI-driven monitoring of product shelf life and waste reduction.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="gap-2" onClick={loadInventory}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            Sync
          </Button>
          <Button type="button" variant="outline" className="gap-2 text-red-600" onClick={() => setReminders([])}>
            Clear reminders
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 border-l-4 border-l-red-500">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Already Expired</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{stats.now} SKUs</p>
          <p className="text-[10px] text-red-600 font-medium mt-1 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" /> Remove from shelf
          </p>
        </Card>
        <Card className="p-4 border-l-4 border-l-orange-500">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Critical (0-30 days)</p>
          <p className="text-2xl font-bold text-orange-700 mt-1">{stats.soon} SKUs</p>
          <p className="text-[10px] text-orange-600 font-medium mt-1 flex items-center gap-1">
            <TrendingDown className="h-3 w-3" /> Priority promotions
          </p>
        </Card>
        <Card className="p-4 border-l-4 border-l-yellow-500">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Warning (30-90 days)</p>
          <p className="text-2xl font-bold text-yellow-700 mt-1">{stats.warning} SKUs</p>
          <p className="text-[10px] text-yellow-600 font-medium mt-1 flex items-center gap-1">
            <Clock className="h-3 w-3" /> FIFO monitoring
          </p>
        </Card>
        <Card className="p-4 border-l-4 border-l-blue-500">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Inventory at Risk</p>
          <p className="text-2xl font-bold text-blue-700 mt-1">{formatTZS(stats.totalValue)}</p>
          <p className="text-[10px] text-blue-600 font-medium mt-1">Potential loss if unsold</p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search products expiring soon..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="h-9 px-3 border-emerald-200 bg-emerald-50 text-emerald-800">
              <Sparkles className="h-3 w-3 mr-2" />
              AI Waste Reduction
            </Badge>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Expiry Timeline</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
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
                  filtered.map((p) => {
                    const d = daysUntil(p.expiryDate);
                    return (
                      <TableRow key={p.id} className="hover:bg-muted/30">
                        <TableCell className="font-medium">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-foreground">{p.name}</p>
                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">{p.category.replace('_', ' ')}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Badge className={cn("px-2 py-0.5 font-bold tabular-nums border", expiryBadge(d))}>
                              {d < 0 ? "EXPIRED" : `${d} days`}
                            </Badge>
                            <span className="text-xs text-muted-foreground font-mono">{p.expiryDate}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="font-bold text-sm">{p.stock}</span>
                          <span className="text-[10px] text-muted-foreground block">remaining</span>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem className="cursor-pointer gap-2" onClick={() => { setSelected(p); setDialogOpen(true); }}>
                                <Eye className="h-4 w-4" />
                                <span>Detailed Analysis</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer gap-2 text-emerald-600"
                                onClick={() => addReminder(p)}
                              >
                                <BellPlus className="h-4 w-4" />
                                <span>Set Watch Reminder</span>
                              </DropdownMenuItem>
                              {d > 0 && d <= 30 && (
                                <DropdownMenuItem className="cursor-pointer gap-2 text-orange-600 font-bold" onClick={() => window.location.href = '/pharmacy-owner/sales/promotions'}>
                                  <TrendingDown className="h-4 w-4" />
                                  <span>Start Promotion</span>
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="py-20 text-center text-muted-foreground">
                      <Clock className="h-10 w-10 mx-auto opacity-10 mb-4" />
                      <p className="font-medium">No products expiring within 6 months.</p>
                      <p className="text-xs mt-1">Great job on inventory management!</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </div>

        <div className="lg:col-span-1 space-y-6">
          <Card className="p-6 border-t-4 border-t-emerald-500">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <BellPlus className="h-4 w-4 text-emerald-500" />
              Recent Watchlist
            </h3>
            <p className="text-xs text-muted-foreground mt-1">Manual alerts for high-risk batches.</p>
            <div className="mt-4 space-y-3">
              {reminders.length > 0 ? (
                reminders.map((r, i) => (
                  <div key={`${r.productId}-${i}`} className="rounded-lg border border-border bg-emerald-50/30 p-3 flex gap-3">
                    <div className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground leading-tight">{r.message}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{r.at}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 border-2 border-dashed rounded-lg">
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">No Active Alerts</p>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-500" />
              AI Disposal Strategy
            </h3>
            <div className="mt-4 space-y-3">
              <div className="p-3 rounded-lg bg-red-50 border border-red-100">
                <p className="text-xs font-bold text-red-900 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" /> Disposal Protocol
                </p>
                <p className="text-[10px] text-red-800 mt-1">
                  Items past expiry must be logged in the regulatory waste register before destruction.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-100">
                <p className="text-xs font-bold text-blue-900 flex items-center gap-1">
                  <ArrowRight className="h-3 w-3" /> FIFO Automation
                </p>
                <p className="text-[10px] text-blue-800 mt-1">
                  AI has prioritized earlier batches for the next 42 orders to minimize potential waste.
                </p>
              </div>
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
            <DialogTitle>Expiry product details</DialogTitle>
            <DialogDescription>Review stock, category, and suggested actions.</DialogDescription>
          </DialogHeader>

          {selected ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <p className="text-sm text-muted-foreground">{selected.category}</p>
                <p className="text-xl font-bold text-foreground">{selected.name}</p>
                <div className="mt-3 flex gap-2 flex-wrap">
                  <Badge className={expiryBadge(daysUntil(selected.expiryDate))}>
                    {daysUntil(selected.expiryDate) < 0 ? "Expired" : `${daysUntil(selected.expiryDate)} days`}
                  </Badge>
                  <Badge className="bg-emerald-100 text-emerald-800">Stock: {selected.stock}</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-3">Expiry date: {selected.expiryDate}</p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="font-medium text-foreground">What to do</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {daysUntil(selected.expiryDate) < 0
                    ? "This item has expired. Remove it from sale and prepare disposal."
                    : daysUntil(selected.expiryDate) <= 30
                      ? "Create a promo plan and prioritize FIFO for this product."
                      : "Monitor the expiry date and schedule restock/promo before it gets critical."}
                </p>
                <div className="mt-4">
                  <Button type="button" onClick={() => addReminder(selected)} className="bg-emerald-500 hover:bg-emerald-600 text-white">
                    <BellPlus className="h-4 w-4 mr-2" />
                    Set Reminder
                  </Button>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button type="button" onClick={closeDialog} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white">
                  Done
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

