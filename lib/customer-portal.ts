/**
 * Customer-facing links and share text for staff onboarding.
 * URL building lives in `customer-app-url.ts` (base URL + optional per-pharmacy override).
 */

export {
  buildCustomerPortalUrl,
  buildCustomerPortalUrlForPharmacyProfile,
  getDefaultCustomerPortalBaseUrl,
  normalizeTenantSubdomainSlug,
} from "@/lib/customer-app-url";

export function buildWelcomeShareText(params: {
  customerName: string;
  portalUrl: string;
  username: string;
  password: string;
  pin: string;
  pharmacyName: string;
}): string {
  return [
    `Hello ${params.customerName},`,
    ``,
    `Your ${params.pharmacyName} customer account is ready — no need to register online.`,
    `Open the app: ${params.portalUrl}`,
    `Username: ${params.username}`,
    `Password: ${params.password}`,
    `PIN: ${params.pin}`,
    ``,
    `Please sign in and change your password in Profile when you can.`,
  ].join("\n");
}
