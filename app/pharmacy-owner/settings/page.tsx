"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  getPlatformSession,
  changePlatformPassword,
  verifyPortalPassword,
} from "@/lib/platform-auth";
import {
  getPharmacyProfileByOwnerEmail,
  type PharmacyTenantProfile,
  type StoredSensitiveDocument,
} from "@/lib/pharmacy-tenant-store";
import {
  buildCustomerPortalUrlForPharmacyProfile,
  getDefaultCustomerPortalBaseUrl,
} from "@/lib/customer-app-url";
import {
  isSensitiveVaultUnlocked,
  lockSensitiveVault,
  unlockSensitiveVault,
} from "@/lib/sensitive-doc-session";
import {
  Building2,
  Eye,
  FileText,
  Info,
  Lock,
  Mail,
  ShieldAlert,
  Link2,
  Copy,
} from "lucide-react";

const SUPER_ADMIN_CONTACT = "admin@medicare.tz";
const SUPER_ADMIN_CONTACT_ALT = "admin@example.com";

function ReadOnlyField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-muted-foreground">{label}</Label>
      <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-foreground">
        {value || "—"}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [ownerEmail, setOwnerEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<PharmacyTenantProfile | null>(null);

  const [currentPw, setCurrentPw] = useState("");
  const [nextPw, setNextPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState<null | { type: "ok" | "err"; text: string }>(null);
  const [pwBusy, setPwBusy] = useState(false);

  const [authOpen, setAuthOpen] = useState(false);
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingDoc, setPendingDoc] = useState<StoredSensitiveDocument | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [vaultTick, setVaultTick] = useState(0);

  useEffect(() => {
    const s = getPlatformSession();
    if (!s?.email) return;
    setOwnerEmail(s.email);
    setProfile(getPharmacyProfileByOwnerEmail(s.email));
  }, []);

  const vaultUnlocked = useMemo(() => {
    if (!ownerEmail) return false;
    void vaultTick;
    return isSensitiveVaultUnlocked(ownerEmail);
  }, [ownerEmail, vaultTick]);

  const handleChangePassword = () => {
    setPwMsg(null);
    if (!ownerEmail) {
      setPwMsg({ type: "err", text: "Not signed in." });
      return;
    }
    if (!currentPw || !nextPw || !confirmPw) {
      setPwMsg({ type: "err", text: "Fill in all password fields." });
      return;
    }
    if (nextPw.length < 8) {
      setPwMsg({ type: "err", text: "New password must be at least 8 characters." });
      return;
    }
    if (nextPw !== confirmPw) {
      setPwMsg({ type: "err", text: "New password and confirmation do not match." });
      return;
    }
    setPwBusy(true);
    void (async () => {
      const result = await changePlatformPassword(currentPw, nextPw);
      setPwBusy(false);
      if (!result.ok) {
        setPwMsg({ type: "err", text: result.error });
        return;
      }
      setCurrentPw("");
      setNextPw("");
      setConfirmPw("");
      lockSensitiveVault(ownerEmail);
      setPwMsg({
        type: "ok",
        text: "Password updated. Use it next time you sign in.",
      });
    })();
  };

  const openDoc = (doc: StoredSensitiveDocument) => {
    if (!ownerEmail) return;
    if (vaultUnlocked) {
      setPendingDoc(doc);
      setPreviewOpen(true);
      return;
    }
    setPendingDoc(doc);
    setAuthPassword("");
    setAuthError(null);
    setAuthOpen(true);
  };

  const confirmDocAuth = () => {
    if (!ownerEmail || !pendingDoc) return;
    void (async () => {
      const ok = await verifyPortalPassword(ownerEmail, authPassword);
      if (!ok) {
        setAuthError("Incorrect password.");
        return;
      }
      unlockSensitiveVault(ownerEmail);
      setAuthOpen(false);
      setAuthPassword("");
      setAuthError(null);
      setPreviewOpen(true);
      setVaultTick((t) => t + 1);
    })();
  };

  const docs = profile?.documents ?? [];

  const customerAppUrl = useMemo(
    () => (profile ? buildCustomerPortalUrlForPharmacyProfile(profile) : ""),
    [profile]
  );

  const defaultPortalBase = useMemo(() => getDefaultCustomerPortalBaseUrl(), []);

  const copyCustomerUrl = async () => {
    if (!customerAppUrl) return;
    try {
      await navigator.clipboard.writeText(customerAppUrl);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Pharmacy info</h1>
          <p className="mt-2 text-muted-foreground">
            Registration details are maintained by Super Admin. You may only change your portal password here.
          </p>
        </div>
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>Edits require Super Admin</AlertTitle>
        <AlertDescription className="space-y-2">
          <p>
            To update pharmacy name, contacts, compliance documents, location, branding, or to close this pharmacy
            account, contact the platform Super Admin team.
          </p>
          <p className="flex flex-wrap items-center gap-2">
            <Mail className="h-4 w-4 shrink-0" />
            <a href={`mailto:${SUPER_ADMIN_CONTACT}`} className="font-medium text-primary underline-offset-4 hover:underline">
              {SUPER_ADMIN_CONTACT}
            </a>
            <span className="text-muted-foreground">or</span>
            <a
              href={`mailto:${SUPER_ADMIN_CONTACT_ALT}`}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {SUPER_ADMIN_CONTACT_ALT}
            </a>
          </p>
        </AlertDescription>
      </Alert>

      {profile ? (
        <Card className="border-primary/20 p-6">
          <div className="flex items-start gap-2 text-lg font-semibold">
            <Link2 className="h-5 w-5 shrink-0 text-primary" />
            Customer mobile app link
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Share this URL with customers for your storefront. It is built from the platform base URL
            {defaultPortalBase ? (
              <span className="font-mono text-xs text-foreground"> ({defaultPortalBase})</span>
            ) : (
              " (or the current site when opened in the browser)"
            )}
            , plus your tenant slug. A custom domain for your pharmacy can be configured by Super Admin later.
          </p>
          {profile.customerPortalBaseUrlOverride ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Custom origin override (set by Super Admin):{" "}
              <span className="font-mono text-foreground">{profile.customerPortalBaseUrlOverride}</span>
            </p>
          ) : null}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-sm break-all">
              {customerAppUrl || "—"}
            </div>
            <Button type="button" variant="outline" size="sm" className="shrink-0 gap-1" onClick={copyCustomerUrl}>
              <Copy className="h-4 w-4" />
              Copy
            </Button>
          </div>
        </Card>
      ) : null}

      {profile ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2 space-y-6">
            <div className="flex items-center gap-2 text-lg font-semibold">
              <Building2 className="h-5 w-5" />
              Business (read-only)
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <ReadOnlyField label="Tenant ID" value={profile.tenantId} />
              <ReadOnlyField label="Subdomain" value={profile.subdomain ?? "—"} />
              <ReadOnlyField label="Pharmacy name" value={profile.pharmacyName} />
              <ReadOnlyField label="Owner name" value={profile.ownerDisplayName} />
              <ReadOnlyField label="Owner contact" value={profile.ownerContact} />
              <ReadOnlyField label="Portal email" value={profile.ownerPortalEmail} />
              <ReadOnlyField label="Business license no." value={profile.businessLicenseNo} />
              <ReadOnlyField label="TIN" value={profile.tinNumber} />
              <ReadOnlyField
                label="GPS"
                value={
                  profile.location.lat != null && profile.location.lng != null
                    ? `${profile.location.lat.toFixed(5)}, ${profile.location.lng.toFixed(5)}`
                    : "—"
                }
              />
              <ReadOnlyField label="Address (registered)" value={profile.location.address ?? profile.addressLine} />
              <ReadOnlyField label="Public email" value={profile.publicEmail} />
              <ReadOnlyField label="Public phone" value={profile.publicPhone} />
              <ReadOnlyField label="Address (public)" value={profile.addressLine} />
              <ReadOnlyField label="Opening hours" value={profile.hours} />
              <ReadOnlyField label="Website" value={profile.website} />
            </div>
            {profile.internalNotes ? (
              <ReadOnlyField label="Internal notes (from Super Admin)" value={profile.internalNotes} />
            ) : null}
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="font-semibold">Branding</h2>
            <p className="text-sm text-muted-foreground">
              Logo and storefront branding are updated by Super Admin after your request.
            </p>
            <div className="rounded-lg border border-dashed border-border bg-muted/30 p-8 text-center text-sm text-muted-foreground">
              No local uploads — contact Super Admin
            </div>
            <Button type="button" variant="outline" className="w-full" disabled>
              Upload logo
            </Button>
          </Card>
        </div>
      ) : ownerEmail ? (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>No tenant profile linked</AlertTitle>
          <AlertDescription>
            Your account is not linked to a registered pharmacy in this demo. Ask Super Admin to complete registration
            for <span className="font-medium">{ownerEmail}</span>.
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <FileText className="h-5 w-5" />
          Compliance documents
        </div>
        <p className="text-sm text-muted-foreground">
          Viewing file details requires re-entering your portal password. After verification, viewing stays unlocked for
          a short time in this browser session.
        </p>
        {docs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No documents on file.</p>
        ) : (
          <ul className="space-y-2">
            {docs.map((d) => (
              <li
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium">{d.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.fileName} · uploaded {new Date(d.uploadedAt).toLocaleString()}
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" className="gap-1" onClick={() => openDoc(d)}>
                  <Eye className="h-4 w-4" />
                  View
                </Button>
              </li>
            ))}
          </ul>
        )}
        {ownerEmail && vaultUnlocked ? (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">
            Sensitive viewing unlocked for this session (expires after a few minutes of use).
          </p>
        ) : null}
      </Card>

      <Card className="p-6 space-y-4 border-primary/20">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <Lock className="h-5 w-5" />
          Change portal password
        </div>
        <p className="text-sm text-muted-foreground">This is the only setting you can change without Super Admin.</p>
        <div className="grid max-w-md grid-cols-1 gap-3">
          <div className="space-y-2">
            <Label htmlFor="cur-pw">Current password</Label>
            <Input
              id="cur-pw"
              type="password"
              autoComplete="current-password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-pw">New password</Label>
            <Input
              id="new-pw"
              type="password"
              autoComplete="new-password"
              value={nextPw}
              onChange={(e) => setNextPw(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="conf-pw">Confirm new password</Label>
            <Input
              id="conf-pw"
              type="password"
              autoComplete="new-password"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
            />
          </div>
          <Button type="button" onClick={handleChangePassword} disabled={pwBusy}>
            {pwBusy ? "Updating…" : "Update password"}
          </Button>
          {pwMsg ? (
            <p className={`text-sm ${pwMsg.type === "ok" ? "text-emerald-600" : "text-destructive"}`} role="status">
              {pwMsg.text}
            </p>
          ) : null}
        </div>
      </Card>

      <Card className="border-destructive/30 p-6">
        <h2 className="font-semibold text-destructive">Close pharmacy account</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You cannot delete or suspend this tenant from the owner portal. Only Super Admin can remove or archive a
          pharmacy after verification.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" className="mt-4 border-destructive/50 text-destructive hover:bg-destructive/10">
              I need to close this account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Contact Super Admin</AlertDialogTitle>
              <AlertDialogDescription className="space-y-3 text-left">
                <span className="block">
                  Account closure and data handling are processed by the platform team. Send a request to:
                </span>
                <span className="block font-medium text-foreground">{SUPER_ADMIN_CONTACT}</span>
                <span className="block text-muted-foreground">or {SUPER_ADMIN_CONTACT_ALT}</span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Back</AlertDialogCancel>
              <AlertDialogAction asChild>
                <a href={`mailto:${SUPER_ADMIN_CONTACT}?subject=Pharmacy%20account%20closure%20request`}>Open email</a>
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        <Link href="/pharmacy-owner" className="underline-offset-4 hover:underline">
          Back to dashboard
        </Link>
      </p>

      <Dialog open={authOpen} onOpenChange={setAuthOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm your password</DialogTitle>
            <DialogDescription>
              Enter your portal password to view sensitive compliance documents.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="vault-pw">Password</Label>
            <Input
              id="vault-pw"
              type="password"
              autoComplete="current-password"
              value={authPassword}
              onChange={(e) => {
                setAuthPassword(e.target.value);
                setAuthError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") confirmDocAuth();
              }}
            />
            {authError ? <p className="text-sm text-destructive">{authError}</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAuthOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={confirmDocAuth}>
              Verify
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={previewOpen}
        onOpenChange={(o) => {
          setPreviewOpen(o);
          if (!o) setPendingDoc(null);
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{pendingDoc?.label ?? "Document"}</DialogTitle>
            <DialogDescription>
              {pendingDoc ? `${pendingDoc.fileName} · ${pendingDoc.mimeType}` : null}
            </DialogDescription>
          </DialogHeader>
          {pendingDoc?.dataUrl && pendingDoc.mimeType.startsWith("image/") ? (
            <img src={pendingDoc.dataUrl} alt="" className="max-h-[60vh] w-full rounded-md object-contain" />
          ) : pendingDoc?.dataUrl && pendingDoc.mimeType === "application/pdf" ? (
            <object
              title={pendingDoc.fileName}
              data={pendingDoc.dataUrl}
              type="application/pdf"
              className="h-[60vh] w-full rounded-md border"
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Preview is not stored in this browser for this file (demo). Filename and metadata are shown above; ask
              Super Admin for a certified copy if needed.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
