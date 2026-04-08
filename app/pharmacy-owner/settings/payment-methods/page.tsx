"use client";

import { useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Banknote, CreditCard, Smartphone, Save, Info } from "lucide-react";

const SUPER_ADMIN = "admin@medicare.tz";

type MethodId = "mpesa" | "tigopesa" | "airtel" | "cash" | "card";

type Method = {
  id: MethodId;
  label: string;
  description: string;
  icon: ReactNode;
  enabled: boolean;
  settlement: string;
  feeNote: string;
};

const initial: Method[] = [
  {
    id: "mpesa",
    label: "M-Pesa",
    description: "Vodacom Tanzania",
    icon: <Smartphone className="h-5 w-5 text-emerald-600" />,
    enabled: true,
    settlement: "T+1 to business wallet",
    feeNote: "Approx. 1.5% capped (demo)",
  },
  {
    id: "tigopesa",
    label: "Tigo Pesa",
    description: "MIC Tanzania",
    icon: <Smartphone className="h-5 w-5 text-blue-600" />,
    enabled: true,
    settlement: "T+1",
    feeNote: "Tiered by volume (demo)",
  },
  {
    id: "airtel",
    label: "Airtel Money",
    description: "Airtel Tanzania",
    icon: <Smartphone className="h-5 w-5 text-red-600" />,
    enabled: true,
    settlement: "T+1",
    feeNote: "Approx. 1.4% (demo)",
  },
  {
    id: "cash",
    label: "Cash",
    description: "In-store and COD",
    icon: <Banknote className="h-5 w-5 text-amber-700" />,
    enabled: true,
    settlement: "Immediate",
    feeNote: "No fee",
  },
  {
    id: "card",
    label: "Card",
    description: "Visa / Mastercard",
    icon: <CreditCard className="h-5 w-5 text-slate-600" />,
    enabled: false,
    settlement: "T+2",
    feeNote: "2.9% + TZS 500 per txn (demo)",
  },
];

export default function PaymentMethodsPage() {
  const [methods, setMethods] = useState<Method[]>(initial);
  const [defaultId, setDefaultId] = useState<MethodId>("mpesa");
  const [saved, setSaved] = useState(false);

  const toggle = (id: MethodId) => {
    setMethods((prev) => prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m)));
    setSaved(false);
  };

  const save = () => {
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>View only</AlertTitle>
        <AlertDescription>
          Enabling or disabling payment channels is managed by Super Admin. Email{" "}
          <a href={`mailto:${SUPER_ADMIN}`} className="font-medium text-primary underline-offset-4 hover:underline">
            {SUPER_ADMIN}
          </a>{" "}
          for changes.
        </AlertDescription>
      </Alert>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Payment methods</h1>
          <p className="mt-2 text-muted-foreground">Current configuration (read-only for pharmacy owners).</p>
        </div>
        <Button type="button" className="gap-2" disabled title={`Contact ${SUPER_ADMIN}`} onClick={save}>
          <Save className="h-4 w-4" />
          Save
        </Button>
      </div>

      {saved && (
        <p className="text-sm text-emerald-600" role="status">
          Payment preferences saved for this tenant (demo).
        </p>
      )}

      <Card className="p-6">
        <h2 className="font-semibold mb-4">Default for online orders</h2>
        <div className="flex flex-wrap gap-2">
          {methods
            .filter((m) => m.enabled)
            .map((m) => (
              <Button
                key={m.id}
                type="button"
                size="sm"
                variant={defaultId === m.id ? "default" : "outline"}
                disabled
                title={`Contact ${SUPER_ADMIN}`}
                onClick={() => {
                  setDefaultId(m.id);
                  setSaved(false);
                }}
              >
                {m.label}
              </Button>
            ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Shown first on checkout; customer can still switch if other methods are enabled.
        </p>
      </Card>

      <div className="grid gap-4">
        {methods.map((m) => (
          <Card key={m.id} className="p-6 flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex items-start gap-4 flex-1">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">{m.icon}</div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold">{m.label}</h3>
                  {defaultId === m.id && m.enabled && (
                    <Badge variant="secondary" className="text-xs">
                      Default
                    </Badge>
                  )}
                  {!m.enabled && (
                    <Badge variant="outline" className="text-xs">
                      Off
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{m.description}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Settlement: {m.settlement} · Fees: {m.feeNote}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 md:flex-col md:items-end">
              <Label htmlFor={`sw-${m.id}`} className="text-sm text-muted-foreground">
                Accept
              </Label>
              <Switch id={`sw-${m.id}`} checked={m.enabled} disabled onCheckedChange={() => toggle(m.id)} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
