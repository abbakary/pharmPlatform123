"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatTZS, tzSuppliers, type TzSupplier } from "@/lib/mock-data";
import { Plus, Search, Truck, Globe } from "lucide-react";

export default function SuppliersPage() {
  const [rows, setRows] = useState<TzSupplier[]>(() => [...tzSuppliers]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    contact: "",
    phone: "",
    categories: "",
    country: "Tanzania",
  });

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(s) ||
        r.contact.toLowerCase().includes(s) ||
        r.categories.toLowerCase().includes(s) ||
        r.country.toLowerCase().includes(s)
    );
  }, [rows, q]);

  const addSupplier = () => {
    if (!form.name.trim()) return;
    setRows((prev) => [
      {
        id: `tz-sup-${Date.now()}`,
        name: form.name.trim(),
        country: form.country.trim() || "Tanzania",
        contact: form.contact.trim() || "—",
        phone: form.phone.trim() || "—",
        categories: form.categories.trim() || "General",
        lastOrder: new Date().toISOString().slice(0, 10),
        openBalance: 0,
        status: "active",
      },
      ...prev,
    ]);
    setOpen(false);
    setForm({ name: "", contact: "", phone: "", categories: "", country: "Tanzania" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Suppliers</h1>
          <p className="mt-2 text-muted-foreground max-w-2xl">
            Tanzania & regional vendors — used for procurement, restock, and supplier intelligence on fast movers
            (Paracetamol, antibiotics, cosmetics).
          </p>
        </div>
        <Button type="button" className="gap-2" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Add supplier
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6 flex items-start gap-3">
          <Truck className="h-8 w-8 text-blue-600 shrink-0" />
          <div>
            <p className="text-sm text-muted-foreground">Active suppliers</p>
            <p className="text-2xl font-bold">{rows.filter((r) => r.status === "active").length}</p>
          </div>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-muted-foreground">Open balances (demo)</p>
          <p className="text-2xl font-bold">{formatTZS(rows.reduce((a, r) => a + r.openBalance, 0))}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-muted-foreground">Paused</p>
          <p className="text-2xl font-bold">{rows.filter((r) => r.status === "paused").length}</p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="relative max-w-md mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search suppliers..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-10"
          />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Supplier</TableHead>
              <TableHead>Country</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Focus</TableHead>
              <TableHead>Last order</TableHead>
              <TableHead className="text-right">Open</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                    <Globe className="h-3 w-3" />
                    {r.country}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="text-sm">{r.contact}</div>
                  <div className="text-xs text-muted-foreground">{r.phone}</div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[200px]">{r.categories}</TableCell>
                <TableCell className="whitespace-nowrap text-sm">{r.lastOrder}</TableCell>
                <TableCell className="text-right">{formatTZS(r.openBalance)}</TableCell>
                <TableCell>
                  <Badge variant={r.status === "active" ? "default" : "secondary"}>
                    {r.status === "active" ? "Active" : "Paused"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add supplier</DialogTitle>
            <DialogDescription>Link vendors to purchase price and last supply date on inventory lines (demo).</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="space-y-2">
              <Label htmlFor="sn">Name</Label>
              <Input
                id="sn"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Shelys Pharmaceuticals"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sc">Country</Label>
              <Input
                id="sc"
                value={form.country}
                onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sp">Contact person</Label>
              <Input
                id="sp"
                value={form.contact}
                onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sph">Phone</Label>
              <Input
                id="sph"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sct">Categories / lines</Label>
              <Input
                id="sct"
                value={form.categories}
                onChange={(e) => setForm((f) => ({ ...f, categories: e.target.value }))}
                placeholder="e.g. Generics, malaria, cosmetics"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={addSupplier} disabled={!form.name.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
