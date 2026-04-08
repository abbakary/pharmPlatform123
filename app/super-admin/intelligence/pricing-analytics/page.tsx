"use client";

import { useEffect, useState } from "react";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Minus,
  Loader2,
  RefreshCcw,
  Search,
  Building2,
  ArrowRight,
  Info
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchPlatformPricingAnalytics, type PlatformPricingAnalytics } from "@/lib/platform-api";
import { formatTZS } from "@/lib/mock-data";
import { toast } from "sonner";

export default function PricingAnalyticsPage() {
  const [analytics, setAnalytics] = useState<PlatformPricingAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadPricing();
  }, []);

  const loadPricing = async () => {
    try {
      setLoading(true);
      const data = await fetchPlatformPricingAnalytics();
      setAnalytics(data);
    } catch (err) {
      toast.error("Failed to load pricing analytics");
    } finally {
      setLoading(false);
    }
  };

  const filteredPricing = analytics.filter(a =>
    a.product_name.toLowerCase().includes(search.toLowerCase()) ||
    a.pharmacy_name.toLowerCase().includes(search.toLowerCase())
  );

  const getSuggestionBadge = (suggestion: string) => {
    switch (suggestion) {
      case "increase":
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 gap-1">
          <TrendingUp className="h-3 w-3" /> Increase
        </Badge>;
      case "decrease":
        return <Badge className="bg-red-100 text-red-800 border-red-200 gap-1">
          <TrendingDown className="h-3 w-3" /> Decrease
        </Badge>;
      default:
        return <Badge variant="outline" className="gap-1">
          <Minus className="h-3 w-3" /> Stable
        </Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <DollarSign className="h-8 w-8 text-blue-600" />
            Pricing Analytics
          </h1>
          <p className="text-muted-foreground mt-1">
            Analyze pricing trends and improve margin performance across all tenants.
          </p>
        </div>
        <Button variant="outline" onClick={loadPricing}>
          <RefreshCcw className="h-4 w-4 mr-2" />
          Refresh Intelligence
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 bg-blue-600 text-white">
          <div className="flex items-center gap-3 mb-4">
            <Info className="h-6 w-6 text-blue-200" />
            <h3 className="font-bold">Market Analysis</h3>
          </div>
          <p className="text-sm text-blue-100">
            Platform AI analyzes 1,000+ price points to suggest optimal margins for tenants.
          </p>
        </Card>

        <Card className="p-6 border-l-4 border-l-emerald-500">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Pricing Accuracy</p>
          <h2 className="text-3xl font-bold text-emerald-900 mt-1">94.8%</h2>
          <p className="text-xs text-muted-foreground mt-2">Alignment with regional market rates</p>
        </Card>

        <Card className="p-6 border-l-4 border-l-blue-500">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Monitored SKUs</p>
          <h2 className="text-3xl font-bold text-blue-900 mt-1">{analytics.length}</h2>
          <p className="text-xs text-muted-foreground mt-2">Active products across all tenants</p>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-6 gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by product or pharmacy..."
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Product Name</TableHead>
                <TableHead>Pharmacy Tenant</TableHead>
                <TableHead className="text-right">Current Price</TableHead>
                <TableHead className="text-right">Market Avg.</TableHead>
                <TableHead>AI Suggestion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPricing.map((item, idx) => (
                <TableRow key={idx} className="hover:bg-muted/30">
                  <TableCell className="font-semibold">{item.product_name}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      {item.pharmacy_name}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatTZS(item.current_price)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {formatTZS(item.market_avg)}
                  </TableCell>
                  <TableCell>
                    {getSuggestionBadge(item.suggestion)}
                  </TableCell>
                </TableRow>
              ))}
              {filteredPricing.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    No pricing data found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            Profit Margin Insights
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Tenants using AI-suggested pricing see an average of 12% increase in net profit margins within 60 days.
          </p>
          <Button variant="outline" className="w-full">
            View Margin Reports
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Card>
        <Card className="p-6">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-blue-600" />
            Pricing Strategy
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Currently optimized for <b>Market Penetration</b> across all regions. You can adjust the global strategy in platform settings.
          </p>
          <Button variant="outline" className="w-full">
            Adjust Strategy
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Card>
      </div>
    </div>
  );
}
