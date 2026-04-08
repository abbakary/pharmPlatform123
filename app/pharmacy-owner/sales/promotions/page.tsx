"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatTZS } from "@/lib/mock-data";
import { Plus, Search, Zap } from "lucide-react";

type PromoType = "percent" | "fixed";

type Promo = {
  id: string;
  code: string;
  type: PromoType;
  value: number;
  minOrder: number;
  maxUses: number;
  used: number;
  starts: string;
  ends: string;
  active: boolean;
};

const seed: Promo[] = [
  {
    id: "pr-1",
    code: "WELCOME10",
    type: "percent",
    value: 10,
    minOrder: 15000,
    maxUses: 500,
    used: 124,
    starts: "2026-01-01",
    ends: "2026-12-31",
    active: true,
  },
  {
    id: "pr-2",
    code: "FREESHIP",
    type: "fixed",
    value: 5000,
    minOrder: 25000,
    maxUses: 200,
    used: 88,
    starts: "2026-03-01",
    ends: "2026-06-30",
    active: true,
  },
  {
    id: "pr-3",
    code: "FLASH20",
    type: "percent",
    value: 20,
    minOrder: 40000,
    maxUses: 100,
    used: 100,
    starts: "2026-02-10",
    ends: "2026-02-15",
    active: false,
  },
];

function summarize(p: Promo) {
  if (p.type === "percent") return `${p.value}% off`;
  return `${formatTZS(p.value)} off`;
}

export default function PromotionsPage() {
  const [rows, setRows] = useState<Promo[]>(seed);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    code: "",
    type: "percent" as PromoType,
    value: 10,
    minOrder: 10000,
    maxUses: 100,
    starts: "",
    ends: "",
  });

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) => r.code.toLowerCase().includes(s));
  }, [rows, q]);

  const toggle = (id: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)));
  };

  const addPromo = () => {
    const code = form.code.trim().toUpperCase();
    if (!code || rows.some((r) => r.code === code)) return;
    const id = `pr-${Date.now()}`;
    setRows((prev) => [
      {
        id,
        code,
        type: form.type,
        value: form.value,
        minOrder: form.minOrder,
        maxUses: form.maxUses,
        used: 0,
        starts: form.starts || new Date().toISOString().slice(0, 10),
        ends: form.ends || new Date(Date.now() + 86400000 * 90).toISOString().slice(0, 10),
        active: true,
      },
      ...prev,
    ]);
    setOpen(false);
    setForm({
      code: "",
      type: "percent",
      value: 10,
      minOrder: 10000,
      maxUses: 100,
      starts: "",
      ends: "",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Promotions</h1>
          <p className="mt-2 text-muted-foreground">Create coupon codes and toggle campaigns for Florisse.</p>
        </div>
        <Button type="button" className="gap-2" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          New promotion
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6">
          <p className="text-sm text-muted-foreground">Active campaigns</p>
          <p className="text-3xl font-bold mt-1">{rows.filter((r) => r.active).length}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-muted-foreground">Redemptions (demo)</p>
          <p className="text-3xl font-bold mt-1">{rows.reduce((a, r) => a + r.used, 0)}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-muted-foreground">Avg. discount</p>
          <p className="text-3xl font-bold mt-1 flex items-center gap-2">
            <Zap className="h-6 w-6 text-amber-500" />
            14%
          </p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search codes..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Reward</TableHead>
              <TableHead>Min order</TableHead>
              <TableHead>Usage</TableHead>
              <TableHead>Period</TableHead>
              <TableHead className="text-right">Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono font-semibold">{r.code}</TableCell>
                <TableCell>{summarize(r)}</TableCell>
                <TableCell>{formatTZS(r.minOrder)}</TableCell>
                <TableCell>
                  {r.used} / {r.maxUses}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                  {r.starts} → {r.ends}
                </TableCell>
                <TableCell className="text-right">
                  <Switch checked={r.active} onCheckedChange={() => toggle(r.id)} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New promotion</DialogTitle>
            <DialogDescription>Add a coupon code. Codes must be unique.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="code">Code</Label>
              <Input
                id="code"
                placeholder="e.g. SUMMER15"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm((f) => ({ ...f, type: v as PromoType }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percent">Percent off</SelectItem>
                    <SelectItem value="fixed">Fixed amount (TZS)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="val">Value</Label>
                <Input
                  id="val"
                  type="number"
                  min={0}
                  value={form.value}
                  onChange={(e) => setForm((f) => ({ ...f, value: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="min">Min order (TZS)</Label>
                <Input
                  id="min"
                  type="number"
                  min={0}
                  value={form.minOrder}
                  onChange={(e) => setForm((f) => ({ ...f, minOrder: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxu">Max uses</Label>
                <Input
                  id="maxu"
                  type="number"
                  min={1}
                  value={form.maxUses}
                  onChange={(e) => setForm((f) => ({ ...f, maxUses: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="s">Start</Label>
                <Input
                  id="s"
                  type="date"
                  value={form.starts}
                  onChange={(e) => setForm((f) => ({ ...f, starts: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="e">End</Label>
                <Input
                  id="e"
                  type="date"
                  value={form.ends}
                  onChange={(e) => setForm((f) => ({ ...f, ends: e.target.value }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={addPromo} disabled={!form.code.trim()}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
