"use client";

import { useMemo, useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search, MoreHorizontal, Eye, Phone, RefreshCw, Loader2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatShortTZS, formatTZS } from "@/lib/utils";
import { fetchAllCustomers, type Customer } from "@/lib/customer-api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function tierBadge(totalSpent: number) {
  if (totalSpent >= 500000) return { cls: "bg-emerald-100 text-emerald-800", label: "VIP" };
  if (totalSpent >= 200000) return { cls: "bg-blue-100 text-blue-800", label: "Regular" };
  return { cls: "bg-gray-100 text-gray-800", label: "New" };
}

export default function CustomersPage() {
  const [q, setQ] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const data = await fetchAllCustomers();
      setCustomers(data);
    } catch (err) {
      toast.error("Failed to load customers");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return customers.filter((c) => {
      if (!query) return true;
      return (
        c.name.toLowerCase().includes(query) ||
        c.phone.toLowerCase().includes(query) ||
        (c.email?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [customers, q]);

  const totals = useMemo(() => {
    const totalCustomers = customers.length;
    const totalSpent = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    const active = customers.filter((c) => c.totalOrders >= 10).length;
    return { totalCustomers, totalSpent, active };
  }, [customers]);

  const openDetails = (c: CustomerRow) => {
    setSelected(c);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Customers</h1>
          <p className="mt-2 text-muted-foreground">Manage customers and customer order activity.</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={loadCustomers}>
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          Sync
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Total Customers</p>
          <p className="text-3xl font-bold mt-2">{totals.totalCustomers}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Total Spent</p>
          <p className="text-3xl font-bold mt-2">{formatShortTZS(totals.totalSpent)}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Active (10+ orders)</p>
          <p className="text-3xl font-bold mt-2 text-emerald-700">{totals.active}</p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search customers by name, phone, or email..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button type="button" variant="secondary" onClick={() => (window.location.href = "/pharmacy-owner/customers/analytics")}>
              Analytics
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Tier</TableHead>
              <TableHead>Total Orders</TableHead>
              <TableHead className="text-right">Total Spent</TableHead>
              <TableHead>Last Order</TableHead>
              <TableHead className="w-10 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-emerald-500" />
                </TableCell>
              </TableRow>
            ) : filtered.length > 0 ? (
              filtered.map((c) => {
                const tier = tierBadge(c.totalSpent);
                return (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
                          <Phone className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate">{c.name}</p>
                          <p className="text-xs text-muted-foreground mt-1 truncate">{c.phone}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={tier.cls}>{tier.label}</Badge>
                    </TableCell>
                    <TableCell>{c.totalOrders}</TableCell>
                    <TableCell className="text-right font-semibold">{formatShortTZS(c.totalSpent)}</TableCell>
                    <TableCell className="text-sm">{c.lastOrder}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button type="button" size="sm" variant="secondary" className="gap-2" onClick={() => openDetails(c)}>
                          <Eye className="h-4 w-4" />
                          View
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem className="cursor-pointer">Message (demo)</DropdownMenuItem>
                            <DropdownMenuItem
                              className="cursor-pointer text-emerald-700"
                              onClick={() => setCustomers((prev) => prev.map((x) => (x.id === c.id ? { ...x, totalOrders: x.totalOrders + 1, totalSpent: x.totalSpent + 30000 } : x)))}
                            >
                              Add Order Activity
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  No customers found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Customer details</DialogTitle>
            <DialogDescription>Review customer profile and recent activity.</DialogDescription>
          </DialogHeader>

          {selected ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <p className="text-sm text-muted-foreground">Customer</p>
                <p className="text-xl font-bold text-foreground">{selected.name}</p>
                <div className="mt-3 flex gap-2 flex-wrap">
                  <Badge className={tierBadge(selected.totalSpent).cls}>{tierBadge(selected.totalSpent).label}</Badge>
                  <Badge variant="secondary">Orders: {selected.totalOrders}</Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-3">Last order: {selected.lastOrder}</p>
              </div>

              <div className="rounded-lg border border-border p-4">
                <p className="font-medium text-foreground">Recent orders (demo)</p>
                <div className="mt-3 space-y-2">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 rounded-lg bg-muted/30 border border-border p-3">
                      <div>
                        <p className="text-sm font-medium">ORD-{String(idx + 1).padStart(3, "0")}</p>
                        <p className="text-xs text-muted-foreground mt-1">Payment: mpesa</p>
                      </div>
                      <p className="text-sm font-semibold">{formatTZS(12000 * (idx + 1))}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="button" className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white" onClick={() => setDialogOpen(false)}>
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
