import type { Product, PackageLevel } from "@/lib/mock-data";

/** `stock` on Product = count of base units (smallest trackable/sellable unit). */
export function getBaseUnitLabel(p: Pick<Product, "baseUnitLabel" | "name">): string {
  return p?.baseUnitLabel?.trim() || "unit";
}

/** Human-readable breakdown: "3 boxes · 2 strips · 5 tablets" */
export function formatStockBreakdown(
  stockBase: number,
  levels: PackageLevel[] | undefined,
  baseLabel: string
): string {
  if (stockBase <= 0) return `0 ${baseLabel}`;
  if (!levels?.length) return `${stockBase} ${baseLabel}${stockBase === 1 ? "" : "s"}`;

  const sorted = [...levels].sort((a, b) => b.baseUnitsPerPackage - a.baseUnitsPerPackage);
  let remaining = stockBase;
  const parts: string[] = [];

  for (const lvl of sorted) {
    if (lvl.baseUnitsPerPackage <= 0) continue;
    const n = Math.floor(remaining / lvl.baseUnitsPerPackage);
    if (n > 0) {
      parts.push(`${n} ${lvl.name}${n === 1 ? "" : "s"}`);
      remaining -= n * lvl.baseUnitsPerPackage;
    }
  }
  if (remaining > 0) {
    parts.push(`${remaining} ${baseLabel}${remaining === 1 ? "" : "s"}`);
  }
  return parts.join(" · ");
}

export function baseUnitsFromSellSelection(
  sellPackageId: string,
  quantitySellUnits: number,
  levels: PackageLevel[] | undefined
): number {
  if (quantitySellUnits <= 0) return 0;
  if (sellPackageId === "base" || !levels?.length) return quantitySellUnits;
  const lvl = levels.find((l) => l.id === sellPackageId);
  if (!lvl) return quantitySellUnits;
  return quantitySellUnits * lvl.baseUnitsPerPackage;
}

export type SellOption = {
  id: string;
  label: string;
  baseUnitsPerSellUnit: number;
};

/** POS / customer: ways to sell (1 tablet, 1 strip, 1 box, …) */
export function getSellOptions(p: Product): SellOption[] {
  const bl = getBaseUnitLabel(p);
  const opts: SellOption[] = [{ id: "base", label: `1 ${bl}`, baseUnitsPerSellUnit: 1 }];
  if (!p.packagingLevels?.length) return opts;
  for (const lvl of [...p.packagingLevels].sort((a, b) => a.baseUnitsPerPackage - b.baseUnitsPerPackage)) {
    opts.push({
      id: lvl.id,
      label: `1 ${lvl.name} (${lvl.baseUnitsPerPackage} ${bl}s)`,
      baseUnitsPerSellUnit: lvl.baseUnitsPerPackage,
    });
  }
  return opts;
}

/** TZS for one sell unit (one tablet, one strip, one box, …). */
export function pricePerSellUnit(
  pricePerBase: number,
  sellPackageId: string,
  levels: PackageLevel[] | undefined
): number {
  if (sellPackageId === "base" || !levels?.length) return pricePerBase;
  
  const lvl = levels.find((l) => l.id === sellPackageId);
  if (!lvl) return pricePerBase;
  
  // Use explicit price if provided, otherwise calculate from base
  if (lvl.price !== undefined && lvl.price !== null) {
    return lvl.price;
  }
  
  return pricePerBase * lvl.baseUnitsPerPackage;
}

export function lineTotalTZS(
  pricePerBase: number,
  sellPackageId: string,
  quantitySellUnits: number,
  levels: PackageLevel[] | undefined
): number {
  return pricePerSellUnit(pricePerBase, sellPackageId, levels) * quantitySellUnits;
}

/** List price caption: packaged products show per base unit; others show flat price. */
export function listPriceCaption(p: Product): string {
  if (p.packagingLevels?.length && p.baseUnitLabel) {
    return ` / ${p.baseUnitLabel}`;
  }
  return "";
}

/**
 * Detect if a sale is "partial" (selling in base units when larger packages exist).
 */
export function isPartialSale(sellPackageId: string, levels: PackageLevel[] | undefined): boolean {
  return (sellPackageId === "base" || sellPackageId === "") && (levels?.length ?? 0) > 0;
}

export type PriceSuggestion = {
  text: string;
  savings: number;
  combination: { unitId: string; quantity: number }[];
};

/**
 * Suggest a cheaper combination if the customer is buying many base units.
 * Example: 15 tablets -> 1 strip (900) + 5 tablets (500) = 1400. vs 1500.
 */
export function getSmartPriceSuggestion(
  product: Product,
  baseUnitsRequested: number
): PriceSuggestion | null {
  if (!product.packagingLevels?.length || baseUnitsRequested <= 0) return null;

  const basePrice = product.price;
  const currentTotal = baseUnitsRequested * basePrice;

  // Sort levels by size descending
  const sortedLevels = [...product.packagingLevels]
    .filter(l => l.price !== undefined)
    .sort((a, b) => b.baseUnitsPerPackage - a.baseUnitsPerPackage);

  if (sortedLevels.length === 0) return null;

  let remaining = baseUnitsRequested;
  let suggestionTotal = 0;
  const combination: { unitId: string; quantity: number; name: string }[] = [];

  for (const lvl of sortedLevels) {
    const qty = Math.floor(remaining / lvl.baseUnitsPerPackage);
    if (qty > 0) {
      combination.push({ unitId: lvl.id, quantity: qty, name: lvl.name });
      suggestionTotal += qty * (lvl.price!);
      remaining -= qty * lvl.baseUnitsPerPackage;
    }
  }

  if (remaining > 0) {
    combination.push({ unitId: "base", quantity: remaining, name: product.baseUnitLabel || "unit" });
    suggestionTotal += remaining * basePrice;
  }

  const savings = currentTotal - suggestionTotal;
  if (savings > 0) {
    const desc = combination
      .map(c => `${c.quantity} ${c.name}${c.quantity > 1 ? "s" : ""}`)
      .join(" + ");
    
    return {
      text: `Buy ${desc} for ${suggestionTotal.toLocaleString()} TZS`,
      savings,
      combination: combination.map(c => ({ unitId: c.unitId, quantity: c.quantity }))
    };
  }

  return null;
}

/**
 * After a sale, which retail tiers (carton, box, strip…) had fewer “full packs” than before?
 * Used for “auto open box” messaging — stock is always base units; this explains the physical act.
 */
export function describeRetailTierReductions(
  stockBefore: number,
  stockAfter: number,
  levels: PackageLevel[] | undefined
): string[] {
  if (!levels?.length || stockAfter >= stockBefore) return [];
  const sorted = [...levels].sort((a, b) => b.baseUnitsPerPackage - a.baseUnitsPerPackage);
  const opened: string[] = [];
  for (const lvl of sorted) {
    const u = lvl.baseUnitsPerPackage;
    if (u <= 0) continue;
    const beforeN = Math.floor(stockBefore / u);
    const afterN = Math.floor(stockAfter / u);
    if (beforeN > afterN) opened.push(lvl.name);
  }
  return opened;
}

export function retailOpeningUserMessage(
  stockBefore: number,
  stockAfter: number,
  levels: PackageLevel[] | undefined,
  productName: string
): string | null {
  const tiers = describeRetailTierReductions(stockBefore, stockAfter, levels);
  if (!tiers.length) return null;
  const list = tiers.map((t) => t.toLowerCase()).join(" · ");
  return `${productName}: opened ${list} from shelf to fulfill this sale.`;
}
