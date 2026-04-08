import type { ProductCategory } from "./mock-data";

/** Shelf categories that typically carry higher margin in TZ retail pharmacy (upsell focus). */
export function isHighProfitCategory(category: ProductCategory): boolean {
  return category === "cosmetics" || category === "supplements" || category === "personal_care";
}

/** Regional demand — mock “Dar es Salaam / national fast movers” ranking */
export const regionalProductDemand: { rank: number; name: string; note: string }[] = [
  { rank: 1, name: "Paracetamol 500mg (generic)", note: "Fever / pain — daily staple" },
  { rank: 2, name: "Nivea Body Lotion", note: "High margin cosmetics" },
  { rank: 3, name: "Vitamin C", note: "Fast-growing supplements" },
  { rank: 4, name: "Coartem / AL", note: "Malaria — priority stock" },
  { rank: 5, name: "ORS Sachets", note: "Children + dehydration" },
];

/** Supplier intelligence — mock comparison hints for procurement */
export const supplierProductIntelligence: {
  productHint: string;
  bestPrice: { supplierId: string; supplierName: string; note: string };
  fastest: { supplierId: string; supplierName: string; note: string };
}[] = [
  {
    productHint: "Paracetamol",
    bestPrice: { supplierId: "tz-sup-shelys", supplierName: "Shelys Pharmaceuticals", note: "Often best unit cost at volume" },
    fastest: { supplierId: "tz-sup-beta", supplierName: "Beta Healthcare", note: "Frequent Dar restocks" },
  },
  {
    productHint: "Amoxicillin",
    bestPrice: { supplierId: "tz-sup-zenufa", supplierName: "Zenufa Laboratories", note: "Competitive on antibiotics line" },
    fastest: { supplierId: "tz-sup-shelys", supplierName: "Shelys Pharmaceuticals", note: "Reliable batch delivery" },
  },
  {
    productHint: "Nivea / skin care",
    bestPrice: { supplierId: "tz-sup-beiersdorf", supplierName: "Beiersdorf East Africa", note: "Direct cosmetics pipeline" },
    fastest: { supplierId: "tz-sup-beta", supplierName: "Beta Healthcare", note: "Express lane for fast movers" },
  },
];
