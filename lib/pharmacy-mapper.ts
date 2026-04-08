import type { Pharmacy } from "@/lib/mock-data";

export function apiPharmacyToPharmacy(p: Record<string, unknown>): Pharmacy {
  const coords = p.coordinates;
  const pair: [number, number] =
    Array.isArray(coords) && coords.length >= 2
      ? [Number(coords[0]), Number(coords[1])]
      : [0, 0];
  return {
    id: String(p.id),
    name: String(p.name),
    slug: String(p.slug ?? p.subdomain ?? ""),
    subdomain: String(p.subdomain),
    location: String(p.location ?? ""),
    status: (String(p.status) as Pharmacy["status"]) || "active",
    owner: String(p.owner ?? ""),
    phone: String(p.phone ?? ""),
    email: String(p.email ?? ""),
    totalRevenue: Number(p.total_revenue ?? p.totalRevenue ?? 0),
    monthlyRevenue: Number(p.monthly_revenue ?? p.monthlyRevenue ?? 0),
    activeUsers: Number(p.active_users ?? p.activeUsers ?? 0),
    coordinates: pair,
    verified_legal_pharmacy: Boolean(p.verified_legal_pharmacy ?? p.verifiedLegalPharmacy ?? false),
    business_license_no: String(p.business_license_no ?? ""),
    tin_number: String(p.tin_number ?? ""),
    place_name: String(p.place_name ?? ""),
    area: String(p.area ?? ""),
    city: String(p.city ?? ""),
    country: String(p.country ?? ""),
  };
}
