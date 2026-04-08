/**
 * Globally known product names for fast add / search in inventory.
 * Category is explicit per row; custom names use inferCategoryFromName().
 */

import { TANZANIA_CATALOG_ENTRIES } from "@/lib/tanzania-catalog-entries";

export type CatalogCategory = "medicines" | "cosmetics" | "supplements" | "personal_care";

export interface KnownCatalogEntry {
  name: string;
  category: CatalogCategory;
  /** Hint when picking from list — staff can still toggle */
  suggestedRx?: boolean;
}

const RX_KEYWORDS =
  /\b(amoxicillin|ampicillin|azithromycin|ciprofloxacin|metronidazole|doxycycline|rifampicin|clarithromycin|erythromycin|flucloxacillin|penicillin|cephalexin|ceftriaxone|cotrimoxazole|artemether|lumefantrine|quinine|prednisolone|dexamethasone|warfarin|methotrexate|insulin|metformin|glibenclamide|antibiotic)\b/i;

const COSMETIC_WORDS = [
  "cream",
  "lotion",
  "soap",
  "lipstick",
  "lip balm",
  "nivea",
  "vaseline",
  "sunscreen",
  "spf",
  "shampoo",
  "conditioner",
  "serum",
  "moisturizer",
  "cleanser",
  "toner",
  "makeup",
  "mascara",
  "foundation",
  "perfume",
  "deodorant",
  "body wash",
  "face wash",
  "hand sanitizer",
  "aloe vera gel",
  "body spray",
  "hair oil",
  "hair food",
];

const SUPPLEMENT_WORDS = [
  "vitamin",
  "omega",
  "fish oil",
  "calcium",
  "iron",
  "zinc",
  "magnesium",
  "multivitamin",
  "supplement",
  "probiotic",
  "folic acid",
  "b12",
  "b-complex",
  "collagen",
  "spirulina",
  "glucosamine",
  "mineral",
  "cod liver",
];

const PERSONAL_CARE_WORDS = [
  "colgate",
  "sensodyne",
  "toothpaste",
  "toothbrush",
  "dettol",
  "dove soap",
  "pepsodent",
  "mouthwash",
  "sanitary",
];

/** Infer category from free-typed product name (when not chosen from catalog). */
export function inferCategoryFromName(name: string): CatalogCategory {
  const s = name.trim().toLowerCase();
  if (!s) return "medicines";

  for (const w of PERSONAL_CARE_WORDS) {
    if (s.includes(w)) return "personal_care";
  }
  for (const w of COSMETIC_WORDS) {
    if (s.includes(w)) return "cosmetics";
  }
  for (const w of SUPPLEMENT_WORDS) {
    if (s.includes(w)) return "supplements";
  }
  return "medicines";
}

/** Weak heuristic for common prescription-only patterns */
export function inferRequiresPrescriptionFromName(name: string): boolean {
  const s = name.trim();
  if (!s) return false;
  return RX_KEYWORDS.test(s);
}

function rankMatch(name: string, query: string): number {
  const n = name.toLowerCase();
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  if (n === q) return 100;
  if (n.startsWith(q)) return 80;
  const idx = n.indexOf(q);
  if (idx === 0) return 70;
  if (idx > 0) return 50 - idx;
  return 0;
}

export function searchCatalog(query: string, limit = 25): KnownCatalogEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return GLOBAL_KNOWN_PRODUCTS.slice(0, limit);
  }
  return GLOBAL_KNOWN_PRODUCTS.filter((e) => e.name.toLowerCase().includes(q))
    .map((e) => ({ e, score: rankMatch(e.name, q) }))
    .sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name))
    .slice(0, limit)
    .map((x) => x.e);
}

function dedupeCatalog(entries: KnownCatalogEntry[]): KnownCatalogEntry[] {
  const seen = new Set<string>();
  const out: KnownCatalogEntry[] = [];
  for (const e of entries) {
    const k = e.name.toLowerCase().trim();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
  }
  return out;
}

