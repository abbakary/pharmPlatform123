import type { Product, ProductCategory, UnitForm, PackageLevel } from "@/lib/mock-data";

/** Product row from FastAPI `ProductOut` JSON (snake_case + camelCase aliases). */
export type ApiProductJson = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  expiryDate?: string;
  expiry_date?: string;
  image: string;
  description: string;
  requiresPrescription?: boolean;
  requires_prescription?: boolean;
  baseUnitLabel?: string | null;
  base_unit_label?: string | null;
  unitForm?: string | null;
  unit_form?: string | null;
  packagingLevels?: Array<Record<string, unknown>> | null;
  packaging_levels?: Array<Record<string, unknown>> | null;
  masterProductId?: string | null;
  master_product_id?: string | null;
  supplierId?: string | null;
  supplier_id?: string | null;
  purchasePrice?: number | null;
  purchase_price?: number | null;
  lastSupplyDate?: string | null;
  last_supply_date?: string | null;
  pharmacy_id?: string;
};

function mapPackaging(levels: Array<Record<string, unknown>> | null | undefined): PackageLevel[] | undefined {
  if (!levels?.length) return undefined;
  return levels.map((l) => ({
    id: String(l.id ?? ""),
    name: String(l.name ?? ""),
    baseUnitsPerPackage: Number(l.baseUnitsPerPackage ?? l.base_units_per_package ?? 1),
  }));
}

export function apiProductToProduct(p: ApiProductJson): Product {
  const expiry = p.expiryDate ?? p.expiry_date ?? "";
  const req = p.requiresPrescription ?? p.requires_prescription ?? false;
  const packaging = mapPackaging((p.packagingLevels ?? p.packaging_levels) as Array<Record<string, unknown>> | undefined);

  return {
    id: p.id,
    name: p.name,
    category: p.category as ProductCategory,
    price: p.price,
    stock: p.stock,
    expiryDate: expiry,
    image: p.image || "/placeholder.svg",
    description: p.description || "",
    requiresPrescription: req,
    baseUnitLabel: p.baseUnitLabel ?? p.base_unit_label ?? undefined,
    unitForm: (p.unitForm ?? p.unit_form) as UnitForm | undefined,
    packagingLevels: packaging,
    masterProductId: p.masterProductId ?? p.master_product_id ?? undefined,
    supplierId: p.supplierId ?? p.supplier_id ?? undefined,
    purchasePrice: p.purchasePrice ?? p.purchase_price ?? undefined,
    lastSupplyDate: p.lastSupplyDate ?? p.last_supply_date ?? undefined,
  };
}
