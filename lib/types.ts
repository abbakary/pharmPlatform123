/**
 * Shared Type Definitions for the Pharmacy Management Platform
 */

export interface Pharmacy {
  id: string;
  name: string;
  slug: string;
  subdomain: string;
  location: string;
  status: "active" | "pending" | "suspended";
  owner: string;
  phone: string;
  email: string;
  totalRevenue: number;
  monthlyRevenue: number;
  activeUsers: number;
  coordinates: [number, number];
  verified_legal_pharmacy?: boolean;
  business_license_no?: string;
  tin_number?: string;
  place_name?: string;
  area?: string;
  city?: string;
  country?: string;
}

export type ProductCategory = "medicines" | "cosmetics" | "supplements" | "personal_care";

export type UnitForm = "tablet" | "capsule" | "bottle" | "syrup" | "cream" | "piece" | "sachet" | "other";

export interface PackageLevel {
  id: string;
  name: string;
  baseUnitsPerPackage: number;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  expiryDate: string;
  image: string;
  description: string;
  requiresPrescription: boolean;
  baseUnitLabel?: string;
  unitForm?: UnitForm;
  packagingLevels?: PackageLevel[];
  masterProductId?: string;
  supplierId?: string;
  purchasePrice?: number;
  lastSupplyDate?: string;
}

export interface TzSupplier {
  id: string;
  name: string;
  country: string;
  contact: string;
  phone: string;
  categories: string;
  lastOrder: string;
  openBalance: number;
  status: "active" | "paused";
}