/** Curated list — medicines, OTC, cosmetics, supplements commonly stocked in TZ pharmacies */
const RAW_CATALOG: KnownCatalogEntry[] = [
  // From existing mock inventory (canonical)
  { name: "Panadol Tablets", category: "medicines" },
  { name: "Nivea Face Cream", category: "cosmetics" },
  { name: "Vitamin C Capsules", category: "supplements" },
  { name: "Cough Syrup", category: "medicines" },
  { name: "Vaseline Lotion", category: "cosmetics" },
  { name: "Amoxicillin 500mg", category: "medicines", suggestedRx: true },
  { name: "Lipstick Red", category: "cosmetics" },
  { name: "Omega-3 Fish Oil", category: "supplements" },
  { name: "Aspirin Tablets", category: "medicines" },
  { name: "Aloe Vera Gel", category: "cosmetics" },
  { name: "Multivitamin Daily", category: "supplements" },
  { name: "Doloca Syrup", category: "medicines" },
  { name: "Herbal Soap", category: "cosmetics" },
  { name: "Calcium Tablets", category: "supplements" },
  { name: "Cetrizine Tablets", category: "medicines" },
  { name: "Sunscreen SPF 50", category: "cosmetics" },
  { name: "Paracetamol Tablets", category: "medicines" },
  { name: "Piritadol Tablets", category: "medicines" },
  // Common generics & OTC
  { name: "Ibuprofen 400mg Tablets", category: "medicines" },
  { name: "Diclofenac Gel", category: "medicines" },
  { name: "Oral Rehydration Salts (ORS)", category: "medicines" },
  { name: "Zinc Tablets", category: "supplements" },
  { name: "Metformin 500mg", category: "medicines", suggestedRx: true },
  { name: "Glibenclamide Tablets", category: "medicines", suggestedRx: true },
  { name: "Amlodipine 5mg", category: "medicines", suggestedRx: true },
  { name: "Lisinopril 10mg", category: "medicines", suggestedRx: true },
  { name: "Artemether-Lumefantrine Tablets", category: "medicines", suggestedRx: true },
  { name: "Co-trimoxazole Tablets", category: "medicines", suggestedRx: true },
  { name: "Ciprofloxacin 500mg", category: "medicines", suggestedRx: true },
  { name: "Azithromycin 500mg", category: "medicines", suggestedRx: true },
  { name: "Metronidazole 400mg", category: "medicines", suggestedRx: true },
  { name: "Fluconazole 150mg", category: "medicines", suggestedRx: true },
  { name: "Omeprazole 20mg", category: "medicines" },
  { name: "Ranitidine Tablets", category: "medicines" },
  { name: "Loperamide Capsules", category: "medicines" },
  { name: "ORS Zinc Co-pack", category: "medicines" },
  { name: "Chlorpheniramine Syrup", category: "medicines" },
  { name: "Salbutamol Inhaler", category: "medicines", suggestedRx: true },
  { name: "Beclometasone Inhaler", category: "medicines", suggestedRx: true },
  { name: "Insulin Injection", category: "medicines", suggestedRx: true },
  { name: "Prednisolone Tablets", category: "medicines", suggestedRx: true },
  { name: "Dexamethasone Tablets", category: "medicines", suggestedRx: true },
  { name: "Folic Acid Tablets", category: "supplements" },
  { name: "Iron + Folic Acid", category: "supplements" },
  { name: "Vitamin B Complex", category: "supplements" },
  { name: "Vitamin D3 Drops", category: "supplements" },
  { name: "Electrolyte Powder", category: "supplements" },
  { name: "Probiotic Capsules", category: "supplements" },
  { name: "Hand Sanitizer 500ml", category: "cosmetics" },
  { name: "Baby Powder", category: "cosmetics" },
  { name: "Baby Oil", category: "cosmetics" },
  { name: "Petroleum Jelly", category: "cosmetics" },
  { name: "Toothpaste Fluoride", category: "cosmetics" },
  { name: "Mouthwash Antiseptic", category: "medicines" },
  { name: "Eye Drops Lubricant", category: "medicines" },
  { name: "Ear Drops", category: "medicines" },
  { name: "Nasal Decongestant Spray", category: "medicines" },
  { name: "Antifungal Cream", category: "medicines" },
  { name: "Hydrocortisone Cream", category: "medicines" },
  { name: "Calamine Lotion", category: "cosmetics" },
  { name: "Insect Repellent", category: "cosmetics" },
  { name: "SPF 30 Sun Lotion", category: "cosmetics" },
  { name: "Body Lotion Cocoa Butter", category: "cosmetics" },
  { name: "Hair Food Oil", category: "cosmetics" },
  { name: "Shea Butter Cream", category: "cosmetics" },
  { name: "Glycerin Soap", category: "cosmetics" },
  { name: "Antibacterial Soap", category: "cosmetics" },
];

export const GLOBAL_KNOWN_PRODUCTS: KnownCatalogEntry[] = dedupeCatalog([
  ...RAW_CATALOG,
  ...TANZANIA_CATALOG_ENTRIES,
]);
