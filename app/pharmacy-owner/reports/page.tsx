"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Download, FileText, RefreshCw, Search } from "lucide-react";
import { formatTZS, products, salesData, customers } from "@/lib/mock-data";

function downloadCsv(filename: string, rows: Record<string, string | number | boolean>[]) {
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  const escape = (v: any) => {
    const s = String(v ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const csv = [headers.join(",")]
    .concat(rows.map((r) => headers.map((h) => escape(r[h])).join(",")))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [tab, setTab] = useState<"sales" | "inventory" | "customers">("sales");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState("");

  const totals = useMemo(() => {
    const salesTotal = salesData.reduce((sum, s) => sum + s.total, 0);
    const productsTotal = products.length;
    const customersTotal = customers.length;
    return { salesTotal, productsTotal, customersTotal };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products.filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)).slice(0, 8);
  }, [search]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers.slice(0, 8);
    return customers.filter((c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)).slice(0, 8);
  }, [search]);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return salesData.slice(0, 8);
    return salesData.filter((s) => s.id.toLowerCase().includes(q) || s.paymentMethod.toLowerCase().includes(q)).slice(0, 8);
  }, [search]);

  const rowsSales = salesData.map((s) => ({
    saleId: s.id,
    date: s.date,
    paymentMethod: s.paymentMethod,
    status: s.status,
    total: s.total,
  }));

  const rowsInventory = products.map((p) => ({
    productId: p.id,
    productName: p.name,
    category: p.category,
    stock: p.stock,
    expiryDate: p.expiryDate,
    price: p.price,
    requiresPrescription: p.requiresPrescription,
  }));

  const rowsCustomers = customers.map((c) => ({
    customerId: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email ?? "",
    totalOrders: c.totalOrders,
    totalSpent: c.totalSpent,
    lastOrder: c.lastOrder,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Reports</h1>
          <p className="mt-2 text-muted-foreground">Generate exports and review summary tables.</p>
        </div>
        <Button type="button" variant="outline" className="gap-2" onClick={() => setSearch("")}>
          <RefreshCw className="h-4 w-4" />
          Clear filter
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Total Revenue (all mock sales)</p>
          <p className="text-3xl font-bold mt-2">{formatTZS(totals.salesTotal)}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Products</p>
          <p className="text-3xl font-bold mt-2">{totals.productsTotal}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Customers</p>
          <p className="text-3xl font-bold mt-2">{totals.customersTotal}</p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="h-9 w-full rounded-md border border-border bg-background px-3 pl-10 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="Quick filter within tables..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Badge className="bg-emerald-100 text-emerald-800 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Export ready
            </Badge>
          </div>
        </div>
      </Card>

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
        <TabsList className="w-full md:w-auto">
          <TabsTrigger value="sales">Sales</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="customers">Customers</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-lg font-bold">Sales Report</h2>
            <Button
              type="button"
              onClick={() => downloadCsv("florisse-sales-report.csv", rowsSales)}
              className="bg-emerald-500 hover:bg-emerald-600 text-white gap-2"
            >
              <Download className="h-4 w-4" />
              Download CSV
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sale ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSales.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.id}</TableCell>
                  <TableCell>{s.date}</TableCell>
                  <TableCell>{s.paymentMethod}</TableCell>
                  <TableCell>
                    <Badge className={s.status === "completed" ? "bg-emerald-100 text-emerald-800" : s.status === "refunded" ? "bg-red-100 text-red-800" : "bg-yellow-100 text-yellow-800"}>
                      {s.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-semibold">{formatTZS(s.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="inventory" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-lg font-bold">Inventory Report</h2>
            <Button
              type="button"
              onClick={() => downloadCsv("florisse-inventory-report.csv", rowsInventory)}
              className="bg-emerald-500 hover:bg-emerald-600 text-white gap-2"
            >
              <Download className="h-4 w-4" />
              Download CSV
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead className="text-right">Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProducts.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>{p.category}</TableCell>
                  <TableCell className="text-right font-semibold">{p.stock}</TableCell>
                  <TableCell>{p.expiryDate}</TableCell>
                  <TableCell className="text-right font-semibold">{formatTZS(p.price)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="customers" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-lg font-bold">Customer Report</h2>
            <Button
              type="button"
              onClick={() => downloadCsv("florisse-customers-report.csv", rowsCustomers)}
              className="bg-emerald-500 hover:bg-emerald-600 text-white gap-2"
            >
              <Download className="h-4 w-4" />
              Download CSV
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Total Spent</TableHead>
                <TableHead>Last Order</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-right">{c.totalOrders}</TableCell>
                  <TableCell className="text-right font-semibold">{formatTZS(c.totalSpent)}</TableCell>
                  <TableCell>{c.lastOrder}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Export</DialogTitle>
            <DialogDescription>CSV export generated for this pharmacy (mock).</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
