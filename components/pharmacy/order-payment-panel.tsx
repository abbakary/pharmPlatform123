"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  addOrderPaymentRecord,
  addOrderPaymentRecordApi,
  paymentMethodLabel,
  sumPaymentsForOrder,
  type LoggedPaymentMethod,
  type RxOrder,
} from "@/lib/rx-queue";
import { isApiConfigured } from "@/lib/api-config";
import { formatTZS } from "@/lib/mock-data";
import { Banknote, Plus } from "lucide-react";
import { toast } from "sonner";

const METHODS: LoggedPaymentMethod[] = [
  "cash",
  "mpesa",
  "tigopesa",
  "airtel_money",
  "bank",
  "other",
];

export function OrderPaymentPanel({
  order,
  onRecorded,
}: {
  order: RxOrder;
  onRecorded: () => void;
}) {
  const [method, setMethod] = useState<LoggedPaymentMethod>("cash");
  const [amount, setAmount] = useState("0");
  const [refNote, setRefNote] = useState("");

  const paid = sumPaymentsForOrder(order);

  useEffect(() => {
    setAmount(String(Math.max(0, order.totalTZS - sumPaymentsForOrder(order))));
  }, [order]);
  const remaining = Math.max(0, order.totalTZS - paid);

  const submit = () => {
    const n = Math.floor(Number(amount));
    if (!Number.isFinite(n) || n <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    void (async () => {
      const ok = isApiConfigured()
        ? await addOrderPaymentRecordApi(order.id, {
            method,
            amountTZS: n,
            referenceNote: refNote || undefined,
          })
        : addOrderPaymentRecord(order.id, {
            method,
            amountTZS: n,
            referenceNote: refNote || undefined,
          });
      if (!ok) {
        toast.error("Could not save payment");
        return;
      }
      toast.success("Payment logged", {
        description: `${formatTZS(n)} via ${paymentMethodLabel(method)} — stored for audit.`,
      });
      setRefNote("");
      onRecorded();
    })();
  };

  const statusBadge =
    paid <= 0 ? (
      <Badge variant="secondary">Nothing logged yet</Badge>
    ) : paid < order.totalTZS ? (
      <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">Partially paid</Badge>
    ) : paid === order.totalTZS ? (
      <Badge className="bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">Fully paid (logged)</Badge>
    ) : (
      <Badge variant="destructive">Overpaid (check amounts)</Badge>
    );

  return (
    <div className="space-y-3 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Banknote className="h-4 w-4 text-teal-600" />
          Payments (logged in app)
        </div>
        {statusBadge}
      </div>
      <p className="text-[11px] text-muted-foreground leading-snug">
        Money moves between customer and staff outside this app. Record what was collected so totals stay auditable.
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span>
          Order: <strong>{formatTZS(order.totalTZS)}</strong>
        </span>
        <span>
          Logged: <strong className="text-teal-700 dark:text-teal-400">{formatTZS(paid)}</strong>
        </span>
        {remaining > 0 && paid < order.totalTZS ? (
          <span className="text-amber-800 dark:text-amber-200">Due: {formatTZS(remaining)}</span>
        ) : null}
      </div>

      {(order.paymentRecords ?? []).length > 0 ? (
        <ul className="text-xs space-y-1 border-t border-border/60 pt-2 max-h-28 overflow-y-auto">
          {order.paymentRecords.map((r) => (
            <li key={r.id} className="flex justify-between gap-2 text-muted-foreground">
              <span>
                {paymentMethodLabel(r.method)} · {formatTZS(r.amountTZS)}
                {r.referenceNote ? ` · ${r.referenceNote}` : ""}
              </span>
              <span className="shrink-0 tabular-nums">{new Date(r.recordedAt).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end pt-1">
        <div className="space-y-1">
          <Label className="text-xs">Method</Label>
          <Select value={method} onValueChange={(v) => setMethod(v as LoggedPaymentMethod)}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {METHODS.map((m) => (
                <SelectItem key={m} value={m} className="text-xs">
                  {paymentMethodLabel(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Amount (TZS)</Label>
          <Input
            type="number"
            min={1}
            className="h-9 text-xs"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <Button type="button" size="sm" className="h-9 gap-1 bg-teal-600 hover:bg-teal-700" onClick={submit}>
          <Plus className="h-3.5 w-3.5" />
          Log payment
        </Button>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Reference (optional)</Label>
        <Input
          className="h-8 text-xs"
          placeholder="e.g. M-Pesa code, receipt #"
          value={refNote}
          onChange={(e) => setRefNote(e.target.value)}
        />
      </div>
    </div>
  );
}
