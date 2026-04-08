"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  searchCatalog,
  inferCategoryFromName,
  inferRequiresPrescriptionFromName,
  type CatalogCategory,
  type KnownCatalogEntry,
} from "@/lib/global-product-catalog";
import { cn } from "@/lib/utils";

export type QuickProductUpdate = {
  name: string;
  category: CatalogCategory;
  requiresPrescription: boolean;
};

interface ProductNameQuickFieldProps {
  name: string;
  category: CatalogCategory;
  requiresPrescription: boolean;
  onChange: (next: QuickProductUpdate) => void;
  disabled?: boolean;
  id?: string;
}

export function ProductNameQuickField({
  name,
  category,
  requiresPrescription,
  onChange,
  disabled,
  id = "product-name-quick",
}: ProductNameQuickFieldProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(() => searchCatalog(name, 18), [name]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const applyFromInput = (raw: string) => {
    const cat = inferCategoryFromName(raw);
    const rx = inferRequiresPrescriptionFromName(raw);
    onChange({ name: raw, category: cat, requiresPrescription: rx });
  };

  const pickEntry = (entry: KnownCatalogEntry) => {
    onChange({
      name: entry.name,
      category: entry.category,
      requiresPrescription: entry.suggestedRx ?? inferRequiresPrescriptionFromName(entry.name),
    });
    setOpen(false);
  };

  const categoryLabel =
    category === "medicines"
      ? "Medicines"
      : category === "cosmetics"
        ? "Cosmetics"
        : category === "supplements"
          ? "Supplements"
          : "Personal care";

  return (
    <div ref={wrapRef} className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={id} className="text-sm font-medium">
          Product name
        </Label>
        <span className="text-xs text-muted-foreground">Search catalog or type a new name</span>
      </div>
      <div className="relative">
        <Input
          id={id}
          value={name}
          disabled={disabled}
          placeholder="e.g. Paracetamol, Vitamin C, Sunscreen…"
          className="pr-3"
          onChange={(e) => {
            applyFromInput(e.target.value);
            setOpen(e.target.value.length > 0);
          }}
          onFocus={() => {
            if (name.length > 0) setOpen(true);
          }}
          autoComplete="off"
        />
        {open && !disabled && suggestions.length > 0 && (
          <ul
            className={cn(
              "absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-md border border-border bg-popover py-1 text-sm shadow-md",
              "animate-in fade-in-0 zoom-in-95"
            )}
            role="listbox"
          >
            {suggestions.map((entry) => (
              <li key={entry.name}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-muted/80"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickEntry(entry)}
                >
                  <span className="truncate font-medium">{entry.name}</span>
                  <Badge variant="secondary" className="shrink-0 text-[10px] capitalize">
                    {entry.category.replace("_", " ")}
                  </Badge>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">Category (auto)</span>
        <Badge variant="outline" className="capitalize">
          {categoryLabel}
        </Badge>
        {requiresPrescription && (
          <Badge variant="secondary" className="text-amber-900 bg-amber-100 dark:bg-amber-950 dark:text-amber-100">
            Rx suggested
          </Badge>
        )}
      </div>
    </div>
  );
}
