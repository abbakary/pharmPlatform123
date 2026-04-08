"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { formatTZS, products as seedProducts } from "@/lib/mock-data";
import { Percent, RefreshCw, Save } from "lucide-react";

type Row = {
  id: string;
  name: string;
  category: string;
  costPrice: number;
  listPrice: number;
};

function marginPct(cost: number, list: number) {
  if (list <= 0) return 0;
  return Math.round(((list - cost) / list) * 1000) / 10;
}

export default function PricingPage() {
  const initial = useMemo<Row[]>(
    () =>
      seedProducts.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        costPrice: Math.max(0, Math.round(p.price * 0.62)),
        listPrice: p.price,
      })),
    []
  );

  const [rows, setRows] = useState<Row[]>(initial);
  const [q, setQ] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [bulkMargin, setBulkMargin] = useState("38");

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) => r.name.toLowerCase().includes(s) || r.category.toLowerCase().includes(s));
  }, [rows, q]);

  const applyDefaultMargin = (pct: number) => {
    const m = Math.min(95, Math.max(0, pct));
    setRows((prev) =>
      prev.map((r) => {
        const list = Math.round(r.costPrice / (1 - m / 100));
        return { ...r, listPrice: Math.max(r.costPrice + 1, list) };
      })
    );
  };

  const updateRow = (id: string, patch: Partial<Pick<Row, "costPrice" | "listPrice">>) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        if (patch.listPrice != null && patch.costPrice == null) {
          next.listPrice = Math.max(next.costPrice + 1, patch.listPrice);
        }
        if (patch.costPrice != null && patch.listPrice == null) {
          next.costPrice = Math.max(0, patch.costPrice);
          if (next.listPrice <= next.costPrice) next.listPrice = next.costPrice + 1;
        }
        return next;
      })
    );
  };

  const resetFromCatalog = () => {
    setRows(initial);
    setSavedAt(null);
  };

  const save = () => {
    setSavedAt(new Date().toLocaleTimeString());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Pricing</h1>
          <p className="mt-2 text-muted-foreground">
            Set cost, list price, and margins. Changes apply to POS and online checkout (demo).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="gap-2" onClick={resetFromCatalog}>
            <RefreshCw className="h-4 w-4" />
            Reset
          </Button>
          <Button type="button" className="gap-2" onClick={save}>
            <Save className="h-4 w-4" />
            Save changes
          </Button>
        </div>
      </div>

      {savedAt && (
        <p className="text-sm text-emerald-600" role="status">
          Pricing saved locally at {savedAt}.
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 lg:col-span-1 space-y-4">
          <h2 className="font-semibold flex items-center gap-2">
            <Percent className="h-4 w-4" />
            Bulk margin
          </h2>
          <p className="text-sm text-muted-foreground">
            Applies target margin to every product from its current cost (list = cost ÷ (1 − margin)).
          </p>
          <div className="space-y-2">
            <Label htmlFor="bulk-margin">Target margin (%)</Label>
            <div className="flex gap-2">
              <Input
                id="bulk-margin"
                type="number"
                min={0}
                max={95}
                className="flex-1"
                value={bulkMargin}
                onChange={(e) => setBulkMargin(e.target.value)}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const v = Number(bulkMargin);
                  if (!Number.isFinite(v)) return;
                  applyDefaultMargin(v);
                }}
              >
                Apply
              </Button>
            </div>
          </div>
        </Card>

        <Card className="p-4 lg:col-span-2">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4">
            <Input
              placeholder="Search by product or category..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="max-w-md"
            />
            <p className="text-sm text-muted-foreground">
              {filtered.length} of {rows.length} products
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead className="text-right">List</TableHead>
                <TableHead className="text-right">Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r) => {
                const m = marginPct(r.costPrice, r.listPrice);
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="capitalize">
                        {r.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        min={0}
                        className="w-28 ml-auto text-right"
                        value={r.costPrice}
                        onChange={(e) => updateRow(r.id, { costPrice: Number(e.target.value) })}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        min={0}
                        className="w-28 ml-auto text-right"
                        value={r.listPrice}
                        onChange={(e) => updateRow(r.id, { listPrice: Number(e.target.value) })}
                      />
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">{m}%</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="font-semibold mb-2">Preview</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Sample line: Panadol at {formatTZS(rows.find((x) => x.id === "prod-001")?.listPrice ?? 0)} after any cart-level
          promotions.
        </p>
      </Card>
    </div>
  );
}
