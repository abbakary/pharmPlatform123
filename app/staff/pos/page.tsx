"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  Package,
  Users,
  Settings,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Search,
  Bell,
  Clock,
  QrCode,
  Home,
  LogOut,
  Loader2,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn, formatTZS } from "@/lib/utils";
import { type Product } from "@/lib/types";
import { isApiConfigured } from "@/lib/api-config";
import { fetchStaffProducts } from "@/lib/catalog-api";
import { fetchPharmacyDashboardStats, type DashboardStats } from "@/lib/analytics-api";
import { getPlatformAccessToken } from "@/lib/platform-auth";
import { usePlatformAuth } from "@/lib/platform-auth-context";
import { toast } from "sonner";

interface CartItem {
  id: string;
  name: string;
  price: number; // Unit price for selected unit
  quantity: number;
  unitId: string;
  unitName: string;
  isPartialSale: boolean;
  image?: string;
  product_ref: Product; // Keep reference for suggestions
}

import { createSale } from "@/lib/sales-api";
import { 
  getSellOptions, 
  pricePerSellUnit, 
  isPartialSale, 
  getSmartPriceSuggestion,
  getBaseUnitLabel 
} from "@/lib/packaging";

export default function StaffPOSDashboard() {
  const router = useRouter();
  const { session } = usePlatformAuth();
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [products, statsData] = await Promise.all([
        fetchStaffProducts(),
        fetchPharmacyDashboardStats()
      ]);
      if (products) setCatalog(products);
      if (statsData) setStats(statsData);
    } catch (err) {
      toast.error("Failed to load POS data");
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      const products = await fetchStaffProducts();
      if (products) setCatalog(products);
    } catch (err) {
      toast.error("Failed to refresh products");
    }
  };

  const loadStats = async () => {
    try {
      const statsData = await fetchPharmacyDashboardStats();
      if (statsData) setStats(statsData);
    } catch (err) {
      console.error("Failed to refresh stats");
    }
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    setIsProcessing(true);
    try {
      await createSale({
        items: cartItems.map(i => ({
          id: i.id,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          unitId: i.unitId
        })),
        totalTzs: cartTotal,
        paymentMethod: "cash"
      });
      toast.success("Sale completed successfully!");
      setCartItems([]);
      // Refresh both stock levels and dashboard stats
      await Promise.all([loadProducts(), loadStats()]);
    } catch (err: any) {
      toast.error(err.message || "Failed to complete sale");
    } finally {
      setIsProcessing(false);
    }
  };

  const addToCart = (product: Product, unitId: string = "base") => {
    const unitPrice = pricePerSellUnit(product.price, unitId, product.packagingLevels);
    const unitName = unitId === "base" 
      ? getBaseUnitLabel(product) 
      : product.packagingLevels?.find(l => l.id === unitId)?.name || unitId;
    const partial = isPartialSale(unitId, product.packagingLevels);

    const existingIndex = cartItems.findIndex(
      (item) => item.id === product.id && item.unitId === unitId
    );

    if (existingIndex > -1) {
      const newItems = [...cartItems];
      newItems[existingIndex].quantity += 1;
      setCartItems(newItems);
    } else {
      setCartItems([
        ...cartItems,
        {
          id: product.id,
          name: product.name,
          price: unitPrice,
          quantity: 1,
          unitId,
          unitName,
          isPartialSale: partial,
          product_ref: product,
        },
      ]);
    }
  };

  const changeUnit = (productId: string, oldUnitId: string, newUnitId: string) => {
    setCartItems(prev => prev.map(item => {
      if (item.id === productId && item.unitId === oldUnitId) {
        const product = item.product_ref;
        const unitPrice = pricePerSellUnit(product.price, newUnitId, product.packagingLevels);
        const unitName = newUnitId === "base" 
          ? getBaseUnitLabel(product) 
          : product.packagingLevels?.find(l => l.id === newUnitId)?.name || newUnitId;
        const partial = isPartialSale(newUnitId, product.packagingLevels);
        
        return {
          ...item,
          unitId: newUnitId,
          unitName,
          unitPrice,
          price: unitPrice,
          isPartialSale: partial
        };
      }
      return item;
    }));
  };

  const updateQuantity = (id: string, unitId: string, delta: number) => {
    setCartItems(
      cartItems
        .map((item) =>
          item.id === id && item.unitId === unitId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id: string, unitId: string) => {
    setCartItems(cartItems.filter((item) => !(item.id === id && item.unitId === unitId)));
  };

  const filteredProducts = catalog.filter((p) => {
    const q = searchQuery.toLowerCase();
    const nameMatch = p.name?.toLowerCase().includes(q) ?? false;
    const catMatch = p.category?.toLowerCase().includes(q) ?? false;
    return nameMatch || catMatch;
  });

  const cartTotal = cartItems.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0
  );

  const CATEGORY_ICONS: Record<string, string> = {
    "Painkillers": "❤️",
    "Antibiotics": "💊",
    "Supplements": "🌿",
    "Syrups": "🧪",
    "Medical Equipment": "🩺",
    "Cosmetics": "🧴",
    "Baby Care": "👶",
    "Hygiene": "🧼",
    "First Aid": "🩹"
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#1e3a5f] text-white border-b border-border/50 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">POS System</h1>
            <p className="text-xs text-white/70">Point of Sale</p>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10">
              <Bell className="h-5 w-5" />
            </Button>
            <div className="text-right">
              <p className="text-sm font-medium">{session?.displayName || "Staff Member"}</p>
              <p className="text-xs text-white/70">Cashier</p>
            </div>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" onClick={() => router.push("/platform/login")}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4 gap-6 grid grid-cols-1 lg:grid-cols-3">
        {/* Main POS Area */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search Bar */}
          <Card className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products by name or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </Card>

          {/* Product Grid */}
          <Card className="p-4">
            <h3 className="font-bold text-lg mb-4">Available Products</h3>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No products found matching "{searchQuery}"
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[500px] overflow-y-auto pr-2">
                {filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    className="p-3 rounded-lg border border-border bg-white hover:bg-emerald-50 hover:border-emerald-300 transition-all text-left group"
                  >
                    <div className="flex items-start justify-between mb-1">
                      <p className="font-medium text-foreground text-sm leading-tight line-clamp-2 group-hover:text-emerald-700">{product.name}</p>
                      <span className="text-lg opacity-80">{CATEGORY_ICONS[product.category] || "📦"}</span>
                    </div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tighter mb-2 opacity-60">{product.category.replace(/_/g, " ")}</p>
                    <div className="flex items-end justify-between mt-auto">
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-0.5">Price</p>
                        <p className="font-bold text-emerald-600 text-sm">{formatTZS(product.price)}</p>
                      </div>
                      <Badge variant="outline" className={cn(
                        "text-[10px] px-1.5 h-5",
                        product.stock > 10 ? "text-slate-600 bg-slate-50 border-slate-200" : "text-rose-600 bg-rose-50 border-rose-200"
                      )}>
                        {product.stock} left
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Cart Sidebar */}
        <div className="space-y-4">
          {/* Cart Summary */}
          <Card className="p-4 bg-emerald-50 border-emerald-200">
            <h3 className="font-bold text-lg text-foreground mb-4">Shopping Cart</h3>

            {cartItems.length === 0 ? (
              <div className="text-center py-8">
                <ShoppingCart className="h-12 w-12 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Cart is empty</p>
              </div>
            ) : (
              <>
                {/* Cart Items */}
                <div className="space-y-3 max-h-[450px] overflow-y-auto mb-4 pr-1">
                  {cartItems.map((item) => {
                    const suggestion = item.unitId === "base" ? getSmartPriceSuggestion(item.product_ref, item.quantity) : null;
                    
                    return (
                      <div
                        key={`${item.id}-${item.unitId}`}
                        className="p-3 bg-white rounded-xl border border-emerald-200 shadow-sm transition-all hover:shadow-md"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-bold text-foreground text-sm leading-snug">{item.name}</p>
                            <div className="flex items-center gap-1.5 mt-1.5">
                              <Select
                                value={item.unitId}
                                onValueChange={(val) => changeUnit(item.id, item.unitId, val)}
                              >
                                <SelectTrigger className="h-7 py-0 px-2 text-[10px] w-fit border-emerald-100 bg-emerald-50/50 hover:bg-emerald-100/50 transition-colors">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {getSellOptions(item.product_ref).map((opt) => (
                                    <SelectItem key={opt.id} value={opt.id} className="text-[10px]">
                                      {opt.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {item.isPartialSale && (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 cursor-help">
                                        <AlertTriangle className="h-3 w-3" />
                                        <span className="text-[9px] font-bold uppercase tracking-tight">Partial</span>
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-[200px] text-[11px] p-2">
                                      This product is usually sold in packages. The pharmacy may open a pack to fulfill this order.
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}
                            </div>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.id, item.unitId)}
                            className="bg-rose-50 text-rose-500 hover:bg-rose-100 hover:text-rose-700 p-1.5 rounded-full transition-colors shadow-sm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {suggestion && (
                          <div className="mb-3 p-2 bg-indigo-50 border border-indigo-100 rounded-lg flex items-start gap-2 animate-in fade-in slide-in-from-top-1 duration-300">
                            <Sparkles className="h-3.5 w-3.5 text-indigo-500 mt-0.5 shrink-0" />
                            <div className="flex-1">
                              <p className="text-[10px] font-bold text-indigo-700 leading-tight">
                                Smart Suggestion: Save {formatTZS(suggestion.savings)}
                              </p>
                              <p className="text-[9px] text-indigo-600/80 mb-1.5">{suggestion.text}</p>
                              <Button 
                                variant="secondary" 
                                size="sm" 
                                className="h-6 text-[9px] bg-indigo-600 text-white hover:bg-indigo-700 px-2 shadow-sm"
                                onClick={() => {
                                  removeFromCart(item.id, item.unitId);
                                  suggestion.combination.forEach(c => {
                                    for(let i=0; i<c.quantity; i++) addToCart(item.product_ref, c.unitId);
                                  });
                                }}
                              >
                                Apply Optimization
                              </Button>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center gap-2 bg-slate-100/50 p-1 rounded-lg">
                            <button
                              onClick={() => updateQuantity(item.id, item.unitId, -1)}
                              className="h-7 w-7 rounded-md bg-white border border-slate-200 hover:border-emerald-300 hover:text-emerald-600 flex items-center justify-center shadow-sm transition-all"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-sm font-bold text-slate-700">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, item.unitId, 1)}
                              className="h-7 w-7 rounded-md bg-white border border-slate-200 hover:border-emerald-300 hover:text-emerald-600 flex items-center justify-center shadow-sm transition-all"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-muted-foreground font-medium">{formatTZS(item.price)} / {item.unitName}</p>
                            <p className="font-bold text-emerald-600 text-base">
                              {formatTZS(item.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Total */}
                <div className="bg-white p-4 rounded-lg border-2 border-emerald-500 mb-4">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span className="font-semibold">{formatTZS(cartTotal)}</span>
                  </div>
                  <div className="border-t border-muted pt-3">
                    <p className="text-lg font-bold text-emerald-600">
                      Total: {formatTZS(cartTotal)}
                    </p>
                  </div>
                </div>

                {/* Checkout Actions */}
                <Button 
                  className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-6 font-bold text-lg mb-2"
                  onClick={handleCheckout}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  ) : null}
                  Complete Sale
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setCartItems([])}
                  disabled={isProcessing}
                >
                  Clear Cart
                </Button>
              </>
            )}
          </Card>

          {/* Quick Stats */}
          <Card className="p-4">
            <h4 className="font-bold text-sm mb-3">Today's Stats</h4>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Sales</span>
                <span className="font-bold">{loading ? "..." : formatTZS(stats?.today_sales || 0)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Products</span>
                <span className="font-bold">{loading ? "..." : stats?.total_products || 0}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Active Orders</span>
                <span className="font-bold">{loading ? "..." : stats?.active_orders || 0}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/50 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-sm text-muted-foreground">
          <div>MediCare Online - POS System v1.0</div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span>{new Date().toLocaleTimeString()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
