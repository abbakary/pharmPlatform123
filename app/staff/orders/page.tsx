"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  MoreHorizontal,
  Truck,
  PackageCheck,
  Ban,
  Loader2,
  Globe,
  ShoppingBag,
  CheckCircle2,
  AlertTriangle,
  Shield,
  ExternalLink,
} from "lucide-react";
import { formatTZS } from "@/lib/utils";
import { fetchSales, type Sale } from "@/lib/sales-api";
import {
  fetchRxOrdersStaff,
  setRxOrderStatusApi,
  type RxOrder,
} from "@/lib/rx-queue";
import { toast } from "sonner";

type OrderStatus = "pending" | "processing" | "ready" | "delivered" | "cancelled";

type UnifiedOrder = {
  id: string;
  customerName: string;
  phone: string;
  createdAt: string;
  total: number;
  status: OrderStatus;
  paymentMethod: string;
  type: "pos" | "online";
  hasRx: boolean;
  items: any[];
};

function statusBadge(status: OrderStatus) {
  switch (status) {
    case "delivered":
      return "bg-emerald-100 text-emerald-900";
    case "ready":
      return "bg-sky-100 text-sky-900";
    case "processing":
      return "bg-amber-100 text-amber-900";
    case "pending":
      return "bg-slate-100 text-slate-800";
    case "cancelled":
      return "bg-red-100 text-red-900";
    default:
      return "bg-slate-100 text-slate-800";
  }
}

function pmLabel(m: string) {
  switch (m?.toLowerCase()) {
    case "mpesa": return "M-Pesa";
    case "tigopesa": return "Tigo Pesa";
    case "airtel_money": return "Airtel Money";
    case "online": return "Online";
    default: return "Cash";
  }
}

