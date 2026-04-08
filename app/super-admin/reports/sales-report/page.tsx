"use client";

import { useEffect, useState } from "react";
import {
  FileText,
  Download,
  Filter,
  Calendar,
  Search,
  Building2,
  DollarSign,
  Loader2,
  RefreshCcw
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { fetchPlatformSalesReport, type PlatformSalesReport } from "@/lib/platform-api";
import { formatTZS } from "@/lib/mock-data";
import { toast } from "sonner";
import { format } from "date-fns";

export default function SalesReportPage() {
  const [sales, setSales] = useState<PlatformSalesReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadSales();
  }, []);

  const loadSales = async () => {
    try {
      setLoading(true);
      const data = await fetchPlatformSalesReport();
      setSales(data);
    } catch (err) {
      toast.error("Failed to load platform sales report");
    } finally {
      setLoading(false);
    }
  };

  const filteredSales = sales.filter(s =>
    s.pharmacy_name.toLowerCase().includes(search.toLowerCase()) ||
    s.payment_method.toLowerCase().includes(search.toLowerCase())
  );

  const totalAmount = filteredSales.reduce((acc, curr) => acc + curr.amount, 0);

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
            <FileText className="h-8 w-8 text-blue-600" />
            Platform Sales Report
          </h1>
          <p className="text-muted-foreground mt-1">
            Comprehensive sales data across all pharmacy tenants.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadSales}>
            <RefreshCcw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
          <h2 className="text-2xl font-bold text-blue-900 mt-2">{formatTZS(totalAmount)}</h2>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Total Transactions</p>
          <h2 className="text-2xl font-bold text-emerald-900 mt-2">{filteredSales.length}</h2>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-muted-foreground">Avg. Transaction Value</p>
          <h2 className="text-2xl font-bold text-purple-900 mt-2">
            {formatTZS(filteredSales.length > 0 ? totalAmount / filteredSales.length : 0)}
          </h2>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-6 gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by pharmacy or payment..."
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Calendar className="h-4 w-4 mr-2" />
              Last 30 Days
            </Button>
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4 mr-2" />
              Filter
            </Button>
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Date & Time</TableHead>
                <TableHead>Pharmacy Tenant</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSales.map((sale) => (
                <TableRow key={sale.id} className="hover:bg-muted/30">
                  <TableCell className="font-medium">
                    {format(new Date(sale.date), "MMM d, yyyy HH:mm")}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      {sale.pharmacy_name}
                    </div>
                  </TableCell>
                  <TableCell>{sale.items_count} items</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="capitalize">
                      {sale.payment_method}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-bold text-emerald-700">
                    {formatTZS(sale.amount)}
                  </TableCell>
                </TableRow>
              ))}
              {filteredSales.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    No sales records found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
