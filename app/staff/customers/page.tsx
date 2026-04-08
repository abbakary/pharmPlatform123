"use client";

import { useEffect, useMemo, useState } from "react";
import { formatTZS, pharmacies } from "@/lib/mock-data";
import { fetchAllCustomers, type Customer } from "@/lib/customer-api";
import { useAuth } from "@/lib/auth-context";
import { buildCustomerPortalUrl, buildWelcomeShareText } from "@/lib/customer-portal";
import { LocationPickerInline, type LocationValue } from "@/components/super-admin/pharmacies/location-picker-inline";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Search,
  User,
  UserPlus,
  MapPin,
  Type,
  Copy,
  Check,
  MessageCircle,
  Send,
  Link2,
  ChevronDown,
  Loader2,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { toast } from "sonner";

const DAR_CENTER = { lat: -6.7924, lng: 39.2083 };

export default function StaffCustomersPage() {
  const { createCustomerAccountByStaff } = useAuth();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCustomers = async () => {
      try {
        setLoading(true);
        const data = await fetchAllCustomers();
        if (data) setCustomers(data);
      } catch (err) {
        toast.error("Failed to load customers");
      } finally {
        setLoading(false);
      }
    };
    loadCustomers();
  }, []);

  const [createOpen, setCreateOpen] = useState(false);
  const [locationTab, setLocationTab] = useState<"map" | "manual">("map");
  const [pharmacySubdomain, setPharmacySubdomain] = useState(pharmacies[0]?.subdomain ?? "medicare");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [mapValue, setMapValue] = useState<LocationValue>({ lat: null, lng: null, address: "" });
  const [mapAddressLine, setMapAddressLine] = useState("");
  const [manualAddress, setManualAddress] = useState("");

  const [customUser, setCustomUser] = useState("");
  const [customPass, setCustomPass] = useState("");
  const [customPin, setCustomPin] = useState("");

  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<{
    username: string;
    password: string;
    pin: string;
  } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const pharmacyMeta = useMemo(
    () => pharmacies.find((p) => p.subdomain === pharmacySubdomain) ?? pharmacies[0],
    [pharmacySubdomain]
  );

  const portalUrl = useMemo(
    () => buildCustomerPortalUrl(pharmacySubdomain),
    [pharmacySubdomain]
  );

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(s) ||
        c.phone.includes(s) ||
        (c.email?.toLowerCase().includes(s) ?? false)
    );
  }, [customers, q]);

  const resetCreateForm = () => {
    setFullName("");
    setPhone("");
    setEmail("");
    setMapValue({ lat: null, lng: null, address: "" });
    setMapAddressLine("");
    setManualAddress("");
    setCustomUser("");
    setCustomPass("");
    setCustomPin("");
    setLocationTab("map");
    setCreated(null);
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      // ignore
    }
  };

  const buildLocation = () => {
    if (locationTab === "map") {
      if (mapValue.lat == null || mapValue.lng == null) return null;
      const addr =
        mapAddressLine.trim() ||
        mapValue.address?.trim() ||
        `${mapValue.lat.toFixed(4)}, ${mapValue.lng.toFixed(4)}`;
      return { lat: mapValue.lat, lng: mapValue.lng, address: addr };
    }
    if (!manualAddress.trim()) return null;
    return {
      lat: DAR_CENTER.lat,
      lng: DAR_CENTER.lng,
      address: manualAddress.trim(),
    };
  };

  const submitCreate = async () => {
    const location = buildLocation();
    setSaving(true);
    try {
      const res = await createCustomerAccountByStaff({
        fullName,
        phone,
        email: email.trim() || undefined,
        username: customUser.trim() || undefined,
        password: customPass.trim() || undefined,
        pin: customPin.trim() || undefined,
        location,
        pharmacySubdomain,
      });
      if (res.success && res.credentials) {
        setCreated(res.credentials);
      } else {
        alert(res.error ?? "Could not create account");
      }
    } finally {
      setSaving(false);
    }
  };

  const shareBody = created
    ? buildWelcomeShareText({
      customerName: fullName.trim() || "Customer",
      portalUrl,
      username: created.username,
      password: created.password,
      pin: created.pin,
      pharmacyName: pharmacyMeta.name,
    })
    : "";

  const openWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(shareBody)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const openSms = () => {
    const body = encodeURIComponent(shareBody);
    window.location.href = `sms:?&body=${body}`;
  };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-violet-700 to-cyan-600 bg-clip-text text-transparent dark:from-violet-400 dark:to-cyan-300">
            Customers
          </h1>
          <p className="text-muted-foreground mt-1 text-sm max-w-xl">
            Look up profiles, or register walk-in customers with delivery location and login credentials. Share the
            pharmacy app link so they can order without registering again.
          </p>
        </div>
        <Button
          type="button"
          className="gap-2 bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-700 hover:to-cyan-700 shrink-0"
          onClick={() => {
            resetCreateForm();
            setCreateOpen(true);
          }}
        >
          <UserPlus className="h-4 w-4" />
          Register customer
        </Button>
      </div>

      <Card className="border-violet-200/40 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-border/80 bg-muted/20">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Name, phone, or email..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead>Customer</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Lifetime</TableHead>
              <TableHead>Last order</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-violet-600" />
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No customers found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((c) => (
                <TableRow key={c.id} className="hover:bg-violet-50/40 dark:hover:bg-violet-950/20">
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-sm">{c.phone}</TableCell>
                  <TableCell className="text-right">{c.total_orders ?? 0}</TableCell>
                  <TableCell className="text-right font-medium text-teal-700 dark:text-teal-400">
                    {formatTZS(c.total_spent ?? 0)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {c.last_order ? new Date(c.last_order).toLocaleDateString() : "Never"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button type="button" size="sm" variant="outline" className="gap-1" onClick={() => setSelected(c)}>
                      <User className="h-3 w-3" />
                      Profile
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Dialog
        open={createOpen}
        onOpenChange={(o) => {
          setCreateOpen(o);
          if (!o) resetCreateForm();
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto border-violet-200/50">
          <DialogHeader>
            <DialogTitle>Register customer (walk-in)</DialogTitle>
            <DialogDescription>
              Creates a customer account in this device&apos;s demo store. Choose the pharmacy portal link to share —
              customers open it to shop that store.
            </DialogDescription>
          </DialogHeader>

          {!created ? (
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="ph">Pharmacy (portal link)</Label>
                <Select value={pharmacySubdomain} onValueChange={setPharmacySubdomain}>
                  <SelectTrigger id="ph">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pharmacies.map((p) => (
                      <SelectItem key={p.id} value={p.subdomain}>
                        {p.name} ({p.subdomain})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground break-all rounded-md bg-muted/50 px-2 py-1.5">
                  <Link2 className="inline h-3 w-3 mr-1" />
                  {portalUrl}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="fn">Full name</Label>
                  <Input id="fn" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Amina Juma" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phn">Phone</Label>
                  <Input id="phn" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+255 7xx xxx xxx" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="em">Email (optional)</Label>
                  <Input id="em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.com" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Delivery location</Label>
                <Tabs value={locationTab} onValueChange={(v) => setLocationTab(v as "map" | "manual")}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="map" className="gap-2">
                      <MapPin className="h-4 w-4" />
                      Map
                    </TabsTrigger>
                    <TabsTrigger value="manual" className="gap-2">
                      <Type className="h-4 w-4" />
                      Type address
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="map" className="mt-3 space-y-2">
                    <LocationPickerInline value={mapValue} onChange={setMapValue} className="overflow-hidden" />
                    <div className="space-y-2">
                      <Label htmlFor="mla">Address line (optional)</Label>
                      <Textarea
                        id="mla"
                        rows={2}
                        placeholder="House / street / landmark — refines the pin label for delivery"
                        value={mapAddressLine}
                        onChange={(e) => setMapAddressLine(e.target.value)}
                      />
                    </div>
                  </TabsContent>
                  <TabsContent value="manual" className="mt-3 space-y-2">
                    <Textarea
                      rows={4}
                      placeholder="Full address: ward, street, city, landmarks..."
                      value={manualAddress}
                      onChange={(e) => setManualAddress(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      We store coordinates at Dar es Salaam center; the customer can fine-tune in the app.
                    </p>
                  </TabsContent>
                </Tabs>
              </div>

              <Collapsible>
                <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
                  <ChevronDown className="h-4 w-4" />
                  Advanced: custom username / password / PIN
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-3 pt-3">
                  <Input placeholder="Username (optional)" value={customUser} onChange={(e) => setCustomUser(e.target.value)} />
                  <Input
                    type="text"
                    placeholder="Password (optional)"
                    value={customPass}
                    onChange={(e) => setCustomPass(e.target.value)}
                    autoComplete="new-password"
                  />
                  <Input
                    placeholder="4-digit PIN (optional)"
                    value={customPin}
                    onChange={(e) => setCustomPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    inputMode="numeric"
                  />
                </CollapsibleContent>
              </Collapsible>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={submitCreate}
                  disabled={saving || !fullName.trim() || !phone.trim()}
                  className="bg-gradient-to-r from-violet-600 to-cyan-600"
                >
                  {saving ? "Saving…" : "Create account"}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 dark:bg-emerald-950/30 dark:border-emerald-900 p-4 space-y-2">
                <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">Hand these credentials to the customer</p>
                {(["username", "password", "pin"] as const).map((key) => (
                  <div key={key} className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-muted-foreground capitalize">{key}</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <code className="truncate font-mono text-xs bg-white dark:bg-black/30 px-2 py-1 rounded">
                        {created[key]}
                      </code>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="shrink-0 h-8 w-8"
                        onClick={() => copyText(key, created[key])}
                      >
                        {copied === key ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Label>Customer portal URL</Label>
                <div className="flex gap-2">
                  <Input readOnly value={portalUrl} className="font-mono text-xs" />
                  <Button type="button" variant="outline" size="icon" onClick={() => copyText("url", portalUrl)}>
                    {copied === "url" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <Button type="button" className="gap-2 bg-[#25D366] hover:bg-[#20bd5a] text-white" onClick={openWhatsApp}>
                  <MessageCircle className="h-4 w-4" />
                  Share via WhatsApp
                </Button>
                <Button type="button" variant="outline" className="gap-2" onClick={openSms}>
                  <Send className="h-4 w-4" />
                  SMS
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="gap-2"
                  onClick={() => copyText("full", shareBody)}
                >
                  {copied === "full" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  Copy message
                </Button>
              </div>

              <p className="text-xs text-muted-foreground">
                Demo only: credentials are stored in browser localStorage. In production, send secrets through secure
                channels only.
              </p>

              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    resetCreateForm();
                  }}
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.name}</DialogTitle>
            <DialogDescription>
              {selected?.phone}
              {selected?.email && ` · ${selected.email}`}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total orders</span>
                <Badge variant="secondary">{selected.totalOrders}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Lifetime value</span>
                <span className="font-semibold text-teal-700 dark:text-teal-400">
                  {formatTZS(selected.totalSpent)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Last order</span>
                <span>{selected.lastOrder}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
