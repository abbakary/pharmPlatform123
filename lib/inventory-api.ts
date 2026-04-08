import { apiFetchJson } from "@/lib/api-client";
import { getPlatformAccessToken } from "@/lib/platform-auth";
import { apiProductToProduct, type ApiProductJson } from "@/lib/product-mapper";
import type { Product } from "@/lib/mock-data";
import { getApiBaseUrl } from "@/lib/api-config";
export { getApiBaseUrl };

export async function fetchInventory(): Promise<Product[]> {
  const token = getPlatformAccessToken();
  const rows = await apiFetchJson<ApiProductJson[]>("/products", {
    method: "GET",
    accessToken: token,
  });
  return rows.map(apiProductToProduct);
}

export async function createProduct(data: any): Promise<Product> {
  const token = getPlatformAccessToken();
  const res = await apiFetchJson<ApiProductJson>("/products", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(data),
  });
  return apiProductToProduct(res);
}

export async function updateProduct(id: string, data: any): Promise<Product> {
  const token = getPlatformAccessToken();
  const res = await apiFetchJson<ApiProductJson>(`/products/${id}`, {
    method: "PATCH",
    accessToken: token,
    body: JSON.stringify(data),
  });
  return apiProductToProduct(res);
}

export async function deleteProduct(id: string): Promise<void> {
  const token = getPlatformAccessToken();
  await apiFetchJson(`/products/${id}`, {
    method: "DELETE",
    accessToken: token,
  });
}

// --- Categories ---

export async function fetchCategories(): Promise<any[]> {
  const token = getPlatformAccessToken();
  return await apiFetchJson<any[]>("/products/categories", {
    method: "GET",
    accessToken: token,
  });
}

export async function createCategory(data: { name: string }): Promise<any> {
  const token = getPlatformAccessToken();
  return await apiFetchJson<any>("/products/categories", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(data),
  });
}

// --- SubCategories ---

export async function fetchSubCategories(categoryId: string): Promise<any[]> {
  const token = getPlatformAccessToken();
  return await apiFetchJson<any[]>(`/products/categories/${categoryId}/subcategories`, {
    method: "GET",
    accessToken: token,
  });
}

export async function createSubCategory(data: { category_id: string; name: string }): Promise<any> {
  const token = getPlatformAccessToken();
  return await apiFetchJson<any>("/products/subcategories", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(data),
  });
}

// --- Batches ---

export async function fetchBatches(productId: string): Promise<any[]> {
  const token = getPlatformAccessToken();
  return await apiFetchJson<any[]>(`/products/batches?product_id=${productId}`, {
    method: "GET",
    accessToken: token,
  });
}

export async function createBatch(data: { 
  product_id: string, batch_no?: string, expiry_date?: string, 
  quantity: number, buy_price: number, sell_price: number 
}): Promise<any> {
  const token = getPlatformAccessToken();
  return await apiFetchJson<any>("/products/batches", {
    method: "POST",
    accessToken: token,
    body: JSON.stringify(data),
  });
}

// --- AI Suggestions ---

export async function suggestProducts(query: string): Promise<any[]> {
  const token = getPlatformAccessToken();
  return await apiFetchJson<any[]>(`/products/suggest?q=${encodeURIComponent(query)}`, {
    method: "GET",
    accessToken: token,
  });
}

// --- Global Categories ---

export async function fetchGlobalCategories(): Promise<any[]> {
  const token = getPlatformAccessToken();
  return await apiFetchJson<any[]>("/products/global/categories", {
    method: "GET",
    accessToken: token,
  });
}

// --- Image Upload ---

export async function uploadProductImage(file: File): Promise<string> {
  const token = getPlatformAccessToken();
  const formData = new FormData();
  formData.append("file", file);
  
  const res = await fetch(`${getApiBaseUrl()}/products/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  
  if (!res.ok) {
    throw new Error("Failed to upload image");
  }
  
  const data = await res.json();
  // If the backend returns a relative URL like /uploads/..., 
  // we might need to prepend the API base URL if the frontend doesn't serve it.
  // But let's assume the frontend proxy is configured or the backend serves it correctly.
  return data.url;
}
