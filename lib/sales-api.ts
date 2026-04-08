import { apiFetchJson } from "@/lib/api-client";
import { getPlatformAccessToken } from "@/lib/platform-auth";

export interface SaleItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Sale {
  id: string;
  pharmacyId: string;
  staffId: string;
  items: SaleItem[];
  totalTzs: number;
  paymentMethod: string;
  createdAt: string;
}

export async function createSale(data: {
  items: SaleItem[];
  totalTzs: number;
  paymentMethod: string;
}): Promise<Sale> {
  const token = getPlatformAccessToken();
  const res = await apiFetchJson<any>("/sales", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify({
      items: data.items,
      total_tzs: data.totalTzs,
      payment_method: data.paymentMethod,
    }),
  });
  return {
    id: res.id,
    pharmacyId: res.pharmacy_id,
    staffId: res.staff_id,
    items: res.items,
    totalTzs: res.total_tzs,
    paymentMethod: res.payment_method,
    createdAt: res.created_at,
  };
}

export async function fetchSales(pharmacyId?: string): Promise<Sale[]> {
  const token = getPlatformAccessToken();
  const url = pharmacyId ? `/sales?pharmacy_id=${pharmacyId}` : "/sales";
  const rows = await apiFetchJson<any[]>(url, {
    method: "GET",
    accessToken: token,
  });
  return rows.map(res => ({
    id: res.id,
    pharmacyId: res.pharmacy_id,
    staffId: res.staff_id,
    items: res.items,
    totalTzs: res.total_tzs,
    paymentMethod: res.payment_method,
    createdAt: res.created_at,
  }));
}
