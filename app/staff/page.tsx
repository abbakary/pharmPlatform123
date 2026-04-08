"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatTZS, formatShortTZS } from "@/lib/utils";
import { fetchSales, type Sale } from "@/lib/sales-api";
import { fetchStaffProducts } from "@/lib/catalog-api";
import { fetchAIInsights, type AIInsight } from "@/lib/analytics-api";
import { usePlatformAuth } from "@/lib/platform-auth-context";
import {
  Package,
  AlertTriangle,
  ShoppingCart,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Receipt,
  Loader2,
  Share2,
  ExternalLink,
  Store,
  QrCode,
  Copy
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { buildCustomerPortalUrlForPharmacyProfile } from "@/lib/customer-portal";

export default function StaffDashboard() {
  const { session } = usePlatformAuth();
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        // Use individual try-catches to ensure partial data still loads
        const loadSales = async () => {
          try {
            const data = await fetchSales();
            if (data) setSales(data);
          } catch (err) {
            console.error("Dashboard: Failed to load sales", err);
          }
        };

        const loadProducts = async () => {
          try {
            const data = await fetchStaffProducts();
            if (data) setProducts(data);
          } catch (err) {
            console.error("Dashboard: Failed to load products", err);
          }
        };

        const loadInsights = async () => {
          try {
            const data = await fetchAIInsights();
            if (data) setInsights(data);
          } catch (err) {
            console.error("Dashboard: Failed to load insights", err);
          }
        };

        await Promise.all([loadSales(), loadProducts(), loadInsights()]);
      } catch (err) {
        toast.error("Error initializing dashboard");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const portalUrl = buildCustomerPortalUrlForPharmacyProfile({
    subdomain: session?.pharmacySlug || "pharmacy",
  });

  const handleCopyPortalUrl = () => {
    navigator.clipboard.writeText(portalUrl);
    toast.success("Customer portal link copied!");
  };

  const handleSharePortal = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: session?.displayName || "Our Pharmacy",
          text: `Shop online at ${session?.displayName || "our pharmacy"}!`,
          url: portalUrl,
        });
      } catch (err) {
        console.error("Share failed:", err);
      }
    } else {
      handleCopyPortalUrl();
    }
  };

  const today = new Date().toISOString().split("T")[0];

  const todaySales = useMemo(
    () => sales.filter((s) => s.createdAt && s.createdAt.startsWith(today)),
    [sales, today]
  );

  const kpis = useMemo(() => {
    const total = todaySales.reduce((a, s) => a + (s.totalTzs || 0), 0);
    const tx = todaySales.length;
    const items = todaySales.reduce((a, s) => a + (s.items?.reduce((acc, item) => acc + (item.quantity || 0), 0) || 0), 0);
    const avg = tx ? Math.round(total / tx) : 0;
    return { total, tx, items, avg };
  }, [todaySales]);

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock !== undefined && p.stock > 0 && p.stock <= 25).length,
    [products]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  const pharmacyName = session?.displayName || "Pharmacy";

  return (
    <div className="p-4 md:p-6 space-y-8 max-w-7xl mx-auto">
      <div className="relative overflow-hidden rounded-2xl border border-cyan-200/60 bg-gradient-to-br from-cyan-600 via-teal-600 to-emerald-700 p-6 md:p-8 text-white shadow-lg shadow-cyan-900/20">
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-emerald-400/20 blur-xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium text-white/85">Staff workspace</p>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{pharmacyName} — Point of Sale</h1>
            <p className="mt-2 max-w-xl text-sm text-white/80">
              Today&apos;s performance, stock alerts, and shortcuts to POS, inventory, and orders.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              className="bg-white text-teal-800 hover:bg-white/90 shadow-md"
            >
              <Link href="/staff/pos" className="gap-2">
                <ShoppingCart className="h-4 w-4" />
                Open POS
              </Link>
            </Button>
            <Button
              asChild
              variant="secondary"
              className="border border-white/30 bg-white/10 text-white hover:bg-white/20"
            >
              <Link href="/staff/inventory" className="gap-2">
                <Package className="h-4 w-4" />
                Inventory
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Customer Portal Share Card */}
      <Card className="p-4 border-cyan-200/50 bg-gradient-to-r from-cyan-50/50 to-teal-50/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex-1">
          <div className="flex items-center gap-2 text-teal-800 font-bold mb-1">
            <Store className="h-5 w-5" />
            <span>Customer Mobile Portal</span>
          </div>
          <p className="text-sm text-teal-700/80 mb-4">Share this link directly with customers for online orders.</p>
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <div className="bg-white border border-teal-100 rounded-lg p-2.5 flex items-center justify-between group min-w-[200px]">
              <code className="text-[11px] text-teal-800 font-mono truncate mr-2 w-full max-w-[250px]">
                {portalUrl}
              </code>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-teal-600 hover:bg-teal-50 shrink-0"
                onClick={handleCopyPortalUrl}
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                size="sm"
                className="flex-1 sm:flex-none bg-teal-600 hover:bg-teal-700 text-white gap-2"
                onClick={handleSharePortal}
              >
                <Share2 className="h-4 w-4" />
                Share
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 sm:flex-none border-teal-200 text-teal-700 hover:bg-teal-50"
                asChild
              >
                <a href={portalUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </div>

        {session?.pharmacyId && (
          <div className="bg-white/80 p-3 mt-2 lg:mt-0 rounded-xl border border-teal-200 shadow-sm flex items-center gap-4 min-w-[280px]">
            <div className="bg-white p-2 rounded-lg border border-teal-100 shadow-sm">
              <QRCodeSVG
                value={`${typeof window !== 'undefined' ? window.location.protocol + '//' + window.location.host : ''}/verify/${session.pharmacyId}`}
                size={72}
              />
            </div>
            <div>
              <p className="text-sm font-semibold text-teal-900 flex items-center gap-1"><QrCode className="w-4 h-4" /> Verification QR</p>
              <p className="text-[10px] text-teal-700 leading-tight mt-1">Let customers scan this to verify compliance.</p>
            </div>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-cyan-200/50 bg-card/80 p-5 shadow-sm backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Today&apos;s sales</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{formatShortTZS(kpis.total)}</p>
              <p className="mt-1 text-xs text-emerald-600 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                {kpis.tx} transactions
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-inner">
              <Receipt className="h-5 w-5" />
            </div>
          </div>
        </Card>
        <Card className="border-cyan-200/50 bg-card/80 p-5 shadow-sm backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Items sold</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{kpis.items}</p>
              <p className="mt-1 text-xs text-muted-foreground">Units across all receipts</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-cyan-600 text-white shadow-inner">
              <Package className="h-5 w-5" />
            </div>
          </div>
        </Card>
        <Card className="border-cyan-200/50 bg-card/80 p-5 shadow-sm backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Avg. ticket</p>
              <p className="mt-1 text-2xl font-bold text-foreground">{formatTZS(kpis.avg)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Per completed sale</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-400 to-indigo-600 text-white shadow-inner">
              <Sparkles className="h-5 w-5" />
            </div>
          </div>
        </Card>
        <Card className="border-amber-200/60 bg-gradient-to-br from-amber-50/90 to-orange-50/50 p-5 shadow-sm dark:from-amber-950/40 dark:to-orange-950/20 dark:border-amber-900/50">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-amber-900/80 dark:text-amber-200/90">Watch list</p>
              <p className="mt-1 text-2xl font-bold text-amber-950 dark:text-amber-100">{lowStockCount}</p>
              <p className="mt-1 text-xs text-amber-800/80 dark:text-amber-300/80">SKUs at or below 25 units</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/90 text-amber-950 shadow-inner">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border-border/80 overflow-hidden">
          <div className="border-b border-border/80 bg-muted/30 px-5 py-4">
            <h2 className="font-semibold text-foreground">Recent sales (today)</h2>
            <p className="text-sm text-muted-foreground">Live feed from POS</p>
          </div>
          <div className="divide-y divide-border/80">
            {todaySales.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">No sales recorded yet today.</p>
            ) : (
              todaySales.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-4 px-5 py-3">
                  <div>
                    <p className="font-mono text-xs text-muted-foreground">{s.id}</p>
                    <p className="text-sm font-medium">
                      {s.paymentMethod === "mpesa"
                        ? "M-Pesa"
                        : s.paymentMethod === "tigopesa"
                          ? "Tigo Pesa"
                          : s.paymentMethod === "airtel_money"
                            ? "Airtel Money"
                            : "Cash"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400">{formatTZS(s.totalTzs)}</p>
                    <p className="text-xs text-muted-foreground">{s.items.reduce((acc, i) => acc + i.quantity, 0)} items</p>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="border-t border-border/80 bg-muted/20 px-5 py-3">
            <Button asChild variant="ghost" className="w-full justify-between text-teal-700 dark:text-teal-400">
              <Link href="/staff/pos">
                Continue selling
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </Card>

        <Card className="border-border/80 overflow-hidden">
          <div className="border-b border-border/80 bg-muted/30 px-5 py-4">
            <h2 className="font-semibold text-foreground">AI Insights & Alerts</h2>
            <p className="text-sm text-muted-foreground">Real-time inventory and trend intelligence</p>
          </div>
          <div className="space-y-0 max-h-[320px] overflow-y-auto">
            {insights.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">No active alerts or insights.</p>
            ) : (
              insights.map((insight, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-3 border-b border-border/60 px-5 py-3 last:border-0 ${insight.priority === "high" ? "bg-red-500/5" : "bg-amber-500/5"
                    }`}
                >
                  <AlertTriangle
                    className={`mt-0.5 h-4 w-4 shrink-0 ${insight.priority === "high" ? "text-red-500" : "text-amber-500"
                      }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{insight.message}</p>
                    <p className="text-xs text-muted-foreground capitalize">{insight.type.replace("_", " ")}</p>
                  </div>
                  <Badge
                    variant="secondary"
                    className={
                      insight.priority === "high"
                        ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
                        : "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                    }
                  >
                    {insight.priority}
                  </Badge>
                </div>
              ))
            )}
          </div>
          <div className="border-t border-border/80 bg-muted/20 px-5 py-3">
            <Button asChild variant="outline" className="w-full border-cyan-200/80 text-teal-800 hover:bg-cyan-50 dark:border-cyan-800 dark:text-teal-300 dark:hover:bg-cyan-950/50">
              <Link href="/staff/inventory">View full inventory</Link>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
