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
import { formatTZS } from "@/lib/mock-data";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { MapPin, Plus, Trash2, Info } from "lucide-react";

const SUPER_ADMIN = "admin@medicare.tz";

type Zone = {
  id: string;
  name: string;
  areas: string;
  fee: number;
  minOrder: number;
  etaMin: number;
  etaMax: number;
  active: boolean;
};

const seed: Zone[] = [
  {
    id: "z-1",
    name: "City center",
    areas: "Kinondoni, Masaki, Oysterbay",
    fee: 3000,
    minOrder: 8000,
    etaMin: 25,
    etaMax: 45,
    active: true,
  },
  {
    id: "z-2",
    name: "Outer Dar",
    areas: "Kinondoni north, Ubungo, Kigamboni (ferry side)",
    fee: 7000,
    minOrder: 15000,
    etaMin: 45,
    etaMax: 75,
    active: true,
  },
  {
    id: "z-3",
    name: "Express (5km)",
    areas: "Within 5km of store",
    fee: 0,
    minOrder: 25000,
    etaMin: 15,
    etaMax: 30,
    active: false,
  },
];

export default function DeliveryZonesPage() {
  const [zones, setZones] = useState<Zone[]>(seed);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    areas: "",
    fee: 3000,
    minOrder: 8000,
    etaMin: 30,
    etaMax: 60,
  });

  const activeCount = useMemo(() => zones.filter((z) => z.active).length, [zones]);

  const remove = (id: string) => {
    setZones((prev) => prev.filter((z) => z.id !== id));
  };

  const toggle = (id: string) => {
    setZones((prev) => prev.map((z) => (z.id === id ? { ...z, active: !z.active } : z)));
  };

  const addZone = () => {
    if (!form.name.trim()) return;
    setZones((prev) => [
      ...prev,
      {
        id: `z-${Date.now()}`,
        name: form.name.trim(),
        areas: form.areas.trim() || "—",
        fee: form.fee,
        minOrder: form.minOrder,
        etaMin: form.etaMin,
        etaMax: form.etaMax,
        active: true,
      },
    ]);
    setOpen(false);
    setForm({ name: "", areas: "", fee: 3000, minOrder: 8000, etaMin: 30, etaMax: 60 });
  };

  return (
    <div className="space-y-6">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>View only</AlertTitle>
        <AlertDescription>
          Changing delivery zones is done by Super Admin. Email{" "}
          <a href={`mailto:${SUPER_ADMIN}`} className="font-medium text-primary underline-offset-4 hover:underline">
            {SUPER_ADMIN}
          </a>{" "}
          to request updates.
        </AlertDescription>
      </Alert>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Delivery zones</h1>
          <p className="mt-2 text-muted-foreground">Current configuration (read-only for pharmacy owners).</p>
        </div>
        <Button type="button" className="gap-2" disabled title={`Contact ${SUPER_ADMIN}`}>
          <Plus className="h-4 w-4" />
          Add zone
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-6 flex items-start gap-3">
          <MapPin className="h-8 w-8 text-blue-500 shrink-0" />
          <div>
            <p className="text-sm text-muted-foreground">Zones</p>
            <p className="text-2xl font-bold">{zones.length}</p>
          </div>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-muted-foreground">Active</p>
          <p className="text-2xl font-bold">{activeCount}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-muted-foreground">Default store</p>
          <p className="text-sm font-medium mt-1">Florisse — Dar es Salaam</p>
        </Card>
      </div>

      <Card className="p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Zone</TableHead>
              <TableHead>Areas</TableHead>
              <TableHead className="text-right">Fee</TableHead>
              <TableHead className="text-right">Min order</TableHead>
              <TableHead className="text-right">ETA (min)</TableHead>
              <TableHead className="text-right">On</TableHead>
              <TableHead className="w-[100px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {zones.map((z) => (
              <TableRow key={z.id}>
                <TableCell className="font-medium">{z.name}</TableCell>
                <TableCell className="max-w-[280px] text-muted-foreground text-sm">{z.areas}</TableCell>
                <TableCell className="text-right">{formatTZS(z.fee)}</TableCell>
                <TableCell className="text-right">{formatTZS(z.minOrder)}</TableCell>
                <TableCell className="text-right text-sm">
                  {z.etaMin}–{z.etaMax}
                </TableCell>
                <TableCell className="text-right">
                  <Switch checked={z.active} disabled onCheckedChange={() => toggle(z.id)} />
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    disabled
                    title={`Contact ${SUPER_ADMIN}`}
                    onClick={() => remove(z.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add delivery zone</DialogTitle>
            <DialogDescription>Customers see fee and ETA at checkout based on their address.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="space-y-2">
              <Label htmlFor="zn">Zone name</Label>
              <Input
                id="zn"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Peninsula"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ar">Areas / wards</Label>
              <Input
                id="ar"
                value={form.areas}
                onChange={(e) => setForm((f) => ({ ...f, areas: e.target.value }))}
                placeholder="Comma-separated"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="fee">Fee (TZS)</Label>
                <Input
                  id="fee"
                  type="number"
                  min={0}
                  value={form.fee}
                  onChange={(e) => setForm((f) => ({ ...f, fee: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mo">Min order</Label>
                <Input
                  id="mo"
                  type="number"
                  min={0}
                  value={form.minOrder}
                  onChange={(e) => setForm((f) => ({ ...f, minOrder: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="e1">ETA min</Label>
                <Input
                  id="e1"
                  type="number"
                  min={5}
                  value={form.etaMin}
                  onChange={(e) => setForm((f) => ({ ...f, etaMin: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="e2">ETA max</Label>
                <Input
                  id="e2"
                  type="number"
                  min={5}
                  value={form.etaMax}
                  onChange={(e) => setForm((f) => ({ ...f, etaMax: Number(e.target.value) }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={addZone} disabled={!form.name.trim()}>
              Save zone
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
