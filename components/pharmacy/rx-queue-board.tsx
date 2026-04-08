"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  fetchRxOrdersStaff,
  getRxOrders,
  setRxOrderStatus,
  setRxOrderStatusApi,
  sumPaymentsForOrder,
  type RxOrder,
  type RxOrderStatus,
} from "@/lib/rx-queue";
import { isApiConfigured } from "@/lib/api-config";
import { getApiBaseUrl } from "@/lib/api-config";
import { formatTZS } from "@/lib/mock-data";
import { OrderPaymentPanel } from "@/components/pharmacy/order-payment-panel";
import { FileText, Shield, CheckCircle2, XCircle, Clock, User, Phone, RefreshCw, Truck, AlertTriangle, ZoomIn, ImageOff } from "lucide-react";
import { toast } from "sonner";

function statusBadge(status: RxOrderStatus) {
  switch (status) {
    case "pending":
      return (
        <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 gap-1">
          <Clock className="h-3 w-3" />
          Pending review
        </Badge>
      );
    case "approved":
      return (
        <Badge className="bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 gap-1">
          <CheckCircle2 className="h-3 w-3" />
          Approved
        </Badge>
      );
    case "processing":
      return (
        <Badge className="bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200 gap-1">
          <RefreshCw className="h-3 w-3" />
          Processing
        </Badge>
      );
    case "ready":
      return (
        <Badge className="bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200 gap-1">
          <Truck className="h-3 w-3" />
          Ready
        </Badge>
      );
    case "delivered":
      return (
        <Badge className="bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200 gap-1">
          <CheckCircle2 className="h-3 w-3" />
          Delivered
        </Badge>
      );
    case "rejected":
      return (
        <Badge variant="destructive" className="gap-1">
          <XCircle className="h-3 w-3" />
          Rejected
        </Badge>
      );
    case "cancelled":
      return (
        <Badge variant="outline" className="text-muted-foreground gap-1 border-dashed">
          <XCircle className="h-3 w-3" />
          Cancelled
        </Badge>
      );
  }
}

type Variant = "staff" | "owner";

// Helper function to construct proper image URL
function getPrescriptionImageUrl(fileUrl: string | null | undefined): string | null {
  if (!fileUrl) return null;
  
  console.log('Original URL:', fileUrl);
  
  // If it's already an absolute URL (starts with http)
  if (fileUrl.startsWith('http')) {
    return fileUrl;
  }
  
  // If it's a relative path starting with /api/prescriptions/
  if (fileUrl.startsWith('/api/prescriptions/')) {
    return fileUrl;
  }
  
  // Extract filename from various path formats
  let filename = '';
  if (fileUrl.includes('/')) {
    filename = fileUrl.split('/').pop() || '';
  } else {
    filename = fileUrl;
  }
  
  // Clean up filename (remove query params if any)
  filename = filename.split('?')[0];
  
  if (!filename) return null;
  
  // Construct proper API URL
  const apiUrl = `/api/prescriptions/files/${encodeURIComponent(filename)}`;
  console.log('Constructed URL:', apiUrl);
  
  return apiUrl;
}

// Image component with loading and error states
function PrescriptionImage({ imageUrl, fileName }: { imageUrl: string | null; fileName?: string }) {
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  if (!imageUrl || imageError) {
    return (
      <div className="flex flex-col items-center justify-center h-40 bg-gray-100 dark:bg-gray-800 rounded-lg">
        <ImageOff className="h-12 w-12 text-gray-400 mb-2" />
        <p className="text-sm text-gray-500">Unable to load image</p>
        {fileName && <p className="text-xs text-gray-400 mt-1">{fileName}</p>}
        <p className="text-xs text-gray-400 mt-2">Please check file format and try again</p>
      </div>
    );
  }
  
  return (
    <div className="relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-lg">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
        </div>
      )}
      <img
        src={imageUrl}
        alt={`Prescription: ${fileName || 'uploaded file'}`}
        className="w-full h-40 object-contain rounded-lg bg-gray-50 dark:bg-gray-900"
        onLoad={() => {
          console.log('Image loaded successfully:', imageUrl);
          setIsLoading(false);
          setImageError(false);
        }}
        onError={(e) => {
          console.error('Failed to load image:', imageUrl);
          console.error('Error event:', e);
          setIsLoading(false);
          setImageError(true);
        }}
        style={{ display: isLoading ? 'none' : 'block' }}
      />
    </div>
  );
}

