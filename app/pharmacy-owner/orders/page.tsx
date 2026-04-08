"use client";

import { useMemo, useState, useEffect } from "react";
import { usePlatformAuth } from "@/lib/platform-auth-context";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Search, FileText, XCircle, Truck, CheckCircle2, Package, MapPin, Clock, Eye, RefreshCw, Loader2 } from "lucide-react";
import { fetchRxOrdersStaff, setRxOrderStatusApi, type RxOrder, type RxOrderStatus } from "@/lib/rx-queue";
import { fetchSales, type Sale } from "@/lib/sales-api";
import { formatTZS } from "@/lib/mock-data";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type UnifiedOrder = (RxOrder & { type: "rx_order" }) | (Sale & { type: "sale" });

function statusBadge(status: RxOrderStatus | "sale") {
  switch (status) {
    case "approved":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "processing":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "ready":
      return "bg-sky-100 text-sky-800 border-sky-200";
    case "delivered":
      return "bg-green-100 text-green-800 border-green-200";
    case "pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "rejected":
    case "cancelled":
      return "bg-red-100 text-red-800 border-red-200";
    case "sale":
      return "bg-blue-100 text-blue-800 border-blue-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
}

export default function OrdersPage() {
  const { session, isLoading: isAuthLoading } = usePlatformAuth();
  const [q, setQ] = useState("");
  const [orders, setOrders] = useState<UnifiedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<UnifiedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!session?.pharmacyId) {
      setError("Pharmacy ID not available. Please ensure you are logged in as a pharmacy owner.");
      setLoading(false);
      return;
    }
    loadOrders(session.pharmacyId);
  }, [session?.pharmacyId, isAuthLoading]);

  const loadOrders = async (pharmacyId: string) => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch both Rx orders and Sales for a unified view
      const [rxData, salesData] = await Promise.allSettled([
        fetchRxOrdersStaff(pharmacyId),
        fetchSales(pharmacyId)
      ]);

      const rxOrders: UnifiedOrder[] = rxData.status === 'fulfilled' 
        ? rxData.value.map(o => ({ ...o, type: "rx_order" as const }))
        : [];
      
      const sales: UnifiedOrder[] = salesData.status === 'fulfilled'
        ? salesData.value.map(s => ({ ...s, type: "sale" as const }))
        : [];

      if (rxData.status === 'rejected') {
        console.error("Failed to load RX orders:", rxData.reason);
        toast.error("Could not load online orders");
      }
      if (salesData.status === 'rejected') {
        console.error("Failed to load sales:", salesData.reason);
        toast.error("Could not load POS sales");
      }

      const unified = [...rxOrders, ...sales].sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setOrders(unified);
    } catch (err) {
      console.error("Unified load error:", err);
      toast.error("Failed to load orders");
      setError("Failed to load orders. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return orders.filter((o) => {
      if (!query) return true;
      const customerIdentifier = o.type === "rx_order" ? o.customerName : o.customerUsername;
      return (
        o.id.toLowerCase().includes(query) ||
        customerIdentifier.toLowerCase().includes(query) ||
        (o.type === "rx_order" && o.status.toLowerCase().includes(query))
      );
    });
  }, [orders, q]);

  const openOrderDetails = (order: UnifiedOrder) => {
    setSelectedOrder(order);
    setInvoiceOpen(true);
  };

  const updateStatus = async (orderId: string, next: RxOrderStatus) => {
    const orderToUpdate = orders.find(o => o.id === orderId);
    if (!orderToUpdate || orderToUpdate.type !== "rx_order") {
      toast.error("Cannot update status for this type of order.");
      return;
    }
    if (!session?.pharmacyId) {
      toast.error("Pharmacy ID not available. Cannot update order status.");
      return;
    }
    try {
      const ok = await setRxOrderStatusApi(orderId, next, undefined, session.pharmacyId);
      if (ok) {
        toast.success(`Order marked as ${next}`);
        loadOrders(session.pharmacyId);
      } else {
        toast.error("Failed to update status");
      }
    } catch (err) {
      toast.error("Error updating status");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Orders & Fulfillment</h1>
          <p className="mt-2 text-muted-foreground">Manage customer orders and track delivery status.</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={loadOrders}>
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          Sync
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 border-l-4 border-l-yellow-500">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Pending Approval</p>
          <p className="text-2xl font-bold mt-1">{orders.filter((o) => o.status === "pending").length}</p>
        </Card>
        <Card className="p-4 border-l-4 border-l-emerald-500">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Approved</p>
          <p className="text-2xl font-bold mt-1">{orders.filter((o) => o.status === "approved").length}</p>
        </Card>
        <Card className="p-4 border-l-4 border-l-red-500">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Rejected</p>
          <p className="text-2xl font-bold mt-1">{orders.filter((o) => o.status === "rejected").length}</p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search orders by id, customer, or status..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="w-10 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-emerald-500" />
                </TableCell>
              </TableRow>
            ) : filtered.length > 0 ? (
              filtered.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium text-xs">{o.id}</TableCell>
                  <TableCell className="text-sm font-semibold">
                    {o.type === "rx_order" ? o.customerName : o.customerUsername}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(o.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Badge className={cn("px-2 py-0.5 font-bold border", statusBadge(o.type === "rx_order" ? o.status : "sale"))}>
                      {o.type === "rx_order" ? o.status.toUpperCase() : "SALE"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-bold">{formatTZS(o.totalTZS)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="gap-2 h-8"
                        onClick={() => openOrderDetails(o)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                      {o.type === "rx_order" && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            {o.status === "pending" && (
                              <>
                                <DropdownMenuItem
                                  className="cursor-pointer gap-2 text-amber-600 font-bold"
                                  onClick={() => updateStatus(o.id, "processing")}
                                >
                                  <Clock className="h-4 w-4" />
                                  Accept & Process
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="cursor-pointer gap-2 text-red-600"
                                  onClick={() => updateStatus(o.id, "rejected")}
                                >
                                  <XCircle className="h-4 w-4" />
                                  Reject Order
                                </DropdownMenuItem>
                              </>
                            )}
                            {(o.status === "processing" || o.status === "approved") && (
                              <DropdownMenuItem
                                className="cursor-pointer gap-2 text-sky-600 font-bold"
                                onClick={() => updateStatus(o.id, "ready")}
                              >
                                <Truck className="h-4 w-4" />
                                Mark Ready
                              </DropdownMenuItem>
                            )}
                            {o.status === "ready" && (
                              <DropdownMenuItem
                                className="cursor-pointer gap-2 text-emerald-600 font-bold"
                                onClick={() => updateStatus(o.id, "delivered")}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                Mark Delivered
                              </DropdownMenuItem>
                            )}
                            {o.status !== "delivered" && o.status !== "cancelled" && o.status !== "rejected" && (
                              <DropdownMenuItem
                                className="cursor-pointer gap-2 text-red-600"
                                onClick={() => updateStatus(o.id, "cancelled")}
                              >
                                <XCircle className="h-4 w-4" />
                                Cancel Order
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem className="cursor-pointer gap-2" onClick={() => openOrderDetails(o)}>
                              <FileText className="h-4 w-4" />
                              Generate Invoice
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="py-20 text-center text-muted-foreground">
                  No orders found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog
        open={invoiceOpen}
        onOpenChange={(open) => {
          setInvoiceOpen(open);
          if (!open) setSelectedOrder(null);
        }}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Order Details & Invoice
            </DialogTitle>
            <DialogDescription>Full breakdown of order fulfillment and payment status.</DialogDescription>
          </DialogHeader>

          {selectedOrder ? (
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-4 bg-muted/20 border-border">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                    {selectedOrder.type === "rx_order" ? "Customer" : "Staff / POS Sale"}
                  </p>
                  <p className="font-bold text-foreground mt-1 flex items-center gap-2">
                    <Package className="h-4 w-4 text-blue-500" />
                    {selectedOrder.type === "rx_order" ? selectedOrder.customerName : selectedOrder.customerUsername}
                  </p>
                  {selectedOrder.type === "rx_order" && (
                    <p className="text-[10px] text-muted-foreground mt-1">{selectedOrder.customerPhone}</p>
                  )}
                </Card>
                <Card className="p-4 bg-muted/20 border-border">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                    Status / Payment
                  </p>
                  <div className="mt-1 flex flex-col gap-1">
                    <Badge className={cn("w-fit px-2 py-0 font-bold", statusBadge(selectedOrder.type === "rx_order" ? selectedOrder.status : "sale"))}>
                      {selectedOrder.type === "rx_order" ? selectedOrder.status.toUpperCase() : "COMPLETED"}
                    </Badge>
                    {selectedOrder.type === "rx_order" && (
                      <p className="text-[10px] text-muted-foreground">
                        {selectedOrder.paymentRecords.length > 0 ? "Paid Offline" : "Awaiting Payment"}
                      </p>
                    )}
                    {selectedOrder.type === "sale" && (
                      <p className="text-[10px] text-muted-foreground">
                        Paid by {selectedOrder.paymentMethod}
                      </p>
                    )}
                  </div>
                </Card>
                <Card className="p-4 bg-muted/20 border-border">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Order Total</p>
                  <p className="text-xl font-bold text-blue-700 mt-1">{formatTZS(selectedOrder.totalTZS)}</p>
                </Card>
              </div>

              <div className="rounded-xl border border-border overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Item Name</TableHead>
                      <TableHead className="w-24 text-right">Qty</TableHead>
                      <TableHead className="w-40 text-right">Line total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedOrder.items.map((it) => (
                      <TableRow key={it.productId || it.id}>
                        <TableCell className="font-medium">
                          {it.name}
                          {"requiresPrescription" in it && it.requiresPrescription && (
                            <Badge variant="outline" className="ml-2 text-[8px] text-red-600 border-red-100">
                              Rx Required
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{it.quantity}</TableCell>
                        <TableCell className="text-right tabular-nums font-bold">
                          {formatTZS(it.price * it.quantity)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h4 className="text-sm font-bold flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-red-500" />
                    Order Info
                  </h4>
                  <div className="p-4 rounded-lg border border-border bg-muted/10 space-y-4 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Created:</span>
                      <span className="font-medium">{new Date(selectedOrder.createdAt).toLocaleString()}</span>
                    </div>
                    {selectedOrder.type === "rx_order" && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Prescription:</span>
                        <span className="font-medium">{selectedOrder.prescriptionFileName || "None provided"}</span>
                      </div>
                    )}
                    {selectedOrder.type === "sale" && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Staff ID:</span>
                        <span className="font-medium">{selectedOrder.staffId}</span>
                      </div>
                    )}
                  </div>
                </div>

                {selectedOrder.type === "rx_order" && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold flex items-center gap-2">
                      <Clock className="h-4 w-4 text-orange-500" />
                      Staff Note
                    </h4>
                    <div className="p-4 rounded-lg border border-border bg-yellow-50/30 min-h-[100px]">
                      <p className="text-xs text-yellow-800 italic">
                        {selectedOrder.staffNote || "No internal notes for this order."}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
