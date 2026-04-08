/**
 * Prescription / online order queue: localStorage demo, or FastAPI when `NEXT_PUBLIC_API_BASE_URL` is set.
 * Payments are not processed in-app — customer pays staff directly (cash, M-Pesa, etc.).
 */

import { isApiConfigured } from "@/lib/api-config";
import { apiFetchJson } from "@/lib/api-client";
import { getPlatformAccessToken } from "@/lib/platform-auth";
import { getCustomerAccessToken } from "@/lib/customer-token";

// Prescription status and queue management
const STORAGE_KEY = "medicare_rx_order_queue";
export type RxOrderStatus = "pending" | "approved" | "processing" | "ready" | "delivered" | "rejected" | "cancelled";

export interface RxOrderLine {
  productId: string;
  name: string;
  quantity: number;
  sellPackageId: string;
  requiresPrescription: boolean;
}

/** How the customer paid the pharmacy (outside the app); this row is the in-app audit log. */
export type LoggedPaymentMethod = "cash" | "mpesa" | "tigopesa" | "airtel_money" | "bank" | "other";

export interface OrderPaymentRecord {
  id: string;
  recordedAt: string;
  method: LoggedPaymentMethod;
  amountTZS: number;
  /** e.g. M-Pesa confirmation code, receipt number */
  referenceNote?: string;
}

export interface RxOrder {
  id: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerUsername: string;
  pharmacySubdomain?: string;
  items: RxOrderLine[];
  prescriptionFileName: string;
  prescriptionFileUrl?: string;
  totalTZS: number;
  status: RxOrderStatus;
  staffNote?: string;
  /** Payments collected offline but stored in-app for records / audit */
  paymentRecords: OrderPaymentRecord[];
  /** Audit trail - when this prescription was archived for record keeping */
  archivedAt?: string;
  /** Audit trail - who archived this prescription */
  archivedBy?: string;
}

function normalizeOrder(raw: unknown): RxOrder {
  const o = raw as Record<string, unknown>;
  const paymentRecords = Array.isArray(o.paymentRecords)
    ? (o.paymentRecords as OrderPaymentRecord[])
    : [];
  return { ...(o as unknown as RxOrder), paymentRecords };
}

function readAll(): RxOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown[];
    return Array.isArray(parsed) ? parsed.map(normalizeOrder) : [];
  } catch {
    return [];
  }
}

