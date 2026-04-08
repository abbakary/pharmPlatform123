"use client";

import { useEffect, useState } from "react";
import {
  Database,
  Download,
  Search,
  Building2,
  Loader2,
  RefreshCcw,
  AlertTriangle,
  Package,
  ArrowRight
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
import { fetchPlatformInventoryReport, type PlatformInventoryReport } from "@/lib/platform-api";
import { formatTZS } from "@/lib/mock-data";
import { toast } from "sonner";

export default function InventoryReportPage() {
  const [inventory, setInventory] = useState<PlatformInventoryReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadInventory();
  }, []);

  const loadInventory = async () => {
    try {
      setLoading(true);
      const data = await fetchPlatformInventoryReport();
      setInventory(data);
    } catch (err) {
      toast.error("Failed to load platform inventory report");
    } finally {
      setLoading(false);
    }
  };

  const filteredInventory = inventory.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.pharmacy_name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  const lowStockCount = filteredInventory.filter(p => p.stock < 10).length;
  const totalValue = filteredInventory.reduce((acc, curr) => acc + (curr.price * curr.stock), 0);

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
            <Database className="h-8 w-8 text-blue-600" />
            Global Inventory Report
          </h1>
          <p className="text-muted-foreground mt-1">
            Real-time stock levels and valuation across all tenants.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadInventory}>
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
        <Card className="p-6 border-l-4 border-l-blue-500">
          <p className="text-sm font-medium text-muted-foreground">Total SKU Count</p>
          <h2 className="text-2xl font-bold text-blue-900 mt-2">{filteredInventory.length}</h2>
        </Card>
        <Card className="p-6 border-l-4 border-l-orange-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Low Stock Items</p>
              <h2 className="text-2xl font-bold text-orange-900 mt-2">{lowStockCount}</h2>
            </div>
            {lowStockCount > 0 && <AlertTriangle className="h-8 w-8 text-orange-500 opacity-20" />}
          </div>
        </Card>
        <Card className="p-6 border-l-4 border-l-emerald-500">
          <p className="text-sm font-medium text-muted-foreground">Est. Inventory Value</p>
          <h2 className="text-2xl font-bold text-emerald-900 mt-2">{formatTZS(totalValue)}</h2>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-6 gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by product, pharmacy or category..."
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
            <Package className="h-4 w-4" />
            Showing {filteredInventory.length} products
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Product Name</TableHead>
                <TableHead>Pharmacy Tenant</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Stock Level</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInventory.map((item) => (
                <TableRow key={item.id} className="hover:bg-muted/30">
                  <TableCell className="font-semibold">{item.name}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      {item.pharmacy_name}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {item.category}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${item.stock < 10 ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`} />
                      <span className={item.stock < 10 ? 'text-red-600 font-bold' : ''}>
                        {item.stock} units
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatTZS(item.price)}
                  </TableCell>
                </TableRow>
              ))}
              {filteredInventory.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    No products found matching your search.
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