export function RxQueueBoard({ variant, highlightOrderId }: { variant: Variant; highlightOrderId?: string }) {
  const [orders, setOrders] = useState<RxOrder[]>([]);
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [highlighted, setHighlighted] = useState<string | undefined>(highlightOrderId);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const apiBase = getApiBaseUrl();

  const refresh = useCallback(() => {
    if (isApiConfigured()) {
      void fetchRxOrdersStaff()
        .then(setOrders)
        .catch(() => setOrders(getRxOrders()));
    } else {
      setOrders(getRxOrders());
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Auto-clear highlight after 3s
  useEffect(() => {
    if (!highlighted) return;
    const t = setTimeout(() => setHighlighted(undefined), 4000);
    return () => clearTimeout(t);
  }, [highlighted]);

  // Scroll to highlighted order
  useEffect(() => {
    if (!highlighted) return;
    const el = document.getElementById(`rx-order-${highlighted}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlighted, orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const hasPrescriptionFile = !!o.prescriptionFileName;
      const hasRxItems = o.items.some((i) => i.requiresPrescription);
      return hasPrescriptionFile || hasRxItems;
    });
  }, [orders]);

  const pending = filteredOrders.filter((o) => o.status === "pending");
  const history = filteredOrders.filter((o) => o.status !== "pending");

  const act = (id: string, status: RxOrderStatus) => {
    const note = noteById[id]?.trim();
    void (async () => {
      const ok = isApiConfigured()
        ? await setRxOrderStatusApi(id, status, note)
        : setRxOrderStatus(id, status, note, "staff"); // Pass staff info for audit
      if (!ok) {
        toast.error("Could not update order");
        return;
      }
      toast.success(status === "approved" ? "Prescription approved and archived" : "Order rejected");
      refresh();
      setNoteById((m) => ({ ...m, [id]: "" }));
    })();
  };

  const title = variant === "owner" ? "Prescription oversight" : "Prescription queue";
  const subtitle =
    variant === "owner"
      ? "Approve orders, then log payments customers pay in person or via their own mobile money — the app stores each payment for audit (demo: this browser only)."
      : "Approve Rx orders after verifying uploads. Payments are not processed in-app: record what the customer paid staff (cash, M-Pesa, etc.) so totals stay on file.";

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <Shield className="h-8 w-8 text-teal-600" />
            {title}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-xl">{subtitle}</p>
        </div>
        <Button type="button" variant="outline" className="gap-2 shrink-0" onClick={refresh}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <Card className="p-4 border-teal-200/50 bg-gradient-to-r from-teal-50/50 to-cyan-50/30 dark:from-teal-950/20 dark:to-cyan-950/10">
        <p className="text-sm font-medium text-teal-900 dark:text-teal-100">
          {pending.length} pending · {history.length} decided (this device)
        </p>
      </Card>

      {/* Pending orders section with scrolling */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2 sticky top-0 bg-background/95 backdrop-blur-sm py-2 z-10">
          <Clock className="h-5 w-5 text-amber-600" />
          Awaiting review
        </h2>
        {pending.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground border-dashed">
            No pending prescription orders. Customers submit from checkout when their cart includes Rx items.
          </Card>
        ) : (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
            {pending.map((o) => {
              const imageUrl = getPrescriptionImageUrl(o.prescriptionFileUrl);
              const fullImageUrl = imageUrl ? getPrescriptionImageUrl(o.prescriptionFileUrl) : null;
              
              return (
                <Card
                  key={o.id}
                  id={`rx-order-${o.id}`}
                  className={`p-4 md:p-5 shadow-sm bg-card/95 backdrop-blur-sm space-y-4 transition-all duration-700 ${
                    highlighted === o.id
                      ? "border-rose-400 ring-2 ring-rose-400 ring-offset-2 bg-rose-50/40"
                      : "border-amber-200/60"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-muted-foreground">{o.id}</p>
                      <p className="font-semibold text-lg mt-1">{statusBadge(o.status)}</p>
                      <div className="mt-3 space-y-1 text-sm">
                        <p className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          {o.customerName}{" "}
                          <span className="text-muted-foreground">(@{o.customerUsername})</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          {o.customerPhone}
                        </p>
                        {o.pharmacySubdomain ? (
                          <p className="text-xs text-muted-foreground">Store: {o.pharmacySubdomain}</p>
                        ) : null}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Order total</p>
                      <p className="text-xl font-bold text-teal-700 dark:text-teal-400">{formatTZS(o.totalTZS)}</p>
                      <p className="text-xs text-muted-foreground mt-1">{new Date(o.createdAt).toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="rounded-lg border bg-muted/30 p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Lines</p>
                    <ul className="text-sm space-y-1">
                      {o.items.map((line, i) => (
                        <li key={i} className="flex justify-between gap-2">
                          <span>
                            {line.quantity}× {line.name}
                            {line.requiresPrescription ? (
                              <Badge variant="outline" className="ml-2 text-[10px] border-rose-300 text-rose-800">
                                Rx
                              </Badge>
                            ) : null}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 sm:items-start">
                    {o.prescriptionFileUrl ? (
                      <div className="flex-1 rounded-lg border border-teal-300/60 bg-teal-50/40 dark:bg-teal-950/20 p-3 space-y-2">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-teal-600 shrink-0" />
                            <p className="text-sm font-medium">Prescription Upload</p>
                          </div>
                          {imageUrl && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => setPreviewImage(fullImageUrl)}
                            >
                              <ZoomIn className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                        <div
                          className="relative rounded-lg overflow-hidden border border-teal-200 cursor-pointer group"
                          onClick={() => imageUrl && setPreviewImage(fullImageUrl)}
                        >
                          <PrescriptionImage 
                            imageUrl={imageUrl} 
                            fileName={o.prescriptionFileName || "Uploaded file"}
                          />
                          {imageUrl && !imageUrl.includes('error') && (
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                              <span className="opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs font-bold bg-black/60 px-3 py-1.5 rounded-full">
                                Click to view full size
                              </span>
                            </div>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {o.prescriptionFileName || "Uploaded file"}
                        </p>
                      </div>
                    ) : (
                      <div className="flex-1 rounded-lg border border-dashed border-teal-300/60 bg-teal-50/40 dark:bg-teal-950/20 p-4 flex items-center gap-3">
                        <FileText className="h-10 w-10 text-teal-600 shrink-0" />
                        <div>
                          <p className="text-sm font-medium">Prescription file</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{o.prescriptionFileName || "No file uploaded"}</p>
                          <p className="text-[11px] text-muted-foreground mt-2">
                            No image URL available — customer may have submitted offline.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Staff note (optional)</label>
                    <Textarea
                      placeholder="e.g. Matched to Dr. Juma's stamp, 7-day course"
                      value={noteById[o.id] ?? ""}
                      onChange={(e) => setNoteById((m) => ({ ...m, [o.id]: e.target.value }))}
                      className="mt-1 min-h-[72px] resize-y"
                    />
                  </div>

                  <OrderPaymentPanel order={o} onRecorded={refresh} />

                  <div className="flex flex-wrap gap-2">
                    <Button type="button" className="bg-emerald-600 hover:bg-emerald-700 gap-2" onClick={() => act(o.id, "approved")}>
                      <CheckCircle2 className="h-4 w-4" />
                      Approve & allow pickup
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="text-rose-700 border-rose-300 gap-2"
                      onClick={() => act(o.id, "rejected")}
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {history.length > 0 ? (
        <section className="space-y-3 pt-4 border-t">
          <h2 className="text-lg font-semibold text-muted-foreground">Recent decisions & payments</h2>
          <p className="text-xs text-muted-foreground">
            Log additional payments anytime — customer and staff settle outside the app; entries here are your audit trail.
          </p>
          <div className="space-y-4 max-h-[min(80vh,720px)] overflow-y-auto pr-1 custom-scrollbar">
            {history.slice(0, 20).map((o) => {
              const paid = sumPaymentsForOrder(o);
              return (
                <Card key={o.id} className="p-4 space-y-3 border-border/80">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-muted-foreground">{o.id}</p>
                      <p className="font-medium">{o.customerName}</p>
                      <div className="mt-1">{statusBadge(o.status)}</div>
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-muted-foreground text-xs">Order / logged</p>
                      <p className="font-semibold">
                        {formatTZS(o.totalTZS)}{" "}
                        <span className="text-teal-600 dark:text-teal-400">/ {formatTZS(paid)}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                  <OrderPaymentPanel order={o} onRecorded={refresh} />
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Full-size prescription image preview modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-5xl max-h-[90vh] w-full">
            <img
              src={previewImage}
              alt="Prescription full view"
              className="w-full h-auto max-h-[85vh] object-contain rounded-lg shadow-2xl"
              onError={(e) => {
                console.error('Failed to load preview image:', previewImage);
                toast.error('Failed to load full-size image');
                setPreviewImage(null);
              }}
            />
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-3 right-3 h-10 w-10 rounded-full bg-white/90 flex items-center justify-center text-slate-800 shadow-lg hover:bg-white transition-colors z-10"
              aria-label="Close preview"
            >
              ✕
            </button>
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/50 text-white text-xs px-3 py-1 rounded-full">
              Click anywhere or press ESC to close
            </div>
          </div>
        </div>
      )}

      {/* Add custom scrollbar styles */}
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #888;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #555;
        }
      `}</style>
    </div>
  );
}