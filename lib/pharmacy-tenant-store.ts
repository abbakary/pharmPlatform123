/**
 * Demo tenant registry: pharmacy profile + sensitive document metadata tied to owner portal email.
 * Super Admin creation writes here; Pharmacy Owner reads/updates (no delete — UI only).
 */

export type SensitiveDocKind =
  | "business_license"
  | "tin_certificate"
  | "owner_id_proof";

export type StoredSensitiveDocument = {
  id: string;
  kind: SensitiveDocKind;
  label: string;
  fileName: string;
  mimeType: string;
  uploadedAt: string;
  /** Inline preview for demo only; production should use signed URLs */
  dataUrl?: string;
};

export type PharmacyTenantProfile = {
  tenantId: string;
  ownerPortalEmail: string;
  pharmacyName: string;
  /** Slug for ?pharmacy= (e.g. medicare). May be legacy `slug.host.com` — UI normalizes. */
  subdomain?: string;
  /**
   * Optional full origin for customer app links for this pharmacy only (custom domain).
   * When null/empty, `NEXT_PUBLIC_CUSTOMER_APP_BASE_URL` or current site origin is used.
   */
  customerPortalBaseUrlOverride?: string | null;
  businessLicenseNo: string;
  tinNumber: string;
  ownerDisplayName: string;
  ownerContact: string;
  location: {
    lat: number | null;
    lng: number | null;
    address?: string;
  };
  documents: StoredSensitiveDocument[];
  publicEmail: string;
  publicPhone: string;
  addressLine: string;
  hours: string;
  website: string;
  internalNotes: string;
};

const STORAGE_KEY = "medicare_pharmacy_tenants_v1";

const DEMO_OWNER_EMAIL = "owner@medicare.tz";

function readAll(): Record<string, PharmacyTenantProfile> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, PharmacyTenantProfile>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(data: Record<string, PharmacyTenantProfile>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function defaultDemoPharmacyProfile(): PharmacyTenantProfile {
  return {
    tenantId: "PH-DEMO-1001",
    ownerPortalEmail: normalizeEmail(DEMO_OWNER_EMAIL),
    pharmacyName: "Florisse Pharmacy",
    subdomain: "medicare",
    customerPortalBaseUrlOverride: null,
    businessLicenseNo: "BLC-77821",
    tinNumber: "123-456-789",
    ownerDisplayName: "Pharmacy Owner",
    ownerContact: "+255 713 000 000",
    location: {
      lat: -6.7924,
      lng: 39.2083,
      address: "Ali Hassan Mwinyi Rd, Dar es Salaam",
    },
    documents: [
      {
        id: "doc-demo-license",
        kind: "business_license",
        label: "Business license",
        fileName: "business-license.pdf",
        mimeType: "application/pdf",
        uploadedAt: new Date().toISOString(),
      },
      {
        id: "doc-demo-tin",
        kind: "tin_certificate",
        label: "TIN certificate",
        fileName: "tin-certificate.jpg",
        mimeType: "image/jpeg",
        uploadedAt: new Date().toISOString(),
      },
      {
        id: "doc-demo-id",
        kind: "owner_id_proof",
        label: "Owner ID proof",
        fileName: "owner-id.pdf",
        mimeType: "application/pdf",
        uploadedAt: new Date().toISOString(),
      },
    ],
    publicEmail: "hello@florisse.co.tz",
    publicPhone: "+255 713 000 000",
    addressLine: "Ali Hassan Mwinyi Rd, Dar es Salaam",
    hours: "Mon–Sat 8:00–20:00 · Sun 9:00–16:00",
    website: "https://florisse.medicare.app",
    internalNotes: "",
  };
}

export function getPharmacyProfileByOwnerEmail(
  ownerEmail: string
): PharmacyTenantProfile | null {
  const key = normalizeEmail(ownerEmail);
  const row = readAll()[key];
  if (row) return row;
  if (key === normalizeEmail(DEMO_OWNER_EMAIL)) {
    return defaultDemoPharmacyProfile();
  }
  return null;
}

export function savePharmacyProfile(profile: PharmacyTenantProfile): void {
  const key = normalizeEmail(profile.ownerPortalEmail);
  const all = readAll();
  all[key] = { ...profile, ownerPortalEmail: key };
  writeAll(all);
}

export function registerPharmacyFromSuperAdmin(
  profile: Omit<PharmacyTenantProfile, "publicEmail" | "publicPhone" | "addressLine" | "hours" | "website" | "internalNotes" | "customerPortalBaseUrlOverride"> &
    Partial<
      Pick<
        PharmacyTenantProfile,
        | "publicEmail"
        | "publicPhone"
        | "addressLine"
        | "hours"
        | "website"
        | "internalNotes"
        | "customerPortalBaseUrlOverride"
      >
    >
): void {
  const key = normalizeEmail(profile.ownerPortalEmail);
  const existing = readAll()[key];
  const slug = profile.subdomain?.split(".")[0] ?? "pharmacy";
  const next: PharmacyTenantProfile = {
    ...profile,
    ownerPortalEmail: key,
    publicEmail:
      profile.publicEmail ??
      existing?.publicEmail ??
      `hello@${slug.replace(/[^a-z0-9-]/gi, "")}.co.tz`,
    publicPhone: profile.publicPhone ?? existing?.publicPhone ?? profile.ownerContact,
    addressLine:
      profile.addressLine ??
      existing?.addressLine ??
      profile.location.address ??
      "",
    hours: profile.hours ?? existing?.hours ?? "Mon–Sat 8:00–20:00",
    website:
      profile.website ??
      existing?.website ??
      `https://${slug}`,
    internalNotes: profile.internalNotes ?? existing?.internalNotes ?? "",
    customerPortalBaseUrlOverride:
      profile.customerPortalBaseUrlOverride ?? existing?.customerPortalBaseUrlOverride ?? null,
  };
  savePharmacyProfile(next);
}
