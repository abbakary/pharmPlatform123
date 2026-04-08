"use client";

import { useMemo, useState } from "react";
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
import { Search, RefreshCw } from "lucide-react";

type ActivityType = "login" | "inventory" | "sales" | "orders" | "staff";
type ActivityStatus = "success" | "warning" | "blocked";

type ActivityEvent = {
  id: string;
  actor: string;
  actorRole: string;
  type: ActivityType;
  module: string;
  action: string;
  at: string;
  status: ActivityStatus;
};

const mockEvents: ActivityEvent[] = [
  {
    id: "A001",
    actor: "Amina Salim",
    actorRole: "Manager",
    type: "staff",
    module: "Access Control",
    action: "Locked staff account: Neema Mushi",
    at: "Today, 09:00",
    status: "success",
  },
  {
    id: "A002",
    actor: "Juma Kihonge",
    actorRole: "Cashier",
    type: "sales",
    module: "Checkout",
    action: "Processed sale for TZS 12,400",
    at: "Today, 08:41",
    status: "success",
  },
  {
    id: "A003",
    actor: "Neema Mushi",
    actorRole: "Pharmacist",
    type: "inventory",
    module: "Stock Update",
    action: "Attempted to update inventory (account locked)",
    at: "Yesterday, 16:12",
    status: "blocked",
  },
  {
    id: "A004",
    actor: "System",
    actorRole: "Automation",
    type: "orders",
    module: "Notifications",
    action: "Low stock alert triggered for 6 products",
    at: "Yesterday, 14:30",
    status: "warning",
  },
];

function statusBadge(status: ActivityStatus) {
  switch (status) {
    case "success":
      return { cls: "bg-emerald-100 text-emerald-800", label: "Success" };
    case "warning":
      return { cls: "bg-yellow-100 text-yellow-800", label: "Warning" };
    case "blocked":
      return { cls: "bg-red-100 text-red-800", label: "Blocked" };
    default:
      return { cls: "bg-gray-100 text-gray-800", label: status };
  }
}

export default function StaffActivityPage() {
  const [events, setEvents] = useState<ActivityEvent[]>(mockEvents);
  const [q, setQ] = useState("");
  const [type, setType] = useState<"all" | ActivityType>("all");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return events.filter((e) => {
      const matchesType = type === "all" || e.type === type;
      const matchesQuery =
        !query ||
        e.actor.toLowerCase().includes(query) ||
        e.module.toLowerCase().includes(query) ||
        e.action.toLowerCase().includes(query);
      return matchesType && matchesQuery;
    });
  }, [events, q, type]);

  const refresh = () => {
    // In-memory refresh: just reshuffle timestamps for demo.
    setEvents((prev) => [...prev].reverse());
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Activity Log</h1>
          <p className="mt-2 text-muted-foreground">Track staff actions, logins, and system events.</p>
        </div>
        <Button variant="outline" className="gap-2" type="button" onClick={refresh}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search activity by actor, module, or action..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {(["all", "login", "inventory", "sales", "orders", "staff"] as const).map((t) => (
              <Button
                key={t}
                type="button"
                variant={type === t ? "default" : "outline"}
                size="sm"
                onClick={() => setType(t)}
                className="capitalize"
              >
                {t}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Actor</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Module</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-36 text-right">Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length > 0 ? (
              filtered.map((e) => {
                const b = statusBadge(e.status);
                return (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium">{e.actor}</TableCell>
                    <TableCell className="capitalize">{e.type}</TableCell>
                    <TableCell>{e.module}</TableCell>
                    <TableCell className="max-w-[420px]">{e.action}</TableCell>
                    <TableCell>
                      <Badge className={b.cls}>{b.label}</Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">{e.at}</TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  No activity events found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

