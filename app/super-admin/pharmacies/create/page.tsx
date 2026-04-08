"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DocumentUploadCard, DocumentUploadValue } from "@/components/super-admin/pharmacies/document-upload-card";
import { LocationPickerInline, LocationValue } from "@/components/super-admin/pharmacies/location-picker-inline";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle2, AlertTriangle, Copy, ExternalLink, QrCode } from "lucide-react";
import { buildCustomerPortalUrl, getDefaultCustomerPortalBaseUrl } from "@/lib/customer-app-url";
import { QRCodeSVG } from "qrcode.react";

import { toast } from "sonner";
import { createPharmacy } from "@/lib/pharmacy-api";

const BASE_DOMAIN = "medicare.app.com";

interface FormErrors {
  pharmacyName?: string;
  email?: string;
  businessLicenseNo?: string;
  tinNumber?: string;
  ownerName?: string;
  ownerContact?: string;
  location?: string;
  businessLicenseDoc?: string;
  tinCertificateDoc?: string;
  ownerIdProofDoc?: string;
}

function slugifySubdomain(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "pharmacy";
}

export default function CreatePharmacyPage() {
  const router = useRouter();

  const [pharmacyName, setPharmacyName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [email, setEmail] = useState("");
  const [businessLicenseNo, setBusinessLicenseNo] = useState("");
  const [tinNumber, setTinNumber] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerContact, setOwnerContact] = useState("");

  const [location, setLocation] = useState<LocationValue>({ lat: null, lng: null, address: undefined });

  const [businessLicenseDoc, setBusinessLicenseDoc] = useState<DocumentUploadValue>({ file: null, previewUrl: null });
  const [tinCertificateDoc, setTinCertificateDoc] = useState<DocumentUploadValue>({ file: null, previewUrl: null });
  const [ownerIdProofDoc, setOwnerIdProofDoc] = useState<DocumentUploadValue>({ file: null, previewUrl: null });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [created, setCreated] = useState<null | {
    tenantId: string;
    subdomain: string;
    tenantSlug: string;
    customerMobileAppUrl: string;
    portalBaseUsed: string;
    status: string;
  }>(null);

  const hasAllDocs = !!businessLicenseDoc.file && !!tinCertificateDoc.file && !!ownerIdProofDoc.file;

  useEffect(() => {
    if (!subdomain || subdomain === "pharmacy") {
       setSubdomain(slugifySubdomain(pharmacyName));
    }
  }, [pharmacyName]);

  const computedSubdomain = useMemo(() => `${subdomain}.${BASE_DOMAIN}`, [subdomain]);

  const validate = () => {
    const nextErrors: FormErrors = {};
    if (!pharmacyName.trim()) nextErrors.pharmacyName = "Pharmacy name is required.";
    if (!email.trim()) nextErrors.email = "Email is required.";
    if (!businessLicenseNo.trim()) nextErrors.businessLicenseNo = "Business license number is required.";
    if (!tinNumber.trim()) nextErrors.tinNumber = "TIN number is required.";
    if (!ownerName.trim()) nextErrors.ownerName = "Owner name is required.";
    if (!ownerContact.trim()) nextErrors.ownerContact = "Owner contact is required.";
    if (location.lat == null || location.lng == null) nextErrors.location = "Select GPS location on the map.";
    // For demo purposes, we'll keep docs optional if we want to test without files, 
    // but the user's logic had them as required. Let's keep them required for now.
    if (!businessLicenseDoc.file) nextErrors.businessLicenseDoc = "Business license document is required.";
    if (!tinCertificateDoc.file) nextErrors.tinCertificateDoc = "TIN certificate document is required.";
    if (!ownerIdProofDoc.file) nextErrors.ownerIdProofDoc = "Owner ID proof document is required.";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleCancel = () => router.push("/super-admin/pharmacies");

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsSubmitting(true);

    try {
      const res = await createPharmacy({
        name: pharmacyName,
        subdomain: subdomain,
        email: email,
        owner_name: ownerName,
        phone: ownerContact,
        location: location.address || "",
        lat: location.lat,
        lng: location.lng,
        status: "active",
        business_license_no: businessLicenseNo,
        tin_number: tinNumber,
        business_license_doc_url: businessLicenseDoc.previewUrl || "dummy_business",
        tin_cert_doc_url: tinCertificateDoc.previewUrl || "dummy_tin",
        owner_id_doc_url: ownerIdProofDoc.previewUrl || "dummy_owner_id",
        verified_legal_pharmacy: false,
        place_name: location.place_name || "",
        area: location.area || "",
        city: location.city || "",
        country: location.country || "",
      });

      const portalBase = getDefaultCustomerPortalBaseUrl();
      setCreated({
        tenantId: res.id,
        subdomain: res.subdomain,
        tenantSlug: res.slug,
        customerMobileAppUrl: buildCustomerPortalUrl(res.slug),
        portalBaseUsed: portalBase || "(same origin)",
        status: res.status,
      });
      toast.success("Pharmacy created successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to create pharmacy");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Create New Pharmacy</h1>
        <p className="mt-2 text-muted-foreground">Register a new tenant with verified documents and GPS coordinates.</p>
      </div>

      {Object.keys(errors).length > 0 && (
        <Card className="border-red-200 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
            <div>
              <p className="font-semibold text-red-800">Please fix the following:</p>
              <ul className="mt-2 text-sm text-red-700 space-y-1 list-disc pl-5">
                {Object.values(errors).map((msg, idx) => (
                  <li key={idx}>{msg}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}

      <Card className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground">Pharmacy Name*</label>
                <Input
                  value={pharmacyName}
                  onChange={(e) => setPharmacyName(e.target.value)}
                  placeholder="e.g., MediCare Pharmacy"
                  className="mt-1"
                />
                {errors.pharmacyName && <p className="text-xs text-red-600 mt-1">{errors.pharmacyName}</p>}
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Pharmacy Email*</label>
                <Input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pharmacy@example.com"
                  className="mt-1"
                />
                {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground">Subdomain</label>
                <div className="mt-1 flex items-center">
                  <Input value={subdomain} onChange={(e) => setSubdomain(e.target.value)} className="pr-2" />
                  <span className="ml-2 text-sm text-muted-foreground">{BASE_DOMAIN}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">URL: {subdomain}.{BASE_DOMAIN}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Owner Name*</label>
                <Input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Owner name" className="mt-1" />
                {errors.ownerName && <p className="text-xs text-red-600 mt-1">{errors.ownerName}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground">Business License No.*</label>
                <Input
                  value={businessLicenseNo}
                  onChange={(e) => setBusinessLicenseNo(e.target.value)}
                  placeholder="e.g., BLC-12345"
                  className="mt-1"
                />
                {errors.businessLicenseNo && <p className="text-xs text-red-600 mt-1">{errors.businessLicenseNo}</p>}
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">TIN Number*</label>
                <Input value={tinNumber} onChange={(e) => setTinNumber(e.target.value)} placeholder="e.g., 123456789" className="mt-1" />
                {errors.tinNumber && <p className="text-xs text-red-600 mt-1">{errors.tinNumber}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground">Owner Contact*</label>
                <Input
                  value={ownerContact}
                  onChange={(e) => setOwnerContact(e.target.value)}
                  placeholder="e.g., +255 712 345 678"
                  className="mt-1"
                />
                {errors.ownerContact && <p className="text-xs text-red-600 mt-1">{errors.ownerContact}</p>}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">Creation Checklist</p>
                  <p className="text-xs text-muted-foreground mt-1">Matches the required documents and location.</p>
                </div>
                <div className={`flex items-center gap-2 ${hasAllDocs ? "text-emerald-600" : "text-muted-foreground"}`}>
                  <CheckCircle2 className={`h-5 w-5 ${hasAllDocs ? "" : "opacity-40"}`} />
                  <span className="text-sm font-medium">{hasAllDocs ? "Ready" : "In progress"}</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Business License</span>
                  <span className={businessLicenseDoc.file ? "text-emerald-600 font-semibold" : "text-muted-foreground"}>
                    {businessLicenseDoc.file ? "Uploaded" : "Pending"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">TIN Certificate</span>
                  <span className={tinCertificateDoc.file ? "text-emerald-600 font-semibold" : "text-muted-foreground"}>
                    {tinCertificateDoc.file ? "Uploaded" : "Pending"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Owner ID Proof</span>
                  <span className={ownerIdProofDoc.file ? "text-emerald-600 font-semibold" : "text-muted-foreground"}>
                    {ownerIdProofDoc.file ? "Uploaded" : "Pending"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">GPS Location</span>
                  <span className={location.lat != null && location.lng != null ? "text-emerald-600 font-semibold" : "text-muted-foreground"}>
                    {location.lat != null && location.lng != null ? "Selected" : "Pending"}
                  </span>
                </div>
              </div>
            </div>
            {errors.location && <p className="text-xs text-red-600">{errors.location}</p>}
          </div>
        </div>

        <div className="mt-6">
          <p className="text-sm font-semibold text-foreground mb-3">Upload Documents</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <DocumentUploadCard
                kind="businessLicense"
                title="Business License"
                subtitle="PDF or image"
                accept="application/pdf,image/*"
                value={businessLicenseDoc}
                onChange={setBusinessLicenseDoc}
              />
              {errors.businessLicenseDoc && <p className="text-xs text-red-600 mt-1">{errors.businessLicenseDoc}</p>}
            </div>
            <div>
              <DocumentUploadCard
                kind="tinCertificate"
                title="TIN Certificate"
                subtitle="Image or scan"
                accept="application/pdf,image/*"
                value={tinCertificateDoc}
                onChange={setTinCertificateDoc}
              />
              {errors.tinCertificateDoc && <p className="text-xs text-red-600 mt-1">{errors.tinCertificateDoc}</p>}
            </div>
            <div>
              <DocumentUploadCard
                kind="ownerIdProof"
                title="Owner ID Proof"
                subtitle="National ID or passport"
                accept="application/pdf,image/*"
                value={ownerIdProofDoc}
                onChange={setOwnerIdProofDoc}
              />
              {errors.ownerIdProofDoc && <p className="text-xs text-red-600 mt-1">{errors.ownerIdProofDoc}</p>}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <LocationPickerInline value={location} onChange={setLocation} />
          <p className="text-xs text-muted-foreground mt-2">* Use the map to choose exact GPS coordinates.</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-6 pt-4 border-t border-border">
          <Button type="button" variant="outline" onClick={handleCancel} className="w-full sm:w-auto">
            Cancel
          </Button>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white font-semibold"
            >
              {isSubmitting ? "Creating..." : "Create Pharmacy"}
            </Button>
          </div>
        </div>
      </Card>

      {created && (
        <Dialog
          open={!!created}
          onOpenChange={(open) => {
            if (!open) setCreated(null);
          }}
        >
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Pharmacy created
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-lg border border-border p-3 bg-muted/30">
                  <p className="text-xs text-muted-foreground">Tenant ID</p>
                  <p className="font-semibold">{created.tenantId}</p>
                </div>
                <div className="rounded-lg border border-border p-3 bg-muted/30 md:col-span-2">
                  <p className="text-xs text-muted-foreground">Subdomain</p>
                  <p className="font-semibold">{created.subdomain}</p>
                </div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-sm font-semibold">Activation status</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {created.status === "pending_review"
                    ? "Pending Super Admin review. You can approve or suspend it after creation."
                    : "Active and ready to use."}
                </p>
              </div>
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2">
                <p className="text-sm font-semibold text-foreground">Customer mobile app URL (auto-generated)</p>
                <p className="text-xs text-muted-foreground">
                  Tenant slug: <span className="font-mono font-medium text-foreground">{created.tenantSlug}</span>
                  {" · "}
                  Base: <span className="font-mono text-foreground break-all">{created.portalBaseUsed}</span>
                </p>
                <div className="bg-white border border-primary/20 rounded-lg p-2.5 flex items-center justify-between group">
                  <code className="text-sm font-mono break-all text-primary">{created.customerMobileAppUrl}</code>
                  <div className="flex gap-1 ml-2 shrink-0">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-primary hover:bg-primary/10"
                      onClick={() => {
                        navigator.clipboard.writeText(created.customerMobileAppUrl);
                        toast.success("Portal URL copied!");
                      }}
                      title="Copy URL"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-primary hover:bg-primary/10"
                      asChild
                      title="Open in new tab"
                    >
                      <a href={created.customerMobileAppUrl} target="_blank" rel="noreferrer">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Optional custom domain per pharmacy can be assigned later; until then links use the platform base URL.
                </p>
              </div>

              <div className="rounded-lg border border-border p-4 bg-muted/30 flex flex-col items-center">
                <p className="text-sm font-semibold mb-2 flex items-center gap-2">
                  <QrCode className="w-4 h-4" /> Official Verification QR
                </p>
                <div className="bg-white p-3 rounded-lg shadow-sm border border-border">
                  {/* Provide the hostname based absolute URL to the verify page */}
                  <QRCodeSVG 
                    value={`${window.location.protocol}//${window.location.host}/verify/${created.tenantId}`} 
                    size={160} 
                  />
                </div>
                <p className="text-xs text-center text-muted-foreground mt-3 w-3/4">
                  Customers can scan this QR code to view the official legal compliance details and trust certificate for this pharmacy.
                </p>
              </div>

              <div className="flex gap-3 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    router.push("/super-admin/pharmacies");
                  }}
                >
                  View Created Pharmacy
                </Button>
                <Button type="button" onClick={() => router.push("/super-admin/pharmacies")} className="bg-emerald-500 hover:bg-emerald-600 text-white">
                  Done
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

