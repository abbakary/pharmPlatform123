"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search, MoreHorizontal, Edit, Trash2, Lock, Unlock, ShieldCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fetchPharmacyStaff, createStaffMember, updateStaffMember, deleteStaffMember, type StaffMember } from "@/lib/staff-api";
import { toast } from "sonner";

type StaffStatus = "active" | "inactive";
type StaffRole = "manager" | "cashier" | "pharmacist" | "delivery";

function getRoleBadge(role: string) {
  switch (role.toLowerCase()) {
    case "manager":
      return { cls: "bg-emerald-100 text-emerald-800", label: "Manager" };
    case "cashier":
      return { cls: "bg-blue-100 text-blue-800", label: "Cashier" };
    case "pharmacist":
      return { cls: "bg-purple-100 text-purple-800", label: "Pharmacist" };
    case "delivery":
      return { cls: "bg-orange-100 text-orange-800", label: "Delivery" };
    default:
      return { cls: "bg-gray-100 text-gray-800", label: role };
  }
}

function getStatusBadge(status: StaffStatus) {
  switch (status) {
    case "active":
      return { cls: "bg-emerald-100 text-emerald-800", label: "Active" };
    case "inactive":
      return { cls: "bg-red-100 text-red-800", label: "Inactive" };
    default:
      return { cls: "bg-gray-100 text-gray-800", label: status };
  }
}

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | StaffStatus>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState<StaffMember | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "cashier",
    status: "active" as StaffStatus,
  });

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const data = await fetchPharmacyStaff();
      setStaff(data);
    } catch (err) {
      toast.error("Failed to load staff members");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((m) => {
      const matchesSearch =
        !q ||
        m.fullName.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || m.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [search, staff, statusFilter]);

  const openAdd = () => {
    setSelected(null);
    setForm({
      fullName: "",
      email: "",
      password: "",
      role: "cashier",
      status: "active",
    });
    setDialogOpen(true);
  };

  const openEdit = (m: StaffMember) => {
    setSelected(m);
    setForm({
      fullName: m.fullName,
      email: m.username,
      password: "",
      role: m.role,
      status: m.status as StaffStatus,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.fullName.trim()) return;
    if (!form.email.trim()) return;

    try {
      if (selected) {
        const updated = await updateStaffMember(selected.id, {
          full_name: form.fullName,
          role: form.role,
          status: form.status,
          ...(form.password ? { password: form.password } : {}),
        });
        setStaff(prev => prev.map(s => s.id === selected.id ? updated : s));
        toast.success("Staff member updated");
      } else {
        if (!form.password) {
          toast.error("Password is required for new staff");
          return;
        }
        const created = await createStaffMember({
          full_name: form.fullName,
          email: form.email,
          password: form.password,
          role: form.role,
          status: form.status,
        });
        setStaff(prev => [created, ...prev]);
        toast.success("Staff member created");
      }
      setDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save staff member");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    try {
      await deleteStaffMember(id);
      setStaff(prev => prev.filter(s => s.id !== id));
      toast.success("Staff member deleted");
    } catch (err) {
      toast.error("Failed to delete staff member");
    }
  };

  const toggleLock = async (m: StaffMember) => {
    const nextStatus = m.status === "active" ? "inactive" : "active";
    try {
      const updated = await updateStaffMember(m.id, { status: nextStatus });
      setStaff(prev => prev.map(s => s.id === m.id ? updated : s));
      toast.success(`Staff member ${nextStatus === 'inactive' ? 'deactivated' : 'activated'}`);
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const counts = useMemo(() => {
    return {
      total: staff.length,
      active: staff.filter((m) => m.status === "active").length,
      locked: staff.filter((m) => m.status === "locked").length,
    };
  }, [staff]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Staff</h1>
          <p className="mt-2 text-muted-foreground">Manage staff members, roles, and access status</p>
        </div>
        <Button onClick={openAdd} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Staff
        </Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {(["all", "active", "locked"] as const).map((s) => (
              <Button
                key={s}
                type="button"
                variant={statusFilter === s ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter(s)}
                className="capitalize"
              >
                {s}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Total Staff</p>
            <p className="text-2xl font-bold">{counts.total}</p>
          </div>
        </Card>
        <Card className="p-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Active</p>
            <p className="text-2xl font-bold text-emerald-600">{counts.active}</p>
          </div>
        </Card>
        <Card className="p-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Locked</p>
            <p className="text-2xl font-bold text-red-600">{counts.locked}</p>
          </div>
        </Card>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Staff</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Last Active</TableHead>
              <TableHead className="w-10 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No staff members found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground">{m.fullName}</span>
                      <span className="text-xs text-muted-foreground">{m.username}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getRoleBadge(m.role).cls} variant="secondary">
                      {getRoleBadge(m.role).label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusBadge(m.status as StaffStatus).cls} variant="secondary">
                      {getStatusBadge(m.status as StaffStatus).label}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{m.lastActive}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(m)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toggleLock(m)}>
                          {m.status === "active" ? (
                            <>
                              <Lock className="mr-2 h-4 w-4" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <Unlock className="mr-2 h-4 w-4" />
                              Activate
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-red-600 focus:text-red-600"
                          onClick={() => handleDelete(m.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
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
            <DialogTitle>{selected ? "Edit Staff" : "Add New Staff"}</DialogTitle>
            <DialogDescription>Update staff details and access status.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <label className="text-right text-sm font-medium">Full Name</label>
              <Input
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <label className="text-right text-sm font-medium">Email</label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="email@example.com"
                className="col-span-3"
                disabled={!!selected}
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <label className="text-right text-sm font-medium">Password</label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder={selected ? "(leave blank to keep current)" : "Enter password"}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <label className="text-right text-sm font-medium">Role</label>
              <select
                className="col-span-3 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as StaffRole }))}
              >
                <option value="manager">Manager</option>
                <option value="cashier">Cashier</option>
                <option value="pharmacist">Pharmacist</option>
                <option value="delivery">Delivery</option>
              </select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <label className="text-right text-sm font-medium">Status</label>
              <select
                className="col-span-3 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as StaffStatus }))}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {selected ? "Save Changes" : "Create Account"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
