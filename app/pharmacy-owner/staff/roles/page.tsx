"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type PermissionKey =
  | "inventory.read"
  | "inventory.write"
  | "sales.read"
  | "sales.write"
  | "orders.read"
  | "orders.write"
  | "reports.read"
  | "staff.read"
  | "staff.write";

type Role = {
  id: string;
  name: "Manager" | "Cashier" | "Pharmacist" | "Delivery";
  permissions: PermissionKey[];
};

const ALL_PERMISSIONS: { key: PermissionKey; label: string }[] = [
  { key: "inventory.read", label: "Inventory: Read" },
  { key: "inventory.write", label: "Inventory: Write" },
  { key: "sales.read", label: "Sales: Read" },
  { key: "sales.write", label: "Sales: Write" },
  { key: "orders.read", label: "Orders: Read" },
  { key: "orders.write", label: "Orders: Write" },
  { key: "reports.read", label: "Reports: Read" },
  { key: "staff.read", label: "Staff: Read" },
  { key: "staff.write", label: "Staff: Write" },
];

const mockRoles: Role[] = [
  {
    id: "R001",
    name: "Manager",
    permissions: ALL_PERMISSIONS.map((p) => p.key),
  },
  {
    id: "R002",
    name: "Cashier",
    permissions: ["sales.read", "sales.write", "orders.read", "inventory.read"],
  },
  {
    id: "R003",
    name: "Pharmacist",
    permissions: ["inventory.read", "inventory.write", "sales.read", "reports.read"],
  },
  {
    id: "R004",
    name: "Delivery",
    permissions: ["orders.read"],
  },
];

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[]>(mockRoles);
  const [activeRoleId, setActiveRoleId] = useState<string>(mockRoles[0].id);
  const activeRole = useMemo(() => roles.find((r) => r.id === activeRoleId)!, [activeRoleId, roles]);

  const [previewOpen, setPreviewOpen] = useState(false);
  const activePermissionSet = useMemo(() => new Set(activeRole.permissions), [activeRole.permissions]);

  const togglePermission = (key: PermissionKey) => {
    setRoles((prev) =>
      prev.map((r) => {
        if (r.id !== activeRoleId) return r;
        const has = r.permissions.includes(key);
        return {
          ...r,
          permissions: has ? r.permissions.filter((p) => p !== key) : [...r.permissions, key],
        };
      })
    );
  };

  const handleSave = () => {
    // In a real app, this would persist to the backend.
    setPreviewOpen(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Roles & Permissions</h1>
        <p className="mt-2 text-muted-foreground">Control access for your pharmacy staff.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-4 lg:col-span-1">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Role Templates</p>
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRoleId(r.id)}
                className={[
                  "w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2 transition-colors border",
                  r.id === activeRoleId ? "border-emerald-400 bg-emerald-50" : "border-border bg-card hover:bg-muted/40",
                ].join(" ")}
              >
                <span className="text-sm font-medium text-foreground">{r.name}</span>
                <Badge className="bg-muted text-muted-foreground">
                  {r.permissions.length} perms
                </Badge>
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Editing</p>
              <h2 className="text-xl font-bold">{activeRole.name}</h2>
            </div>
            <Button className="bg-emerald-500 hover:bg-emerald-600 text-white" onClick={handleSave} type="button">
              Save Permissions
            </Button>
          </div>

          <div className="mt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Permission</TableHead>
                  <TableHead className="w-28 text-right">Enabled</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ALL_PERMISSIONS.map((p) => {
                  const checked = activePermissionSet.has(p.key);
                  return (
                    <TableRow key={p.key}>
                      <TableCell className="font-medium">{p.label}</TableCell>
                      <TableCell className="text-right">
                        <Checkbox checked={checked} onCheckedChange={() => togglePermission(p.key)} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Permissions saved</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {activeRole.name} now has access to {activeRole.permissions.length} permissions.
            </p>
            <div className="flex flex-wrap gap-2">
              {activeRole.permissions.map((p) => (
                <Badge key={p} variant="secondary">
                  {p.replace(".read", ":R").replace(".write", ":W")}
                </Badge>
              ))}
            </div>
            <Button className="bg-emerald-500 hover:bg-emerald-600 text-white" onClick={() => setPreviewOpen(false)} type="button">
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

