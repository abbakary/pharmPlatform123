/**
 * Customer mobile / PWA storefront URLs.
 *
 * Default: same deployment origin or `NEXT_PUBLIC_CUSTOMER_APP_BASE_URL` (no trailing slash).
 * Per-pharmacy: optional full origin override (e.g. custom domain) — Super Admin sets later; until then base applies.
 */

/** Public env: absolute base where `/customer` is hosted (e.g. https://app.medicare.tz or http://localhost:3000). */
export function getDefaultCustomerPortalBaseUrl(): string {
  const fromEnv =
    typeof process !== "undefined" && process.env.NEXT_PUBLIC_CUSTOMER_APP_BASE_URL
      ? process.env.NEXT_PUBLIC_CUSTOMER_APP_BASE_URL.trim()
      : "";
  if (fromEnv) {
    return fromEnv.replace(/\/$/, "");
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
}

/**
 * Tenant key for `?pharmacy=` — always the slug (e.g. `medicare`), not `medicare.app.com`.
 */
export function normalizeTenantSubdomainSlug(subdomainField: string | undefined | null): string {
  if (!subdomainField?.trim()) return "";
  const s = subdomainField.trim().toLowerCase();
  if (s.includes(".")) {
    return s.split(".")[0] || s;
  }
  return s;
}

export type CustomerPortalUrlOptions = {
  /** Full origin override for this pharmacy only, e.g. https://shop.client.com */
  baseOriginOverride?: string | null;
  /** Explicit base (e.g. SSR when window is unavailable). Overrides default env/window. */
  origin?: string;
};

/**
 * Absolute URL to the customer app for a tenant slug.
 * Falls back to relative `/[slug]` if no base can be resolved (SSR without env).
 */
export function buildCustomerPortalUrl(
  pharmacySlug: string,
  options?: CustomerPortalUrlOptions
): string {
  const slug = normalizeTenantSubdomainSlug(pharmacySlug) || "pharmacy";
  const path = `/${slug}`;

  const perPharmacy = options?.baseOriginOverride?.trim();
  const explicit = options?.origin?.trim();
  const base = perPharmacy || explicit || getDefaultCustomerPortalBaseUrl();

  if (!base) {
    return path;
  }
  return `${base.replace(/\/$/, "")}${path}`;
}

/** Uses optional per-pharmacy override from tenant profile / API row. */
export function buildCustomerPortalUrlForPharmacyProfile(profile: {
  subdomain?: string;
  customerPortalBaseUrlOverride?: string | null;
}): string {
  const slug = normalizeTenantSubdomainSlug(profile.subdomain);
  return buildCustomerPortalUrl(slug || "pharmacy", {
    baseOriginOverride: profile.customerPortalBaseUrlOverride ?? undefined,
  });
}
