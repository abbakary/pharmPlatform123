"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { products as seedProducts, pharmacies as seedPharmacies, formatTZS } from "@/lib/mock-data";
import type { Product, Pharmacy } from "@/lib/mock-data";
import { Scanner } from "@yudiel/react-qr-scanner";
import {
  baseUnitsFromSellSelection,
  getSellOptions,
  listPriceCaption,
  pricePerSellUnit,
} from "@/lib/packaging";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  submitRxOrder,
  submitRxOrderApi,
  getRxOrdersForCustomer,
  fetchRxOrdersCustomer,
  sumPaymentsForOrder,
  paymentMethodLabel,
  type RxOrder,
} from "@/lib/rx-queue";
import { isApiConfigured } from "@/lib/api-config";
import { getCustomerAccessToken } from "@/lib/customer-token";
import { fetchPublicPharmacies, fetchPublicProducts, fetchFeaturedProducts } from "@/lib/catalog-api";
import { toast } from "sonner";
import { apiFetchJson, ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { LocationPicker } from "@/components/customer/location-picker";
import { AttractiveAuth } from "@/components/customer/attractive-auth";
import {
  Search,
  MapPin,
  ShoppingCart,
  Home,
  Heart,
  User,
  X,
  Plus,
  Minus,
  ChevronRight,
  Pill,
  Sparkles,
  Leaf,
  Package,
  Phone,
  Camera,
  Settings,
  Bell,
  HelpCircle,
  LogOut,
  ChevronLeft,
  History,
  CreditCard,
  MapPinned,
  Shield,
  Trash2,
  SlidersHorizontal,
  QrCode,
  Flashlight,
  Image,
  FileText,
  CheckCircle2,
  Eye,
  EyeOff,
  Clock,
  Edit3,
  UserPlus,
  LogIn,
  Mail,
  Lock,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { CustomerAdPlayer } from "@/components/ui/CustomerAdPlayer";

interface CartItem {
  product: Product;
  sellPackageId: string;
  quantity: number;
}

interface WishlistItem {
  product: Product;
  addedAt: Date;
}

type CategoryType = "all" | "medicines" | "cosmetics" | "supplements" | "personal_care";
type ViewType = "home" | "search" | "scan" | "wishlist" | "account";
type AuthViewType = "login" | "register" | "profile" | "edit-profile" | "addresses";
type ScanMode = "barcode" | "prescription" | "qrcode";

export default function CustomerPWA() {
  const { user, isLoading: authLoading, login, loginWithPin, register, logout, updateLocation } = useAuth();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [activeView, setActiveView] = useState<ViewType>("home");
  const [authView, setAuthView] = useState<AuthViewType>("login");
  const [activeCategory, setActiveCategory] = useState<CategoryType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCart, setShowCart] = useState(false);
  const [pharmacyList, setPharmacyList] = useState<Pharmacy[]>(() => [...seedPharmacies]);
  const [productCatalog, setProductCatalog] = useState<Product[]>(() => [...seedProducts]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy>(() => seedPharmacies[0]);
  const [activeAds, setActiveAds] = useState<any[]>([]);

  useEffect(() => {
    void (async () => {
      const list = await fetchPublicPharmacies();
      if (list?.length) {
        setPharmacyList(list);
        setSelectedPharmacy((prev) => list.find((p) => p.subdomain === prev.subdomain) ?? list[0]);
      }
    })();
  }, []);

  useEffect(() => {
    void (async () => {
      const sub = selectedPharmacy.subdomain;
      const [next, featured] = await Promise.all([
        fetchPublicProducts(sub),
        fetchFeaturedProducts(sub)
      ]);
      if (next?.length) setProductCatalog(next);
      if (featured?.length) setFeaturedProducts(featured);
    })();
  }, [selectedPharmacy.subdomain]);

  // Deep link: /customer?pharmacy=medicare (subdomain) opens the correct tenant storefront
  useEffect(() => {
    if (typeof window === "undefined") return;
    const param = new URLSearchParams(window.location.search).get("pharmacy");
    if (!param) return;
    const found =
      pharmacyList.find((p) => p.subdomain.toLowerCase() === param.toLowerCase()) ||
      pharmacyList.find((p) => p.id === param);
    if (found) setSelectedPharmacy(found);
  }, [pharmacyList]);

  useEffect(() => {
    if (!selectedPharmacy?.subdomain) {
      setActiveAds([]);
      return;
    }

    apiFetchJson<any[]>(`/api/ads/serve?pharmacy_slug=${encodeURIComponent(selectedPharmacy.subdomain)}`)
      .then((data) => {
        setActiveAds(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        setActiveAds([]);
      });
  }, [selectedPharmacy]);

  const [scanMode, setScanMode] = useState<ScanMode>("barcode");
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const router = useRouter();
  const [searchFilter, setSearchFilter] = useState<"all" | "price-low" | "price-high" | "popular">("all");
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [sellPackageByProduct, setSellPackageByProduct] = useState<Record<string, string>>({});
  const [regAgreedTerms, setRegAgreedTerms] = useState(false);
  const [rxPrescriptionFileName, setRxPrescriptionFileName] = useState("");
  const [rxPrescriptionFile, setRxPrescriptionFile] = useState<File | null>(null);
  const [onlineOrdersTick, setOnlineOrdersTick] = useState(0);

  // Show auth page first if not authenticated
  useEffect(() => {
    if (!authLoading && !user && activeView !== "account") {
      setActiveView("account");
      setAuthView("login");
    }
  }, [authLoading, user, activeView]);

  // Auth form states
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginPin, setLoginPin] = useState("");
  const [usePin, setUsePin] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLoginLoading, setIsLoginLoading] = useState(false);

  // Registration form states
  const [regStep, setRegStep] = useState<1 | 2>(1);
  const [regFullName, setRegFullName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regPin, setRegPin] = useState("");
  const [regSetPin, setRegSetPin] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regLocation, setRegLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [regError, setRegError] = useState("");
  const [isRegLoading, setIsRegLoading] = useState(false);
  const [showRegLocationPicker, setShowRegLocationPicker] = useState(false);

  const formatPhoneNumber = (val: string) => {
    // Remove all non-digits
    const digits = val.replace(/\D/g, "");

    // If it starts with 255, keep it
    if (digits.startsWith("255")) {
      return digits.slice(0, 12);
    }
    // If it starts with 0, replace with 255
    if (digits.startsWith("0")) {
      return ("255" + digits.slice(1)).slice(0, 12);
    }
    // If it's just a 9-digit number starting with 6 or 7, prepend 255
    if (digits.length <= 9 && (digits.startsWith("6") || digits.startsWith("7"))) {
      return ("255" + digits).slice(0, 12);
    }
    return digits.slice(0, 12);
  };

  const displayPhone = (val: string) => {
    if (val.startsWith("255")) {
      return "0" + val.slice(3);
    }
    return val;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setRegPhone(formatPhoneNumber(raw));
  };

  const categories = [
    { id: "all" as const, label: "All", icon: <Package className="h-5 w-5" /> },
    { id: "medicines" as const, label: "Medicines", icon: <Pill className="h-5 w-5" /> },
    { id: "cosmetics" as const, label: "Cosmetics", icon: <Sparkles className="h-5 w-5" /> },
    { id: "supplements" as const, label: "Supplements", icon: <Leaf className="h-5 w-5" /> },
    { id: "personal_care" as const, label: "Personal care", icon: <Package className="h-5 w-5" /> },
  ];

  const filteredProducts = productCatalog
    .filter((product) => {
      const matchesCategory =
        activeCategory === "all" || product.category === activeCategory;
      const matchesSearch = product.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (searchFilter === "price-low") return a.price - b.price;
      if (searchFilter === "price-high") return b.price - a.price;
      return 0;
    });

  const baseInCartForProduct = (product: Product, prev: CartItem[]) => {
    return prev
      .filter((item) => item.product.id === product.id)
      .reduce(
        (s, item) =>
          s + baseUnitsFromSellSelection(item.sellPackageId, item.quantity, item.product.packagingLevels),
        0
      );
  };

  const addToCart = (product: Product, sellPackageId?: string) => {
    const pkg = sellPackageId ?? sellPackageByProduct[product.id] ?? "base";
    const addBase = baseUnitsFromSellSelection(pkg, 1, product.packagingLevels);
    setCart((prev) => {
      if (baseInCartForProduct(product, prev) + addBase > product.stock) return prev;
      const existing = prev.find((item) => item.product.id === product.id && item.sellPackageId === pkg);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && item.sellPackageId === pkg
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, sellPackageId: pkg, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, sellPackageId: string, delta: number) => {
    setCart((prev) => {
      const line = prev.find((i) => i.product.id === productId && i.sellPackageId === sellPackageId);
      if (!line) return prev;
      const product = line.product;
      const newQty = line.quantity + delta;
      if (newQty <= 0) return prev.filter((i) => !(i.product.id === productId && i.sellPackageId === sellPackageId));
      const baseOther = prev
        .filter((i) => i.product.id === productId && i.sellPackageId !== sellPackageId)
        .reduce(
          (s, i) => s + baseUnitsFromSellSelection(i.sellPackageId, i.quantity, product.packagingLevels),
          0
        );
      const baseThis = baseUnitsFromSellSelection(sellPackageId, newQty, product.packagingLevels);
      if (baseOther + baseThis > product.stock) return prev;
      return prev.map((i) =>
        i.product.id === productId && i.sellPackageId === sellPackageId ? { ...i, quantity: newQty } : i
      );
    });
  };

  const toggleWishlist = (product: Product) => {
    setWishlist((prev) => {
      const exists = prev.find((item) => item.product.id === product.id);
      if (exists) {
        return prev.filter((item) => item.product.id !== product.id);
      }
      return [...prev, { product, addedAt: new Date() }];
    });
  };

  const isInWishlist = (productId: string) => {
    return wishlist.some((item) => item.product.id === productId);
  };

  const simulateScan = useCallback(() => {
    setIsScanning(true);
    // In a real scenario, this would activate the camera and scan
    // For now, we'll keep the simulated delay for demonstration
    setTimeout(() => {
      setIsScanning(false);
      if (scanMode === "barcode") {
        setScanResult("Product Found: Panadol Tablets 500mg");
      } else if (scanMode === "prescription") {
        setScanResult("Prescription uploaded successfully");
      } else {
        // This part will be replaced by the actual QR scanner
        setScanResult("QR Code scanned - Pharmacy verified");
      }
    }, 2000);
  }, [isScanning, scanMode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setIsLoginLoading(true);

    let result;
    if (usePin) {
      result = await loginWithPin(loginUsername, loginPin, selectedPharmacy.subdomain);
    } else {
      result = await login(loginUsername, loginPassword, selectedPharmacy.subdomain);
    }

    if (!result.success) {
      setLoginError(result.error || "Login failed");
    } else {
      setAuthView("profile");
    }
    setIsLoginLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError("");

    // Validation
    if (!regFullName.trim()) {
      setRegError("Please enter your full name");
      return;
    }
    if (!regUsername.trim()) {
      setRegError("Please enter a username");
      return;
    }
    if (!regPhone.trim() || regPhone.length < 10) {
      setRegError("Please enter a valid phone number");
      return;
    }
    if (regPassword.length < 6) {
      setRegError("Password must be at least 6 characters");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError("Passwords do not match");
      return;
    }
    if (regSetPin && (!regPin || regPin.length < 4)) {
      setRegError("PIN must be at least 4 digits");
      return;
    }
    if (!regAgreedTerms) {
      setRegError("Please accept the Terms & Conditions and Privacy Policy");
      return;
    }

    setIsRegLoading(true);

    // Use a default location if not selected, or the user's location if available
    const locationToUse = regLocation || { lat: -6.7924, lng: 39.2083, address: "Tanzania" };

    const result = await register({
      fullName: regFullName,
      username: regUsername.trim().toLowerCase(),
      phone: regPhone,
      password: regPassword,
      pin: regSetPin ? regPin : undefined,
      location: locationToUse,
      acceptedTerms: regAgreedTerms,
      pharmacySubdomain: selectedPharmacy.subdomain,
    });

    if (!result.success) {
      setRegError(result.error || "Registration failed");
    } else {
      // Clear form
      setRegFullName("");
      setRegUsername("");
      setRegPhone("");
      setRegPassword("");
      setRegConfirmPassword("");
      setRegPin("");
      setRegSetPin(false);
      setRegLocation(null);
      setRegStep(1);
      setAuthView("profile");
      toast.success("Account created successfully!");
    }
    setIsRegLoading(false);
  };

  const handleLogout = () => {
    logout();
    setAuthView("login");
  };

  const cartTotal = cart.reduce(
    (sum, item) =>
      sum +
      pricePerSellUnit(item.product.price, item.sellPackageId, item.product.packagingLevels) * item.quantity,
    0
  );
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartHasRx = useMemo(() => cart.some((i) => i.product.requiresPrescription), [cart]);

  const [myRxList, setMyRxList] = useState<RxOrder[]>([]);

  useEffect(() => {
    if (!user) {
      setMyRxList([]);
      return;
    }
    if (isApiConfigured() && getCustomerAccessToken()) {
      void fetchRxOrdersCustomer()
        .then(setMyRxList)
        .catch(() => setMyRxList(getRxOrdersForCustomer(user.username)));
    } else {
      setMyRxList(getRxOrdersForCustomer(user.username));
    }
  }, [user?.username, onlineOrdersTick, user]);
  
  // Real-time synchronization polling (30s)
  useEffect(() => {
    if (!user || activeView !== "account") return;
    
    const interval = setInterval(() => {
      console.log("Polling for order updates...");
      if (isApiConfigured() && getCustomerAccessToken()) {
        void fetchRxOrdersCustomer()
          .then(setMyRxList)
          .catch(() => {});
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [user, activeView]);

  const uploadPrescriptionFile = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('customerToken', getCustomerAccessToken() || '');
    formData.append('pharmacySubdomain', selectedPharmacy.subdomain);

    try {
      // Use the correct API endpoint for Next.js API routes
      const response = await fetch('/api/prescriptions/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Upload failed');
      }

      const result = await response.json();
      return result.fileUrl;
    } catch (error) {
      console.error('Prescription upload error:', error);
      throw error;
    }
  };

  const handleCheckout = () => {
    if (!user) {
      setShowCart(false);
      setActiveView("account");
      setAuthView("login");
      return;
    }
    if (cartHasRx) {
      if (!rxPrescriptionFileName.trim()) {
        toast.error("Prescription required", {
          description: "Upload a clear photo or scan of your doctor’s prescription for Rx items.",
        });
        return;
      }
      const payload = {
        customerName: user.fullName,
        customerPhone: user.phone,
        customerUsername: user.username,
        pharmacySubdomain: selectedPharmacy.subdomain,
        prescriptionFileName: rxPrescriptionFileName.trim(),
        totalTZS: cartTotal,
        items: cart.map((i) => ({
          productId: i.product.id,
          name: i.product.name,
          quantity: i.quantity,
          sellPackageId: i.sellPackageId,
          requiresPrescription: i.product.requiresPrescription,
        })),
      };
      void (async () => {
        try {
          let prescriptionFileUrl = '';
          
          // Upload prescription file if exists
          if (rxPrescriptionFile) {
            prescriptionFileUrl = await uploadPrescriptionFile(rxPrescriptionFile);
          }

          const updatedPayload = {
            ...payload,
            prescriptionFileUrl: prescriptionFileUrl,
          };

          if (isApiConfigured() && getCustomerAccessToken()) {
            await submitRxOrderApi(getCustomerAccessToken()!, updatedPayload);
          } else {
            submitRxOrder(updatedPayload);
          }
          toast.success("Sent to pharmacy", {
            description: "Staff will review your prescription. You’ll be notified when the order is approved.",
            duration: 6000,
          });
          setCart([]);
          setRxPrescriptionFileName("");
          setRxPrescriptionFile(null);
          setShowCart(false);
          setOnlineOrdersTick((n) => n + 1);
        } catch (error) {
          console.error('Checkout error:', error);
          toast.error("Could not submit order", {
            description: "Check your connection and that the API is running.",
          });
        }
      })();
      return;
    }
    toast.success("Order placed (demo)", {
      description: "OTC-only cart. In production this would go straight to fulfillment.",
    });
    setCart([]);
    setShowCart(false);
  };

  // Login View Component
  function LoginView() {
    return (
      <div className="pb-24 px-4 py-6">
        <div className="text-center mb-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1e3a5f] text-white mx-auto mb-4">
            <Pill className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Welcome Back</h2>
          <p className="text-muted-foreground mt-1">Sign in to your account</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          {loginError && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
              {loginError}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Username</label>
            <div className="relative group">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
              <Input
                type="text"
                placeholder="johnmwalimu"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="pl-10 h-12 bg-white border-muted-foreground/20 focus-visible:ring-emerald-500"
                required
              />
            </div>
          </div>

          {!usePin ? (
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">Password</label>
              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                <Input
                  type={showLoginPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="pl-10 pr-10 h-12 bg-white border-muted-foreground/20 focus-visible:ring-emerald-500"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                >
                  {showLoginPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">PIN Code</label>
              <div className="relative group">
                <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                <Input
                  type="password"
                  inputMode="numeric"
                  placeholder="Enter your 4-digit PIN"
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  maxLength={4}
                  className="pl-10 h-12 bg-white border-muted-foreground/20 focus-visible:ring-emerald-500"
                  required
                />
              </div>
            </div>
          )}

          <Button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700 h-14 text-white text-lg font-bold shadow-lg shadow-emerald-100"
            disabled={isLoginLoading}
          >
            {isLoginLoading ? (
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
            ) : (
              <LogIn className="h-6 w-6 mr-2" />
            )}
            Sign In
          </Button>
        </form>

        <div className="mt-4">
          <button
            type="button"
            className="w-full text-sm text-emerald-600 font-medium hover:underline text-center"
            onClick={() => setUsePin(!usePin)}
          >
            {usePin ? "Use Password instead" : "Use PIN code instead"}
          </button>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground">
            {"Don't have an account? "}
            <button
              className="text-emerald-600 font-medium hover:underline"
              onClick={() => setAuthView("register")}
            >
              Register
            </button>
          </p>
        </div>

        {/* Demo Credentials */}
        <div className="mt-8 rounded-xl bg-muted/50 p-4">
          <p className="text-xs text-muted-foreground font-medium mb-2">Demo Credentials:</p>
          <p className="text-xs text-muted-foreground">Username: johnmwalimu</p>
          <p className="text-xs text-muted-foreground">Password: password123</p>
          <p className="text-xs text-muted-foreground">Or PIN: 1234</p>
        </div>

        <p className="text-xs text-center text-muted-foreground mt-6">
          <Link href="/legal/terms" className="text-emerald-600 underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">
            Terms & Conditions · Privacy Policy
          </Link>
        </p>
      </div>
    );
  }

  // Register View Component
  function RegisterView() {
    const isStep1Complete = regFullName.trim() && regUsername.trim() && regPhone.length >= 10;

    return (
      <div className="pb-24 px-4 py-6">
        {/* Back Button */}
        <div className="flex items-center justify-between mb-6">
          <button
            className="flex items-center gap-1 text-muted-foreground hover:text-foreground"
            onClick={() => {
              if (regStep === 2) setRegStep(1);
              else setAuthView("login");
            }}
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="text-sm">{regStep === 2 ? "Back" : "Login"}</span>
          </button>

          <div className="flex gap-1.5">
            <div className={cn("h-1.5 w-8 rounded-full transition-colors", regStep === 1 ? "bg-emerald-500" : "bg-emerald-200")} />
            <div className={cn("h-1.5 w-8 rounded-full transition-colors", regStep === 2 ? "bg-emerald-500" : "bg-muted")} />
          </div>
        </div>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-foreground">
            {regStep === 1 ? "Personal Details" : "Security & Location"}
          </h2>
          <p className="text-muted-foreground mt-1">
            {regStep === 1 ? "Tell us who you are" : "Protect your account"}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (regStep === 1) {
              if (isStep1Complete) setRegStep(2);
              else setRegError("Please fill in all required fields correctly");
            } else {
              handleRegister(e);
            }
          }}
          className="space-y-6"
        >
          {regError && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
              {regError}
            </div>
          )}

          {regStep === 1 ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Full Name</label>
                <div className="relative group">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                  <Input
                    type="text"
                    placeholder="e.g. John Mwalimu"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    className="pl-10 h-12 bg-white border-muted-foreground/20 focus-visible:ring-emerald-500"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Phone Number</label>
                <div className="relative group">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                    <Phone className="h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                    <span className="text-sm font-medium text-muted-foreground border-r pr-2 py-0.5">+255</span>
                  </div>
                  <Input
                    type="tel"
                    placeholder="7xx xxx xxx"
                    value={regPhone.startsWith("255") ? regPhone.slice(3) : regPhone}
                    onChange={handlePhoneChange}
                    className="pl-24 h-12 bg-white border-muted-foreground/20 focus-visible:ring-emerald-500"
                    required
                  />
                </div>
                <p className="text-[10px] text-muted-foreground px-1">We'll send a verification code if needed.</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Username</label>
                <div className="relative group">
                  <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                  <Input
                    type="text"
                    placeholder="johnmwalimu"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    className="pl-10 h-12 bg-white border-muted-foreground/20 focus-visible:ring-emerald-500"
                    required
                  />
                </div>
              </div>

              <Button
                type="button"
                onClick={() => isStep1Complete ? setRegStep(2) : setRegError("Please fill in all details")}
                className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 mt-4 text-white font-semibold"
              >
                Continue to Security
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="space-y-5 animate-in slide-in-from-right-4 duration-300">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Delivery Location</label>
                <button
                  type="button"
                  onClick={() => setShowRegLocationPicker(true)}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all",
                    regLocation
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-dashed border-muted-foreground/30 bg-white hover:border-emerald-300"
                  )}
                >
                  <div className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
                    regLocation ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"
                  )}>
                    <MapPin className="h-6 w-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    {regLocation ? (
                      <>
                        <p className="font-bold text-foreground text-sm">Location Set</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {regLocation.address}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-bold text-foreground text-sm">Where should we deliver?</p>
                        <p className="text-xs text-muted-foreground">
                          Tap to select on map
                        </p>
                      </>
                    )}
                  </div>
                  {regLocation && (
                    <CheckCircle2 className="h-6 w-6 text-emerald-500 shrink-0" />
                  )}
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Security</label>
                <div className="space-y-3">
                  <div className="relative group">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                    <Input
                      type={showRegPassword ? "text" : "password"}
                      placeholder="Create password (6+ chars)"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="pl-10 h-12 bg-white border-muted-foreground/20 focus-visible:ring-emerald-500"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                    >
                      {showRegPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                    <Input
                      type={showRegPassword ? "text" : "password"}
                      placeholder="Confirm password"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      className="pl-10 h-12 bg-white border-muted-foreground/20 focus-visible:ring-emerald-500"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                  <Checkbox
                    id="setup-pin"
                    checked={regSetPin}
                    onCheckedChange={(v) => setRegSetPin(Boolean(v))}
                  />
                  <Label htmlFor="setup-pin" className="text-sm font-medium text-foreground cursor-pointer flex-1">
                    Enable 4-digit PIN for quick login
                  </Label>
                </div>

                {regSetPin && (
                  <div className="relative group animate-in zoom-in-95 duration-200">
                    <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500" />
                    <Input
                      type="password"
                      inputMode="numeric"
                      placeholder="e.g. 1234"
                      value={regPin}
                      onChange={(e) => setRegPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      maxLength={4}
                      className="pl-10 h-12 bg-white border-muted-foreground/20 focus-visible:ring-emerald-500"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="reg-terms"
                    checked={regAgreedTerms}
                    onCheckedChange={(v) => setRegAgreedTerms(Boolean(v))}
                    className="mt-1"
                  />
                  <Label htmlFor="reg-terms" className="text-xs leading-relaxed font-normal cursor-pointer text-muted-foreground">
                    I agree to the{" "}
                    <Link href="/legal/terms" className="text-emerald-600 font-semibold hover:underline" target="_blank">
                      Terms & Conditions
                    </Link>{" "}
                    and{" "}
                    <Link href="/legal/privacy" className="text-emerald-600 font-semibold hover:underline" target="_blank">
                      Privacy Policy
                    </Link>{" "}
                    for the MediCare platform.
                  </Label>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 h-14 text-white text-lg font-bold shadow-lg shadow-emerald-200"
                disabled={isRegLoading}
              >
                {isRegLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                ) : (
                  <CheckCircle2 className="h-6 w-6 mr-2" />
                )}
                Finish Registration
              </Button>
            </div>
          )}
        </form>

        {/* Location Picker Modal */}
        {showRegLocationPicker && (
          <LocationPicker
            onLocationSelect={(location) => {
              setRegLocation(location);
              setShowRegLocationPicker(false);
            }}
            onClose={() => setShowRegLocationPicker(false)}
            initialLocation={regLocation ? { lat: regLocation.lat, lng: regLocation.lng } : undefined}
            showContinueButton={true}
          />
        )}
      </div>
    );
  }

  // Profile View Component (Logged In)
  function ProfileView() {
    if (!user) return <LoginView />;

    return (
      <div className="pb-24">
        {/* Profile Header */}
        <div className="bg-[#1e3a5f] px-4 py-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white text-2xl font-bold">
              {user.fullName.charAt(0)}
            </div>
            <div className="text-white flex-1">
              <h2 className="text-lg font-semibold">{user.fullName}</h2>
              <p className="text-sm text-white/70">{user.email ?? `${user.username}@medicare.app`}</p>
              <p className="text-xs text-white/50">{user.phone}</p>
              {user.pharmacySubdomain && (
                <p className="text-xs text-cyan-200/90 mt-1">
                  Store:{" "}
                  {pharmacyList.find((p) => p.subdomain === user.pharmacySubdomain)?.name ?? user.pharmacySubdomain}
                </p>
              )}
            </div>
            <button
              onClick={() => setAuthView("edit-profile")}
              className="text-white/70 hover:text-white"
            >
              <Edit3 className="h-5 w-5" />
            </button>
          </div>

          {/* Location Banner */}
          <button
            onClick={() => setShowLocationPicker(true)}
            className="mt-4 w-full flex items-center gap-3 rounded-lg bg-white/10 px-3 py-2"
          >
            <MapPin className="h-4 w-4 text-red-400" />
            <div className="flex-1 text-left">
              <p className="text-xs text-white/50">Delivery Location</p>
              <p className="text-sm text-white font-medium truncate">
                {user.location?.address || "No location set"}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-white/50" />
          </button>

          {/* Stats */}
          <div className="flex gap-4 mt-4">
            <div className="flex-1 rounded-lg bg-white/10 px-3 py-2 text-center">
              <p className="text-lg font-bold text-white">{myRxList.length}</p>
              <p className="text-xs text-white/70">Online orders</p>
            </div>
            <div className="flex-1 rounded-lg bg-white/10 px-3 py-2 text-center">
              <p className="text-lg font-bold text-white">{wishlist.length}</p>
              <p className="text-xs text-white/70">Wishlist</p>
            </div>
            <div className="flex-1 rounded-lg bg-white/10 px-3 py-2 text-center">
              <p className="text-lg font-bold text-white">1</p>
              <p className="text-xs text-white/70">Addresses</p>
            </div>
          </div>
        </div>

        {/* Menu Sections */}
        <div className="px-4 py-4">
          {/* Orders Section */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              Orders
            </h3>
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <MenuItem
                icon={<History className="h-5 w-5" />}
                label="Order History"
                badge={myRxList.length > 0 ? String(myRxList.length) : undefined}
              />
              <MenuItem
                icon={<Clock className="h-5 w-5" />}
                label="Track Orders"
              />
            </div>
          </div>

          {/* Online orders (prescription queue) */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2 px-1">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Your online orders
              </h3>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-7 text-[11px] text-emerald-600 gap-1 hover:bg-emerald-50"
                onClick={() => setOnlineOrdersTick(n => n + 1)}
              >
                <Clock className="h-3 w-3" /> Refresh
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              Pay the pharmacy directly; they log payments in the system so you have a record.
            </p>
            <div className="space-y-2">
              {myRxList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground text-center">
                  No orders yet. Add Rx items to your cart and submit for review.
                </div>
              ) : (
                myRxList.slice(0, 5).map((o) => {
                  const paid = sumPaymentsForOrder(o);
                  const st =
                    o.status === "pending"
                      ? "Awaiting pharmacy"
                      : o.status === "approved"
                        ? "Approved"
                        : "Rejected";
                  return (
                    <div key={o.id} className="rounded-xl border border-border bg-card p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-xs text-muted-foreground">{o.id}</p>
                          <p className="font-medium text-foreground truncate">{st}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(o.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-semibold text-emerald-600">{formatTZS(o.totalTZS)}</p>
                          <p className="text-[11px] text-muted-foreground">
                            Logged paid: {formatTZS(paid)}
                          </p>
                        </div>
                      </div>
                      {(o.paymentRecords ?? []).length > 0 ? (
                        <ul className="text-[11px] text-muted-foreground border-t border-border pt-2 space-y-0.5">
                          {o.paymentRecords.map((r) => (
                            <li key={r.id}>
                              {paymentMethodLabel(r.method)} · {formatTZS(r.amountTZS)}
                              {r.referenceNote ? ` · ${r.referenceNote}` : ""}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-amber-800 dark:text-amber-200 border-t border-border pt-2">
                          No payment logged yet by the pharmacy.
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Account Settings */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              Account
            </h3>
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <MenuItem
                icon={<User className="h-5 w-5" />}
                label="Edit Profile"
                onClick={() => setAuthView("edit-profile")}
              />
              <MenuItem
                icon={<MapPinned className="h-5 w-5" />}
                label="Saved Addresses"
                badge="1"
                onClick={() => setShowLocationPicker(true)}
              />
              <MenuItem
                icon={<CreditCard className="h-5 w-5" />}
                label="Payment Methods"
              />
              <MenuItem
                icon={<Bell className="h-5 w-5" />}
                label="Notifications"
              />
            </div>
          </div>

          {/* Support */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              Support
            </h3>
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <MenuItem
                icon={<HelpCircle className="h-5 w-5" />}
                label="Help Center"
              />
              <MenuItem
                icon={<Phone className="h-5 w-5" />}
                label="Contact Us"
              />
              <MenuItem
                icon={<Shield className="h-5 w-5" />}
                label="Privacy Policy"
              />
            </div>
          </div>

          {/* Logout */}
          <Button
            variant="outline"
            className="w-full border-red-200 text-red-500 hover:bg-red-50"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>

          <p className="text-xs text-muted-foreground text-center mt-4">
            Member since {user.createdAt}
          </p>
        </div>

        {/* Location Picker Modal */}
        {showLocationPicker && (
          <LocationPicker
            onLocationSelect={(location) => {
              updateLocation(location);
              setShowLocationPicker(false);
            }}
            onClose={() => setShowLocationPicker(false)}
            initialLocation={user.location ? { lat: user.location.lat, lng: user.location.lng } : undefined}
          />
        )}
      </div>
    );
  }

  // Render different views based on activeView
  const renderContent = () => {
    switch (activeView) {
      case "search":
        return <SearchView />;
      case "scan":
        return <ScanView />;
      case "wishlist":
        return <WishlistView />;
      case "account":
        return <AccountView />;
      default:
        return <HomeView />;
    }
  };

  // Home View Component
  function HomeView() {
    return (
      <>
        {/* Location Banner */}
        <div className="bg-white border-b border-border px-4 py-2">
          <button
            onClick={() => {
              if (user) {
                setShowLocationPicker(true);
              } else {
                setActiveView("account");
                setAuthView("login");
              }
            }}
            className="flex items-center gap-2 text-sm w-full"
          >
            <MapPin className="h-4 w-4 text-red-500" />
            <span className="text-foreground font-medium flex-1 text-left truncate">
              {user?.location?.address || "Dar es Salaam - Set delivery location"}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        {/* Map Preview */}
        <div className="relative h-40 bg-gradient-to-br from-emerald-100 to-blue-100">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative">
              <div className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-200/50" />
              <div className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full bg-red-500 text-white shadow-lg">
                <MapPin className="h-4 w-4" />
              </div>
            </div>
          </div>
          <div className="absolute bottom-2 left-2 rounded bg-white px-2 py-1 text-xs shadow">
            <span className="font-medium text-foreground">
              {selectedPharmacy.name}
            </span>
          </div>
        </div>

        {/* Ads Section */}
        {activeAds.length > 0 && (
          <CustomerAdPlayer ads={activeAds} />
        )}

        {/* AI Featured Products (Spotlight) */}
        {featuredProducts.length > 0 && (
          <div className="px-4 py-3 bg-emerald-50/50">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-500" />
                Spotlight Categories (AI)
              </h2>
              <Badge variant="outline" className="text-[10px] bg-emerald-100 text-emerald-700 border-emerald-200">
                Recommended for you
              </Badge>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {featuredProducts.map((product) => (
                <div
                  key={product.id}
                  className="min-w-[140px] max-w-[140px] rounded-xl border border-emerald-100 bg-white p-2 shadow-sm"
                >
                  <div className="flex h-24 items-center justify-center rounded-lg bg-emerald-50 mb-2 relative">
                    <Package className="h-10 w-10 text-emerald-600/40" />
                    <button
                      onClick={() => toggleWishlist(product)}
                      className="absolute top-1 right-1"
                    >
                      <Heart
                        className={cn(
                          "h-4 w-4",
                          isInWishlist(product.id)
                            ? "fill-red-500 text-red-500"
                            : "text-muted-foreground"
                        )}
                      />
                    </button>
                  </div>
                  <h3 className="text-[11px] font-bold text-foreground line-clamp-1">
                    {product.name}
                  </h3>
                  <p className="text-[10px] text-muted-foreground truncate mb-1">
                    {product.category.replace('_', ' ')}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs font-bold text-emerald-600">
                      {formatTZS(product.price)}
                    </span>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 text-emerald-600 hover:bg-emerald-50"
                      onClick={() => addToCart(product)}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Categories */}
        <div className="bg-white border-b border-border px-4 py-3">
          <div className="flex gap-3 overflow-x-auto">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.id)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl px-4 py-2 text-xs font-medium transition-colors min-w-[70px]",
                  activeCategory === category.id
                    ? "bg-[#1e3a5f] text-white"
                    : "bg-muted/50 text-foreground hover:bg-muted"
                )}
              >
                {category.icon}
                <span>{category.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Products List */}
        <div className="px-4 py-3 pb-24">
          <h2 className="mb-3 text-sm font-semibold text-foreground">
            Popular Products
          </h2>
          <div className="space-y-3">
            {filteredProducts.slice(0, 6).map((product) => {
              const sellOptions = getSellOptions(product);
              const pkg = sellPackageByProduct[product.id] ?? "base";
              const unitPrice = pricePerSellUnit(product.price, pkg, product.packagingLevels);
              return (
                <div
                  key={product.id}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-100 to-emerald-100">
                    <Package className="h-8 w-8 text-[#1e3a5f]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex flex-col">
                        <h3 className="font-medium text-foreground truncate pr-2">
                          {product.name}
                        </h3>
                        {product.requiresPrescription && (
                          <div className="flex items-center gap-1 text-[10px] text-red-600 font-bold bg-red-50 w-fit px-1.5 rounded mt-0.5 border border-red-100">
                            <Shield className="h-2.5 w-2.5" /> Rx Only
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => toggleWishlist(product)}
                        className="shrink-0"
                      >
                        <Heart
                          className={cn(
                            "h-5 w-5",
                            isInWishlist(product.id)
                              ? "fill-red-500 text-red-500"
                              : "text-muted-foreground"
                          )}
                        />
                      </button>
                    </div>
                    <p className="text-lg font-bold text-emerald-600">
                      {formatTZS(unitPrice)}
                      {product.packagingLevels?.length ? (
                        <span className="text-xs font-normal text-muted-foreground block">
                          {formatTZS(product.price)}
                          {listPriceCaption(product)}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 shrink-0 items-end max-w-[148px]">
                    {sellOptions.length > 1 ? (
                      <Select
                        value={pkg}
                        onValueChange={(v) =>
                          setSellPackageByProduct((m) => ({ ...m, [product.id]: v }))
                        }
                      >
                        <SelectTrigger size="sm" className="h-8 w-full text-[11px]">
                          <SelectValue placeholder="Unit" />
                        </SelectTrigger>
                        <SelectContent>
                          {sellOptions.map((o) => (
                            <SelectItem key={o.id} value={o.id} className="text-xs">
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : null}
                    <Button
                      size="sm"
                      onClick={() => addToCart(product)}
                      className="bg-emerald-500 hover:bg-emerald-600 w-full"
                    >
                      Add to Cart
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* More Products Grid */}
          <h2 className="mt-6 mb-3 text-sm font-semibold text-foreground">
            More Products
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {filteredProducts.slice(6, 12).map((product) => {
              const sellOptions = getSellOptions(product);
              const pkg = sellPackageByProduct[product.id] ?? "base";
              const unitPrice = pricePerSellUnit(product.price, pkg, product.packagingLevels);
              return (
                <div
                  key={product.id}
                  className="rounded-xl border border-border bg-card p-3"
                >
                  <div className="relative mb-2">
                    <div className="flex h-20 items-center justify-center rounded-lg bg-gradient-to-br from-blue-100 to-emerald-100">
                      <Package className="h-10 w-10 text-[#1e3a5f]" />
                    </div>
                    <button
                      onClick={() => toggleWishlist(product)}
                      className="absolute top-1 right-1"
                    >
                      <Heart
                        className={cn(
                          "h-4 w-4",
                          isInWishlist(product.id)
                            ? "fill-red-500 text-red-500"
                            : "text-muted-foreground"
                        )}
                      />
                    </button>
                  </div>
                  <h3 className="text-sm font-medium text-foreground line-clamp-2">
                    {product.name}
                  </h3>
                  <span className="text-sm font-bold text-emerald-600 block mt-1">
                    {formatTZS(unitPrice)}
                  </span>
                  {sellOptions.length > 1 ? (
                    <Select
                      value={pkg}
                      onValueChange={(v) =>
                        setSellPackageByProduct((m) => ({ ...m, [product.id]: v }))
                      }
                    >
                      <SelectTrigger size="sm" className="h-7 w-full text-[10px] mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {sellOptions.map((o) => (
                          <SelectItem key={o.id} value={o.id} className="text-xs">
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : null}
                  <div className="mt-2 flex items-center justify-end">
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-7 w-7"
                      onClick={() => addToCart(product)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Location Picker for Home */}
        {showLocationPicker && user && (
          <LocationPicker
            onLocationSelect={(location) => {
              updateLocation(location);
              setShowLocationPicker(false);
            }}
            onClose={() => setShowLocationPicker(false)}
            initialLocation={user.location ? { lat: user.location.lat, lng: user.location.lng } : undefined}
          />
        )}
      </>
    );
  }

  // Search View Component
  function SearchView() {
    return (
      <div className="pb-24">
        {/* Search Header */}
        <div className="bg-white border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search medicines, cosmetics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                autoFocus
              />
            </div>
            <Button variant="outline" size="icon">
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
          </div>

          {/* Filter Tabs */}
          <div className="mt-3 flex gap-2 overflow-x-auto">
            {[
              { id: "all", label: "All" },
              { id: "price-low", label: "Price: Low" },
              { id: "price-high", label: "Price: High" },
              { id: "popular", label: "Popular" },
            ].map((filter) => (
              <button
                key={filter.id}
                onClick={() => setSearchFilter(filter.id as typeof searchFilter)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap",
                  searchFilter === filter.id
                    ? "bg-[#1e3a5f] text-white"
                    : "bg-muted text-foreground"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Pills */}
        <div className="px-4 py-3 flex gap-2 overflow-x-auto">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setActiveCategory(category.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap",
                activeCategory === category.id
                  ? "bg-emerald-500 text-white"
                  : "bg-white border border-border text-foreground"
              )}
            >
              {category.icon}
              {category.label}
            </button>
          ))}
        </div>

        {/* Search Results */}
        <div className="px-4">
          <p className="text-sm text-muted-foreground mb-3">
            {filteredProducts.length} products found
            {searchQuery && ` for "${searchQuery}"`}
          </p>

          <div className="space-y-3">
            {filteredProducts.map((product) => {
              const sellOptions = getSellOptions(product);
              const pkg = sellPackageByProduct[product.id] ?? "base";
              const unitPrice = pricePerSellUnit(product.price, pkg, product.packagingLevels);
              return (
                <div
                  key={product.id}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-100 to-emerald-100">
                    <Package className="h-8 w-8 text-[#1e3a5f]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-foreground">
                            {product.name}
                          </h3>
                          {product.requiresPrescription && (
                            <Badge variant="outline" className="h-4 px-1.5 text-[9px] border-red-200 text-red-700 bg-red-50">
                              Rx Only
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground capitalize">
                          {product.category}
                        </p>
                      </div>
                      <button type="button" onClick={() => toggleWishlist(product)}>
                        <Heart
                          className={cn(
                            "h-5 w-5",
                            isInWishlist(product.id)
                              ? "fill-red-500 text-red-500"
                              : "text-muted-foreground"
                          )}
                        />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 shrink-0 items-end max-w-[148px]">
                    <p className="text-lg font-bold text-emerald-600 text-right">
                      {formatTZS(unitPrice)}
                      {product.packagingLevels?.length ? (
                        <span className="text-[10px] font-normal text-muted-foreground block">
                          {formatTZS(product.price)}
                          {listPriceCaption(product)}
                        </span>
                      ) : null}
                    </p>
                    {sellOptions.length > 1 ? (
                      <Select
                        value={pkg}
                        onValueChange={(v) =>
                          setSellPackageByProduct((m) => ({ ...m, [product.id]: v }))
                        }
                      >
                        <SelectTrigger size="sm" className="h-8 w-full text-[11px]">
                          <SelectValue placeholder="Unit" />
                        </SelectTrigger>
                        <SelectContent>
                          {sellOptions.map((o) => (
                            <SelectItem key={o.id} value={o.id} className="text-xs">
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : null}
                    <Button
                      size="sm"
                      onClick={() => addToCart(product)}
                      className="bg-emerald-500 hover:bg-emerald-600 w-full"
                    >
                      Add
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredProducts.length === 0 && (
            <div className="py-12 text-center">
              <Search className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No products found</p>
              <p className="text-sm text-muted-foreground">
                Try adjusting your search or filters
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Scan View Component
  function ScanView() {
    return (
      <div className="pb-24 bg-black min-h-[calc(100vh-120px)]">
        {/* Scan Header */}
        <div className="bg-[#1e3a5f] px-4 py-3">
          <h2 className="text-lg font-semibold text-white text-center">
            Scan Products
          </h2>
          <p className="text-xs text-white/70 text-center mt-1">
            Scan barcodes, QR codes, or prescriptions
          </p>
        </div>

        {/* Scan Mode Tabs */}
        <div className="bg-[#1e3a5f] px-4 pb-4">
          <div className="flex gap-2">
            {[
              { id: "barcode" as const, label: "Barcode", icon: <QrCode className="h-4 w-4" /> },
              { id: "prescription" as const, label: "Prescription", icon: <FileText className="h-4 w-4" /> },
              { id: "qrcode" as const, label: "QR Code", icon: <QrCode className="h-4 w-4" /> },
            ].map((mode) => (
              <button
                key={mode.id}
                onClick={() => {
                  setScanMode(mode.id);
                  setScanResult(null);
                }}
                className={cn(
                  "flex-1 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                  scanMode === mode.id
                    ? "bg-emerald-500 text-white"
                    : "bg-white/10 text-white/80"
                )}
              >
                {mode.icon}
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Camera View */}
        <div className="relative flex-1 flex items-center justify-center py-12">
          {scanMode === "qrcode" && isScanning ? (
            <div className="w-full h-full bg-black flex items-center justify-center">
              <Scanner
                onResult={(text) => {
                  if (text) {
                    setScanResult(text);
                    setIsScanning(false);
                    if (text.includes("/verify/")) {
                      const url = new URL(text);
                      router.push(url.pathname);
                    } else {
                      toast.info("QR Code Scanned", { description: text });
                    }
                  }
                }}
                onError={(error) => {
                  console.error(error?.message);
                  toast.error("QR Scan Error", { description: error?.message });
                }}
                options={{
                  delayBetweenScanSuccess: 3000,
                }}
              />
            </div>
          ) : (
            <div className="relative">
              {/* Scan Frame */}
              <div className="w-64 h-64 relative">
                {/* Corner Markers */}
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-500 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-500 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-500 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-500 rounded-br-lg" />

                {/* Scanning Animation */}
                {isScanning && (
                  <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute left-0 right-0 h-1 bg-emerald-500 animate-pulse" style={{ top: "50%" }} />
                  </div>
                )}

                {/* Center Icon */}
                <div className="absolute inset-0 flex items-center justify-center">
                  {scanMode === "barcode" && (
                    <QrCode className="h-16 w-16 text-white/30" />
                  )}
                  {scanMode === "prescription" && (
                    <FileText className="h-16 w-16 text-white/30" />
                  )}
                  {scanMode === "qrcode" && (
                    <QrCode className="h-16 w-16 text-white/30" />
                  )}
                </div>
              </div>

              {/* Instructions */}
              <p className="text-white/70 text-sm text-center mt-6">
                {scanMode === "barcode" && "Point camera at product barcode"}
                {scanMode === "prescription" && "Take a photo of your prescription"}
                {scanMode === "qrcode" && "Scan pharmacy or product QR code"}
              </p>
            </div>
          )}
        </div>

        {/* Scan Result */}
        {scanResult && (
          <div className="mx-4 mb-4 rounded-xl bg-emerald-500/20 border border-emerald-500 p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              <p className="text-white font-medium">{scanResult}</p>
            </div>
            {scanMode === "barcode" && (
              <Button
                className="w-full mt-3 bg-emerald-500 hover:bg-emerald-600"
                onClick={() => {
                  const first = productCatalog[0];
                  if (!first) {
                    toast.error("No products loaded", { description: "Try again after the catalog loads." });
                    return;
                  }
                  addToCart(first);
                  setScanResult(null);
                }}
              >
                Add to Cart
              </Button>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="px-4 space-y-3">
          <Button
            className={cn(
              "w-full py-6 text-lg",
              isScanning
                ? "bg-red-500 hover:bg-red-600"
                : "bg-emerald-500 hover:bg-emerald-600"
            )}
            onClick={() => {
              if (isScanning) {
                setIsScanning(false);
              } else {
                simulateScan();
              }
            }}
          >
            {isScanning ? "Cancel Scan" : "Start Scanning"}
          </Button>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1 bg-white/10 border-white/20 text-white hover:bg-white/20">
              <Flashlight className="h-4 w-4 mr-2" />
              Flash
            </Button>
            <Button variant="outline" className="flex-1 bg-white/10 border-white/20 text-white hover:bg-white/20">
              <Image className="h-4 w-4 mr-2" />
              Gallery
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Wishlist View Component
  function WishlistView() {
    return (
      <div className="pb-24">
        {/* Wishlist Header */}
        <div className="bg-white border-b border-border px-4 py-4">
          <h2 className="text-lg font-semibold text-foreground">My Wishlist</h2>
          <p className="text-sm text-muted-foreground">
            {wishlist.length} item{wishlist.length !== 1 ? "s" : ""} saved
          </p>
        </div>

        {wishlist.length === 0 ? (
          <div className="py-16 text-center px-4">
            <Heart className="mx-auto h-16 w-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Your wishlist is empty
            </h3>
            <p className="text-sm text-muted-foreground mb-6">
              Save items you love by tapping the heart icon
            </p>
            <Button
              onClick={() => setActiveView("home")}
              className="bg-emerald-500 hover:bg-emerald-600"
            >
              Browse Products
            </Button>
          </div>
        ) : (
          <div className="px-4 py-3 space-y-3">
            {wishlist.map((item) => (
              <div
                key={item.product.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
              >
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-100 to-emerald-100">
                  <Package className="h-10 w-10 text-[#1e3a5f]" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-foreground">
                    {item.product.name}
                  </h3>
                  <p className="text-xs text-muted-foreground capitalize mb-1">
                    {item.product.category}
                  </p>
                  <p className="text-lg font-bold text-emerald-600">
                    {formatTZS(item.product.price)}
                  </p>
                  {item.product.packagingLevels?.length && item.product.baseUnitLabel ? (
                    <p className="text-xs text-muted-foreground">Per {item.product.baseUnitLabel}</p>
                  ) : null}
                  <div className="flex gap-2 mt-2">
                    <Button
                      size="sm"
                      onClick={() => addToCart(item.product)}
                      className="bg-emerald-500 hover:bg-emerald-600"
                    >
                      Add to Cart
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleWishlist(item.product)}
                      className="text-red-500 border-red-200 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Account View Component - Routes to Login/Register/Profile
  function AccountView() {
    if (authLoading) {
      return (
        <div className="pb-24 flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
        </div>
      );
    }

    if (user) {
      return <ProfileView />;
    }

    return authView === "register" ? <RegisterView /> : <LoginView />;
  }

  // Menu Item Component
  function MenuItem({
    icon,
    label,
    badge,
    onClick,
  }: {
    icon: React.ReactNode;
    label: string;
    badge?: string;
    onClick?: () => void;
  }) {
    return (
      <button
        onClick={onClick}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors border-b border-border last:border-b-0"
      >
        <span className="text-muted-foreground">{icon}</span>
        <span className="flex-1 text-foreground">{label}</span>
        {badge && (
          <Badge variant="secondary" className="text-xs">
            {badge}
          </Badge>
        )}
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </button>
    );
  }

  // Show blocking auth UI if not authenticated and loading is complete
  if (!authLoading && !user) {
    return (
      <AttractiveAuth
        loginError={loginError}
        registerError={regError}
        isLoginLoading={isLoginLoading}
        isRegLoading={isRegLoading}
        isAuthLoading={authLoading}
        loginUsername={loginUsername}
        loginPassword={loginPassword}
        loginPin={loginPin}
        usePin={usePin}
        showLoginPassword={showLoginPassword}
        regStep={regStep}
        regFullName={regFullName}
        regUsername={regUsername}
        regPhone={regPhone}
        regPassword={regPassword}
        regConfirmPassword={regConfirmPassword}
        regPin={regPin}
        regSetPin={regSetPin}
        showRegPassword={showRegPassword}
        regLocation={regLocation}
        regAgreedTerms={regAgreedTerms}
        onLoginSubmit={handleLogin}
        onRegisterSubmit={handleRegister}
        onTogglePin={() => setUsePin(!usePin)}
        onTogglePasswordView={() => setShowLoginPassword(!showLoginPassword)}
        onToggleRegPassword={() => setShowRegPassword(!showRegPassword)}
        onLoginUsernameChange={setLoginUsername}
        onLoginPasswordChange={setLoginPassword}
        onLoginPinChange={setLoginPin}
        onRegStepChange={setRegStep}
        onRegFullNameChange={setRegFullName}
        onRegUsernameChange={setRegUsername}
        onRegPhoneChange={setRegPhone}
        onRegPasswordChange={setRegPassword}
        onRegConfirmPasswordChange={setRegConfirmPassword}
        onRegPinChange={setRegPin}
        onRegSetPinChange={setRegSetPin}
        onRegLocationChange={setRegLocation}
        onRegAgreedTermsChange={setRegAgreedTerms}
        onSwitchToRegister={() => setAuthView("register")}
        onSwitchToLogin={() => setAuthView("login")}
        isLoginView={authView === "login"}
      />
    );
  }

  return (
    <div className="mx-auto max-w-md bg-background min-h-screen relative">
      {/* Mobile Header */}
      <header className="sticky top-0 z-40 bg-[#1e3a5f] px-4 py-3 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500">
              <Pill className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold">MediCare Online</h1>
              <p className="text-xs text-white/70">
                {user ? `Hi, ${user.fullName.split(" ")[0]}` : "Your health, our priority"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/10"
                onClick={() => {
                  setActiveView("account");
                  setAuthView("profile");
                }}
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold">
                  {user.fullName.charAt(0)}
                </div>
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/10"
                onClick={() => {
                  setActiveView("account");
                  setAuthView("login");
                }}
              >
                <LogIn className="h-4 w-4 mr-1" />
                Login
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/10 relative"
              onClick={() => setShowCart(true)}
            >
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold">
                  {cartCount}
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Search Bar - Only on Home */}
        {activeView === "home" && (
          <div className="mt-3 relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setActiveView("search")}
              className="bg-white pl-9 text-foreground"
            />
          </div>
        )}
      </header>

      {/* Main Content */}
      {renderContent()}

      {/* Cart Drawer */}
      {showCart && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowCart(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[80vh] overflow-auto rounded-t-2xl bg-white">
            <div className="sticky top-0 flex items-center justify-between border-b border-border bg-white px-4 py-3">
              <h2 className="text-lg font-semibold text-foreground">
                Your Cart ({cartCount})
              </h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowCart(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-4">
              {cart.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">
                  <ShoppingCart className="mx-auto mb-2 h-12 w-12" />
                  <p>Your cart is empty</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => {
                    const lineUnit = pricePerSellUnit(
                      item.product.price,
                      item.sellPackageId,
                      item.product.packagingLevels
                    );
                    const sellLabel =
                      getSellOptions(item.product).find((o) => o.id === item.sellPackageId)?.label ??
                      "1 unit";
                    return (
                      <div
                        key={`${item.product.id}-${item.sellPackageId}`}
                        className="flex items-center gap-3 rounded-lg border border-border p-3"
                      >
                        <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gradient-to-br from-blue-100 to-emerald-100">
                          <Package className="h-7 w-7 text-[#1e3a5f]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-foreground truncate flex items-center gap-2">
                            {item.product.name}
                            {item.product.requiresPrescription ? (
                              <Badge variant="outline" className="text-[10px] shrink-0 border-rose-300 text-rose-800">
                                Rx
                              </Badge>
                            ) : null}
                          </h3>
                          <p className="text-[11px] text-muted-foreground truncate">{sellLabel}</p>
                          <p className="text-sm text-emerald-600">
                            {formatTZS(lineUnit)} each
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.product.id, item.sellPackageId, -1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-6 text-center font-semibold">
                            {item.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.product.id, item.sellPackageId, 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            {cart.length > 0 && (
              <div className="border-t border-border p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold text-foreground">
                    Total
                  </span>
                  <span className="text-xl font-bold text-emerald-600">
                    {formatTZS(cartTotal)}
                  </span>
                </div>

                {cart.some((i) => i.product.packagingLevels?.length && i.sellPackageId === "base") ? (
                  <div className="rounded-lg border border-amber-200/70 bg-amber-50/80 dark:bg-amber-950/25 px-3 py-2 flex gap-2 text-[11px] text-amber-950 dark:text-amber-100 leading-snug">
                    <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      Auto “open pack”: loose units in your cart may mean the pharmacy opens sealed strips or boxes to
                      fulfill — stock is tracked in the smallest unit.
                    </span>
                  </div>
                ) : null}

                {cartHasRx ? (
                  <div className="rounded-xl border-2 border-rose-200 bg-gradient-to-br from-rose-50 to-white p-4 space-y-3">
                    <div className="flex items-start gap-2">
                      <Shield className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-rose-900">Prescription required</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Your cart includes prescription-only medicine. Upload a valid doctor’s prescription. Pharmacy staff must approve before delivery or pickup.
                        </p>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="rx-upload" className="text-xs font-medium text-foreground">
                        Upload prescription (photo / PDF)
                      </Label>
                      <Input
                        id="rx-upload"
                        type="file"
                        accept="image/*,.pdf"
                        className="mt-1.5 cursor-pointer text-sm"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          setRxPrescriptionFileName(f ? f.name : "");
                          setRxPrescriptionFile(f || null);
                        }}
                      />
                      {rxPrescriptionFileName ? (
                        <p className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {rxPrescriptionFileName}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    OTC items only — no prescription upload needed for this cart.
                  </p>
                )}

                <Button
                  className="w-full bg-emerald-500 hover:bg-emerald-600 py-6 text-lg"
                  onClick={handleCheckout}
                >
                  {user ? (cartHasRx ? "Submit for prescription review" : "Place order") : "Login to Checkout"}
                </Button>
                <p className="text-[11px] text-center text-muted-foreground leading-relaxed px-1">
                  Payment is between you and the pharmacy (cash, M-Pesa, etc.). This app does not charge you — staff
                  records what you paid so your order stays auditable.
                </p>
                <p className="text-[11px] text-center text-muted-foreground">
                  <Link href="/legal/terms" className="text-emerald-600 underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">
                    Terms & Privacy
                  </Link>
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Cart Button */}
      {cartCount > 0 && !showCart && activeView !== "scan" && (
        <button
          onClick={() => setShowCart(true)}
          className="fixed bottom-20 left-4 right-4 mx-auto max-w-md flex items-center justify-between rounded-xl bg-[#1e3a5f] px-4 py-3 text-white shadow-lg z-30"
        >
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            <span className="font-medium">View Cart ({cartCount})</span>
          </div>
          <span className="font-bold">{formatTZS(cartTotal)}</span>
        </button>
      )}

      {/* Bottom Navigation - Only visible when logged in */}
      {!authLoading && user && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-white">
          <div className="mx-auto max-w-md flex items-center justify-around py-2">
            <NavItem
              icon={<Home className="h-5 w-5" />}
              label="Home"
              active={activeView === "home"}
              onClick={() => setActiveView("home")}
            />
            <NavItem
              icon={<Search className="h-5 w-5" />}
              label="Search"
              active={activeView === "search"}
              onClick={() => setActiveView("search")}
            />
            <NavItem
              icon={<Camera className="h-5 w-5" />}
              label="Scan"
              active={activeView === "scan"}
              onClick={() => setActiveView("scan")}
              highlight
            />
            <NavItem
              icon={<Heart className="h-5 w-5" />}
              label="Wishlist"
              active={activeView === "wishlist"}
              onClick={() => setActiveView("wishlist")}
              badge={wishlist.length > 0 ? wishlist.length : undefined}
            />
            <NavItem
              icon={<User className="h-5 w-5" />}
              label="Account"
              active={activeView === "account"}
              onClick={() => {
                setActiveView("account");
                if (user) {
                  setAuthView("profile");
                }
              }}
            />
          </div>
        </nav>
      )}
    </div>
  );
}

function NavItem({
  icon,
  label,
  active,
  onClick,
  highlight,
  badge,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  highlight?: boolean;
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-0.5 px-3 py-1 relative",
        highlight && active
          ? "text-white"
          : active
            ? "text-[#1e3a5f]"
            : "text-muted-foreground"
      )}
    >
      {highlight ? (
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full -mt-4 shadow-lg transition-colors",
            active ? "bg-[#1e3a5f]" : "bg-emerald-500 text-white"
          )}
        >
          {icon}
        </div>
      ) : (
        <div className="relative">
          {icon}
          {badge && badge > 0 && (
            <span className="absolute -right-2 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
              {badge}
            </span>
          )}
        </div>
      )}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}
