"use client";

import { 
  Shield, 
  Plus, 
  Search, 
  CheckCircle2, 
  XCircle,
  Building2,
  Users,
  Lock,
  Edit,
  Trash2
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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

const PLATFORM_ROLES = [
  {
    name: "Super Admin",
    id: "super_admin",
    description: "Full access to all platform features, tenants, and system settings.",
    userCount: 3,
    permissions: ["all_access", "manage_tenants", "manage_system", "view_analytics", "manage_payments"]
  },
  {
    name: "Pharmacy Owner",
    id: "pharmacy_owner",
    description: "Administrative access to their own pharmacy tenant.",
    userCount: 12,
    permissions: ["manage_pharmacy", "manage_staff", "view_tenant_analytics", "manage_inventory", "manage_sales"]
  },
  {
    name: "Pharmacy Staff",
    id: "staff",
    description: "Operational access for daily pharmacy tasks.",
    userCount: 45,
    permissions: ["manage_orders", "manage_inventory", "view_customers", "process_sales"]
  }
];

export default function RolesAndPermissionsPage() {
  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <Shield className="h-8 w-8 text-blue-600" />
            Roles & Permissions
          </h1>
          <p className="text-muted-foreground mt-1">
            Define and manage access control levels across the platform.
          </p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4 mr-2" />
          Create New Role
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLATFORM_ROLES.map((role) => (
          <Card key={role.id} className="p-6 relative overflow-hidden group hover:shadow-lg transition-shadow">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Shield className="h-24 w-24 text-blue-900" />
            </div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                  {role.permissions.length} Permissions
                </Badge>
                <div className="flex items-center gap-1 text-muted-foreground text-sm font-medium">
                  <Users className="h-4 w-4" />
                  {role.userCount}
                </div>
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">{role.name}</h3>
              <p className="text-sm text-muted-foreground mb-6 line-clamp-2">
                {role.description}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1">
                  <Edit className="h-3 w-3 mr-2" />
                  Edit
                </Button>
                <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
                  <Lock className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Lock className="h-5 w-5 text-blue-600" />
            Permission Matrix
          </h3>
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search permissions..." className="pl-10 h-9" />
          </div>
        </div>

        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[300px]">Permission Name</TableHead>
                <TableHead className="text-center">Super Admin</TableHead>
                <TableHead className="text-center">Owner</TableHead>
                <TableHead className="text-center">Staff</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                { name: "Manage Platform Settings", key: "manage_system" },
                { name: "Create/Delete Tenants", key: "manage_tenants" },
                { name: "Global Financial Reports", key: "manage_payments" },
                { name: "Manage Pharmacy Inventory", key: "manage_inventory" },
                { name: "Process Customer Sales", key: "process_sales" },
                { name: "View AI Insights", key: "view_analytics" },
              ].map((perm) => (
                <TableRow key={perm.key}>
                  <TableCell className="font-medium">{perm.name}</TableCell>
                  <TableCell className="text-center">
                    <CheckCircle2 className="h-5 w-5 text-emerald-500 mx-auto" />
                  </TableCell>
                  <TableCell className="text-center">
                    {["manage_inventory", "process_sales", "view_analytics"].includes(perm.key) ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500 mx-auto" />
                    ) : (
                      <XCircle className="h-5 w-5 text-muted-foreground/30 mx-auto" />
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {["manage_inventory", "process_sales"].includes(perm.key) ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500 mx-auto" />
                    ) : (
                      <XCircle className="h-5 w-5 text-muted-foreground/30 mx-auto" />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