function writeAll(orders: RxOrder[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

export function sumPaymentsForOrder(o: Pick<RxOrder, "paymentRecords">): number {
  return (o.paymentRecords ?? []).reduce((s, p) => s + (Number(p.amountTZS) || 0), 0);
}

export function getArchivedPrescriptions(): RxOrder[] {
  return getRxOrders().filter((o) => o.archivedAt && (o.status === "approved" || o.status === "delivered"));
}

export function getPrescriptionAuditTrail(orderId: string): {
  order: RxOrder | null;
  auditLog: {
    action: string;
    timestamp: string;
    user?: string;
    details: string;
  }[];
} {
  const order = getRxOrders().find((o) => o.id === orderId);
  if (!order) {
    return { order: null, auditLog: [] };
  }

  const auditLog = [
    {
      action: "created",
      timestamp: order.createdAt,
      details: `Prescription order created for ${order.customerName}`,
    },
  ];

  if (order.archivedAt) {
    auditLog.push({
      action: "archived",
      timestamp: order.archivedAt,
      user: order.archivedBy,
      details: "Prescription archived for audit compliance",
    });
  }

  if (order.staffNote) {
    auditLog.push({
      action: "staff_note",
      timestamp: order.createdAt, // Would be better with actual note timestamp
      details: order.staffNote,
    });
  }

  order.paymentRecords.forEach((payment) => {
    auditLog.push({
      action: "payment_logged",
      timestamp: payment.recordedAt,
      details: `${paymentMethodLabel(payment.method)} payment of TZS ${payment.amountTZS.toLocaleString()} recorded${payment.referenceNote ? ` (Ref: ${payment.referenceNote})` : ""}`,
    });
  });

  return { order, auditLog };
}

export function getRxOrders(): RxOrder[] {
  return readAll().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getPendingRxOrders(): RxOrder[] {
  return getRxOrders().filter((o) => o.status === "pending");
}

export function getRxOrdersForCustomer(username: string): RxOrder[] {
  const u = username.trim().toLowerCase();
  return getRxOrders().filter((o) => o.customerUsername.toLowerCase() === u);
}

export function submitRxOrder(input: {
  customerName: string;
  customerPhone: string;
  customerUsername: string;
  pharmacySubdomain?: string;
  items: RxOrderLine[];
  prescriptionFileName: string;
  prescriptionFileUrl?: string;
  totalTZS: number;
}): RxOrder {
  const order: RxOrder = {
    id: `RX-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    status: "pending",
    paymentRecords: [],
    ...input,
  };
  const all = readAll();
  all.unshift(order);
  writeAll(all);
  return order;
}

export function setRxOrderStatus(id: string, status: RxOrderStatus, staffNote?: string, archivedBy?: string): boolean {
  const all = readAll();
  const idx = all.findIndex((o) => o.id === id);
  if (idx < 0) return false;
  
  const updatedOrder = {
    ...all[idx],
    status,
    staffNote: staffNote?.trim() || all[idx].staffNote,
  };

  // Automatically archive prescription when approved for audit purposes
  if (status === "approved" && !updatedOrder.archivedAt) {
    updatedOrder.archivedAt = new Date().toISOString();
    updatedOrder.archivedBy = archivedBy || "system";
    console.log(`Prescription ${id} archived for audit at ${updatedOrder.archivedAt}`);
  }

  all[idx] = updatedOrder;
  writeAll(all);
  return true;
}

/**
 * Log a payment that already happened between customer and staff (cash desk, personal M-Pesa, etc.).
 */
export function addOrderPaymentRecord(
  orderId: string,
  input: {
    method: LoggedPaymentMethod;
    amountTZS: number;
    referenceNote?: string;
  }
): boolean {
  const amount = Math.floor(Number(input.amountTZS));
  if (!Number.isFinite(amount) || amount <= 0) return false;

  const all = readAll();
  const idx = all.findIndex((o) => o.id === orderId);
  if (idx < 0) return false;

  const rec: OrderPaymentRecord = {
    id: `PAY-${Date.now().toString(36).toUpperCase()}`,
    recordedAt: new Date().toISOString(),
    method: input.method,
    amountTZS: amount,
    referenceNote: input.referenceNote?.trim() || undefined,
  };

  const paymentRecords = [...(all[idx].paymentRecords ?? []), rec];
  all[idx] = { ...all[idx], paymentRecords };
  writeAll(all);
  return true;
}

export function paymentMethodLabel(m: LoggedPaymentMethod): string {
  switch (m) {
    case "cash":
      return "Cash";
    case "mpesa":
      return "M-Pesa";
    case "tigopesa":
      return "Tigo Pesa";
    case "airtel_money":
      return "Airtel Money";
    case "bank":
      return "Bank transfer";
    default:
      return "Other";
  }
}

// --- API (FastAPI) ---

function mapPaymentRecord(raw: Record<string, unknown>): OrderPaymentRecord {
  return {
    id: String(raw.id ?? ""),
    recordedAt: String(raw.recordedAt ?? raw.recorded_at ?? ""),
    method: raw.method as LoggedPaymentMethod,
    amountTZS: Number(raw.amountTZS ?? raw.amount_tzs ?? 0),
    referenceNote:
      raw.referenceNote != null
        ? String(raw.referenceNote)
        : raw.reference_note != null
          ? String(raw.reference_note)
          : undefined,
  };
}

function mapLine(raw: Record<string, unknown>): RxOrderLine {
  return {
    productId: String(raw.productId ?? raw.product_id ?? ""),
    name: String(raw.name ?? ""),
    quantity: Number(raw.quantity ?? 0),
    sellPackageId: String(raw.sellPackageId ?? raw.sell_package_id ?? "base"),
    requiresPrescription: Boolean(raw.requiresPrescription ?? raw.requires_prescription),
  };
}

export function mapRxOrderFromApi(raw: Record<string, unknown>): RxOrder {
  const itemsRaw = Array.isArray(raw.items) ? raw.items : [];
  const payRaw = Array.isArray(raw.paymentRecords)
    ? raw.paymentRecords
    : Array.isArray(raw.payment_records)
      ? raw.payment_records
      : [];
  return {
    id: String(raw.id),
    createdAt: String(raw.createdAt ?? raw.created_at ?? ""),
    customerName: String(raw.customerName ?? raw.customer_name ?? ""),
    customerPhone: String(raw.customerPhone ?? raw.customer_phone ?? ""),
    customerUsername: String(raw.customerUsername ?? raw.customer_username ?? ""),
    pharmacySubdomain: raw.pharmacySubdomain != null
      ? String(raw.pharmacySubdomain)
      : raw.pharmacy_subdomain != null
        ? String(raw.pharmacy_subdomain)
        : undefined,
    items: itemsRaw.map((x) => mapLine(x as Record<string, unknown>)),
    prescriptionFileName: String(raw.prescriptionFileName ?? raw.prescription_file_name ?? ""),
    prescriptionFileUrl: String(raw.prescriptionFileUrl ?? raw.prescription_file_url ?? ""),
    totalTZS: Number(raw.totalTZS ?? raw.total_tzs ?? 0),
    status: raw.status as RxOrderStatus,
    staffNote:
      raw.staffNote != null
        ? String(raw.staffNote)
        : raw.staff_note != null
          ? String(raw.staff_note)
          : undefined,
    paymentRecords: payRaw.map((x) => mapPaymentRecord(x as Record<string, unknown>)),
  };
}

export async function fetchRxOrdersStaff(pharmacyId?: string): Promise<RxOrder[]> {
  if (!isApiConfigured()) return getRxOrders();
  const token = getPlatformAccessToken();
  if (!token) return getRxOrders();
  const url = pharmacyId ? `/rx-orders?pharmacy_id=${pharmacyId}` : "/rx-orders";
  const rows = await apiFetchJson<unknown[]>(url, {
    method: "GET",
    accessToken: token,
  });
  return rows.map((r) => mapRxOrderFromApi(r as Record<string, unknown>));
}

export async function fetchRxOrdersCustomer(): Promise<RxOrder[]> {
  if (!isApiConfigured()) return [];
  const token = getCustomerAccessToken();
  if (!token) return [];
  const rows = await apiFetchJson<unknown[]>("/rx-orders/my", {
    method: "GET",
    accessToken: token,
  });
  return rows.map((r) => mapRxOrderFromApi(r as Record<string, unknown>));
}

export async function submitRxOrderApi(
  customerToken: string,
  input: Parameters<typeof submitRxOrder>[0]
): Promise<RxOrder> {
  const body = {
    customer_name: input.customerName,
    customer_phone: input.customerPhone,
    customer_username: input.customerUsername,
    pharmacy_subdomain: (input.pharmacySubdomain ?? "medicare").trim().toLowerCase(),
    items: input.items.map((i) => ({
      productId: i.productId,
      name: i.name,
      quantity: i.quantity,
      sellPackageId: i.sellPackageId,
      requiresPrescription: i.requiresPrescription,
    })),
    prescription_file_name: input.prescriptionFileName,
    prescription_file_url: input.prescriptionFileUrl || "",
    total_tzs: Math.floor(input.totalTZS),
  };
  const raw = await apiFetchJson<Record<string, unknown>>("/rx-orders", {
    method: "POST",
    accessToken: customerToken,
    body: JSON.stringify(body),
  });
  return mapRxOrderFromApi(raw);
}

export async function setRxOrderStatusApi(
  orderId: string,
  status: RxOrderStatus,
  staffNote?: string,
  pharmacyId?: string
): Promise<boolean> {
  if (!isApiConfigured()) return setRxOrderStatus(orderId, status, staffNote);
  const token = getPlatformAccessToken();
  if (!token) return false;
  try {
    const url = pharmacyId
      ? `/rx-orders/${encodeURIComponent(orderId)}/status?pharmacy_id=${pharmacyId}`
      : `/rx-orders/${encodeURIComponent(orderId)}/status`;
    await apiFetchJson(url, {
      method: "PATCH",
      accessToken: token,
      body: JSON.stringify({ status, staff_note: staffNote?.trim() || null }),
    });
    return true;
  } catch {
    return false;
  }
}

export async function addOrderPaymentRecordApi(
  orderId: string,
  input: {
    method: LoggedPaymentMethod;
    amountTZS: number;
    referenceNote?: string;
  },
  pharmacyId?: string
): Promise<boolean> {
  if (!isApiConfigured()) return addOrderPaymentRecord(orderId, input);
  const token = getPlatformAccessToken();
  if (!token) return false;
  try {
    const url = pharmacyId
      ? `/rx-orders/${encodeURIComponent(orderId)}/payments?pharmacy_id=${pharmacyId}`
      : `/rx-orders/${encodeURIComponent(orderId)}/payments`;
    await apiFetchJson(url, {
      method: "POST",
      accessToken: token,
      body: JSON.stringify({
        method: input.method,
        amount_tzs: Math.floor(input.amountTZS),
        reference_note: input.referenceNote?.trim() || null,
      }),
    });
    return true;
  } catch {
    return false;
  }
}
