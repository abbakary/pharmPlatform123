"use client";

import { useEffect, useState } from "react";
import { 
  Users, 
  Download, 
  Search,
  Building2,
  Loader2,
  RefreshCcw,
  Shield,
  UserCheck,
  Activity
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { fetchAllPlatformUsers, type PlatformUser } from "@/lib/platform-api";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend
} from "recharts";

const COLORS = ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b"];

export default function UserReportPage() {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await fetchAllPlatformUsers();
      setUsers(data);
    } catch (err) {
      toast.error("Failed to load platform user report");
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(u => 
    u.fullName.toLowerCase().includes(search.toLowerCase()) ||
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.pharmacyName.toLowerCase().includes(search.toLowerCase())
  );

  const roleDistribution = [
    { name: "Super Admin", value: users.filter(u => u.role === "super_admin").length },
    { name: "Pharmacy Owner", value: users.filter(u => u.role === "pharmacy_owner").length },
    { name: "Staff", value: users.filter(u => u.role === "staff").length },
  ].filter(d => d.value > 0);

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <Users className="h-8 w-8 text-blue-600" />
            Platform User Report
          </h1>
          <p className="text-muted-foreground mt-1">
            Analyze user distribution and activity across all pharmacy tenants.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadUsers}>
            <RefreshCcw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6 border-l-4 border-l-purple-500">
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Platform Users</p>
            <h2 className="text-3xl font-bold text-purple-900 mt-1">{users.length}</h2>
            <p className="text-xs text-muted-foreground mt-2">Active across all environments</p>
          </Card>
          <Card className="p-6 border-l-4 border-l-emerald-500">
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Avg. Users per Tenant</p>
            <h2 className="text-3xl font-bold text-emerald-900 mt-1">
              {(users.length / (new Set(users.map(u => u.pharmacyName)).size || 1)).toFixed(1)}
            </h2>
            <p className="text-xs text-muted-foreground mt-2">Resource utilization metric</p>
          </Card>
          <Card className="p-6 border-l-4 border-l-blue-500 md:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">User Activity Summary</h3>
              <Activity className="h-5 w-5 text-blue-600" />
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Active Sessions (24h)</span>
                <span className="font-bold text-foreground">842</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full w-[75%]" />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">New Registrations (30d)</span>
                <span className="font-bold text-foreground">+12.4%</span>
              </div>
            </div>
          </Card>
        </div>

        <Card className="p-6">
          <h3 className="font-bold text-lg mb-4">Role Distribution</h3>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={roleDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {roleDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-6 gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name, email or pharmacy..." 
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>User Profile</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Associated Pharmacy</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Created Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id} className="hover:bg-muted/30">
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-semibold text-foreground">{user.fullName}</span>
                      <span className="text-xs text-muted-foreground">{user.username}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {user.role.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      {user.pharmacyName}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={user.isActive ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-sm">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
              {filteredUsers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    No user records found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