export default function StaffOrdersPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [detail, setDetail] = useState<UnifiedOrder | null>(null);
  const [orders, setOrders] = useState<UnifiedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "online" | "pos" | "rx">("all");

  useEffect(() => {
    const loadOrders = async () => {
      try {
        setLoading(true);
        let sales: Sale[] = [];
        let rxOrders: RxOrder[] = [];

        try { sales = await fetchSales(); }
        catch { toast.error("Could not load POS sales"); }

        try { rxOrders = await fetchRxOrdersStaff(); }
        catch { toast.error("Could not load online orders"); }

        const unified: UnifiedOrder[] = [
          ...sales.map((s: Sale) => ({
            id: s.id,
            customerName: "Walk-in Customer",
            phone: "N/A",
            createdAt: s.createdAt,
            total: s.totalTzs,
            status: "delivered" as OrderStatus,
            paymentMethod: s.paymentMethod,
            type: "pos" as const,
            hasRx: false,
            items: s.items,
          })),
          ...rxOrders.map((r: RxOrder) => {
            let mappedStatus: OrderStatus = "pending";
            if (r.status === "delivered") mappedStatus = "delivered";
            else if (r.status === "ready" || r.status === "approved") mappedStatus = "ready";
            else if (r.status === "processing") mappedStatus = "processing";
            else if (r.status === "cancelled" || r.status === "rejected") mappedStatus = "cancelled";

            const hasRx =
              !!r.prescriptionFileName ||
              (r.items || []).some((i: any) => i.requiresPrescription);

            return {
              id: r.id,
              customerName: r.customerName || "Online Customer",
              phone: r.customerPhone || "N/A",
              createdAt: r.createdAt,
              total: r.totalTZS,
              status: mappedStatus,
              paymentMethod: r.paymentRecords?.[0]?.method || "Online/Pending",
              type: "online" as const,
              hasRx,
              items: r.items,
            };
          }),
        ];

        setOrders(unified.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      } finally {
        setLoading(false);
      }
    };
    loadOrders();
  }, []);

  const filtered = useMemo(() => {
    let list = orders;
    if (filter === "online") list = list.filter(o => o.type === "online");
    else if (filter === "pos") list = list.filter(o => o.type === "pos");
    else if (filter === "rx") list = list.filter(o => o.hasRx);

    const s = q.trim().toLowerCase();
    if (!s) return list;
    return list.filter(
      (o) =>
        o.id.toLowerCase().includes(s) ||
        o.customerName.toLowerCase().includes(s) ||
        o.phone.includes(s)
    );
  }, [orders, q, filter]);

  const setStatus = async (id: string, status: OrderStatus, type: "pos" | "online") => {
    if (type === "online") {
      try {
        const ok = await setRxOrderStatusApi(id, status as any);
        if (ok) {
          setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
          toast.success(`Order ${id} updated to ${status}`);
        } else {
          toast.error("Failed to update order status");
        }
      } catch {
        toast.error("Error updating order status");
      }
    } else {
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    }
  };

  const goToPrescriptionDashboard = (orderId: string) => {
    router.push(`/staff/prescriptions?orderId=${orderId}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  const rxPendingCount = orders.filter(o => o.hasRx && o.status === "pending").length;

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-indigo-700 to-cyan-600 bg-clip-text text-transparent">
            Orders
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage walk-in POS sales and online customer orders
          </p>
        </div>

        {/* Rx Pending Alert Banner */}
        {rxPendingCount > 0 && (
          <button
            onClick={() => router.push("/staff/prescriptions")}
            className="flex items-center gap-3 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-left hover:bg-rose-100 transition-colors group"
          >
            <div className="h-10 w-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
              <Shield className="h-5 w-5 text-rose-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-rose-900">
                {rxPendingCount} Rx Order{rxPendingCount > 1 ? "s" : ""} Awaiting Review
              </p>
              <p className="text-xs text-rose-600">
                Prescriptions require manual approval before processing
              </p>
            </div>
            <ExternalLink className="h-4 w-4 text-rose-400 group-hover:text-rose-600 transition-colors" />
          </button>
        )}
      </div>

      <Card className="border-cyan-200/40 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-border/80 bg-muted/20 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search order, customer, or phone..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {(["all", "online", "pos", "rx"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wide transition-all ${
                  filter === f
                    ? f === "rx"
                      ? "bg-rose-600 text-white shadow-sm"
                      : "bg-indigo-600 text-white shadow-sm"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {f === "rx" ? "🔬 Rx Only" : f}
              </button>
            ))}
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead>Type</TableHead>
              <TableHead>Order ID</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[52px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((o) => (
              <TableRow
                key={o.id}
                className={`hover:bg-cyan-50/30 ${o.hasRx ? "border-l-2 border-l-rose-300" : ""}`}
              >
                <TableCell>
                  <div className="flex flex-col gap-1">
                    {o.type === "online" ? (
                      <Badge variant="outline" className="gap-1 border-indigo-200 text-indigo-700 w-fit">
                        <Globe className="h-3 w-3" /> Online
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1 border-teal-200 text-teal-700 w-fit">
                        <ShoppingBag className="h-3 w-3" /> POS
                      </Badge>
                    )}
                    {o.hasRx && (
                      <Badge className="gap-1 bg-rose-100 text-rose-700 border-rose-200 border text-[9px] w-fit">
                        <Shield className="h-2.5 w-2.5" /> Rx
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs">{o.id}</TableCell>
                <TableCell>
                  <div className="font-medium text-sm">{o.customerName}</div>
                  <div className="text-[10px] text-muted-foreground">{o.phone}</div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs">
                  {new Date(o.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-xs">{pmLabel(o.paymentMethod)}</TableCell>
                <TableCell className="text-right font-semibold text-teal-700 text-sm">
                  {formatTZS(o.total)}
                </TableCell>
                <TableCell>
                  <Badge className={statusBadge(o.status)}>{o.status}</Badge>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setDetail(o)}>
                        View Details
                      </DropdownMenuItem>

                      {o.type === "online" && (
                        <>
                          {/* Rx Orders: redirect to prescription dashboard for review */}
                          {o.hasRx && o.status === "pending" && (
                            <DropdownMenuItem
                              className="text-rose-700 font-semibold gap-2"
                              onClick={() => goToPrescriptionDashboard(o.id)}
                            >
                              <Shield className="h-4 w-4" />
                              Review Prescription →
                            </DropdownMenuItem>
                          )}

                          {/* Non-Rx online orders: normal processing flow */}
                          {!o.hasRx && o.status === "pending" && (
                            <DropdownMenuItem onClick={() => setStatus(o.id, "processing", "online")}>
                              <PackageCheck className="h-4 w-4 mr-2" /> Accept & Process
                            </DropdownMenuItem>
                          )}

                          {(o.status === "processing") && (
                            <DropdownMenuItem onClick={() => setStatus(o.id, "ready", "online")}>
                              <Truck className="h-4 w-4 mr-2" /> Mark Ready
                            </DropdownMenuItem>
                          )}

                          {o.status === "ready" && (
                            <DropdownMenuItem onClick={() => setStatus(o.id, "delivered", "online")}>
                              <CheckCircle2 className="h-4 w-4 mr-2 text-emerald-600" /> Mark Delivered
                            </DropdownMenuItem>
                          )}

                          {o.status !== "delivered" && o.status !== "cancelled" && (
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => setStatus(o.id, "cancelled", "online")}
                            >
                              <Ban className="h-4 w-4 mr-2" /> Cancel Order
                            </DropdownMenuItem>
                          )}
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}

            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                  No orders found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Order Detail Dialog */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-md border-cyan-200/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Order {detail?.id}
              {detail?.hasRx && (
                <Badge className="bg-rose-100 text-rose-700 border-rose-200 border text-[10px]">
                  <Shield className="h-3 w-3 mr-1" /> Rx Required
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              {detail?.customerName} · {detail?.phone}
            </DialogDescription>
          </DialogHeader>
          {detail && (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type</span>
                <Badge variant="outline">{detail.type === "online" ? "Online" : "In-store POS"}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge className={statusBadge(detail.status)}>{detail.status}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payment</span>
                <span>{pmLabel(detail.paymentMethod)}</span>
              </div>

              {detail.hasRx && (
                <div className="flex items-start gap-2 p-3 bg-rose-50 rounded-lg border border-rose-100">
                  <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-rose-800">Prescription Required</p>
                    <p className="text-xs text-rose-600 mt-0.5">
                      This order contains Rx items. Go to the Prescription Dashboard to approve.
                    </p>
                    <Button
                      size="sm"
                      className="mt-2 bg-rose-600 hover:bg-rose-700 text-white h-7 text-xs"
                      onClick={() => { setDetail(null); goToPrescriptionDashboard(detail.id); }}
                    >
                      <Shield className="h-3 w-3 mr-1.5" /> Open Prescription Dashboard
                    </Button>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <p className="text-xs font-medium text-muted-foreground mb-2">Items</p>
                <ul className="border rounded-lg divide-y bg-muted/10">
                  {detail.items.map((item: any, i: number) => (
                    <li key={i} className="flex justify-between px-3 py-2">
                      <span className="flex items-center gap-2">
                        {item.quantity}× {item.name}
                        {item.requiresPrescription && (
                          <Badge className="bg-rose-50 text-rose-600 border-rose-200 border text-[9px] h-4 px-1">Rx</Badge>
                        )}
                      </span>
                      <span>{formatTZS(item.quantity * (item.price || 0))}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex justify-between font-bold text-base pt-2 border-t">
                <span>Total</span>
                <span className="text-teal-700">{formatTZS(detail.total)}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
