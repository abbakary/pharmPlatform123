"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Scanner } from "@yudiel/react-qr-scanner";
import { QRCodeSVG } from "qrcode.react";
import { formatTZS, cn } from "@/lib/utils";
import type { Product, Pharmacy } from "@/lib/mock-data";
import {
  baseUnitsFromSellSelection,
  getSellOptions,
  listPriceCaption,
  pricePerSellUnit,
  isPartialSale,
  getSmartPriceSuggestion,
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
import { fetchPublicPharmacies, fetchPublicProducts } from "@/lib/catalog-api";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { LocationPicker } from "@/components/customer/location-picker";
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
  Lock,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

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
type AuthViewType = "login" | "register" | "profile";
type ScanMode = "barcode" | "prescription" | "qrcode";

export default function PharmacyPortal() {
  const params = useParams();
  const portalUrl = params?.portal_url as string;

  const { user, isLoading: authLoading, login, loginWithPin, register, logout, updateLocation, updateLocationPreference } = useAuth();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [activeView, setActiveView] = useState<ViewType>("home");
  const [authView, setAuthView] = useState<AuthViewType>("login");
  const [activeCategory, setActiveCategory] = useState<CategoryType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCart, setShowCart] = useState(false);
  const [pharmacyList, setPharmacyList] = useState<Pharmacy[]>([]);
  const [productCatalog, setProductCatalog] = useState<Product[]>([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState<Pharmacy | null>(null);

  useEffect(() => {
    void (async () => {
      const list = await fetchPublicPharmacies();
      if (list?.length) {
        setPharmacyList(list);
      }
    })();
  }, []);

  useEffect(() => {
    if (!portalUrl || !pharmacyList.length) return;
    const found =
      pharmacyList.find((p) => p.slug.toLowerCase() === portalUrl.toLowerCase()) ||
      pharmacyList.find((p) => p.subdomain.toLowerCase() === portalUrl.toLowerCase()) ||
      pharmacyList.find((p) => p.id === portalUrl);

    if (found) {
      setSelectedPharmacy(found);
    }
  }, [portalUrl, pharmacyList]);

  useEffect(() => {
    if (!selectedPharmacy) return;
    void (async () => {
      const sub = selectedPharmacy.subdomain;
      const next = await fetchPublicProducts(sub);
      if (next?.length) setProductCatalog(next);
    })();
  }, [selectedPharmacy?.subdomain]);

  useEffect(() => {
    if (user?.shareLocation && !user.location) {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            try {
              await updateLocation({
                lat: latitude,
                lng: longitude,
                address: "Detected Location",
              });
              toast.success("Location updated automatically");
            } catch (err) {
              console.error("Failed to auto-update location", err);
            }
          },
          (error) => {
            console.warn("Geolocation error:", error.message);
          }
        );
      }
    }
  }, [user?.shareLocation, user?.location, updateLocation]);

  const [scanMode, setScanMode] = useState<ScanMode>("barcode");
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState<"all" | "price-low" | "price-high" | "popular">("all");
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [sellPackageByProduct, setSellPackageByProduct] = useState<Record<string, string>>({});
  const [rxPrescriptionFileName, setRxPrescriptionFileName] = useState("");
  const [rxPrescriptionFileUrl, setRxPrescriptionFileUrl] = useState("");
  const [rxUploading, setRxUploading] = useState(false);
  const [rxPreviewUrl, setRxPreviewUrl] = useState("");
  const [onlineOrdersTick, setOnlineOrdersTick] = useState(0);
  const [qrVerifyMode, setQrVerifyMode] = useState<"digital" | "camera">("digital");

  useEffect(() => {
    if (!authLoading && !user && activeView !== "account") {
      setActiveView("account");
      setAuthView("login");
    }
  }, [authLoading, user, activeView]);

  const [regLocation, setRegLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [showRegLocationPicker, setShowRegLocationPicker] = useState(false);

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

  const simulateScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      if (scanMode === "barcode") {
        setScanResult("Product Found: Panadol Tablets 500mg");
      } else if (scanMode === "prescription") {
        setScanResult("Prescription uploaded successfully");
      } else {
        setScanResult("QR Code scanned - Pharmacy verified");
      }
    }, 2000);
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

  const handlePrescriptionUpload = async (file: File) => {
    setRxUploading(true);
    // Show local preview immediately
    const objectUrl = URL.createObjectURL(file);
    setRxPreviewUrl(objectUrl);
    setRxPrescriptionFileName(file.name);

    try {
      const token = getCustomerAccessToken();
      const formData = new FormData();
      formData.append("file", file);
      formData.append("customerToken", token || "");
      formData.append("pharmacySubdomain", selectedPharmacy?.subdomain || "demo");

      const res = await fetch("/api/prescriptions/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setRxPrescriptionFileUrl(data.fileUrl || "");
        setRxPrescriptionFileName(data.fileName || file.name);
        toast.success("Prescription uploaded successfully");
      } else {
        const errorData = await res.json().catch(() => ({}));
        console.error("Upload failed:", errorData);
        // Fallback: just use the filename (offline/demo mode)
        setRxPrescriptionFileUrl("");
        toast.error(errorData.error || "Upload failed");
      }
    } catch (error) {
      console.error("Upload error:", error);
      // Offline fallback
      setRxPrescriptionFileUrl("");
      toast.info("Prescription saved locally (demo mode)");
    } finally {
      setRxUploading(false);
    }
  };

  const handleCheckout = () => {
    if (!user) {
      setShowCart(false);
      setActiveView("account");
      setAuthView("login");
      return;
    }

    if (cartHasRx && !rxPrescriptionFileName.trim()) {
      toast.error("Prescription required", {
        description: "Upload a clear photo or scan of your doctor's prescription for Rx items.",
      });
      return;
    }

    const payload = {
      customerName: user.fullName,
      customerPhone: user.phone,
      customerUsername: user.username,
      pharmacySubdomain: selectedPharmacy?.subdomain || "",
      prescriptionFileName: cartHasRx ? rxPrescriptionFileName.trim() : "",
      prescriptionFileUrl: cartHasRx ? rxPrescriptionFileUrl.trim() : "",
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
        if (isApiConfigured() && getCustomerAccessToken()) {
          await submitRxOrderApi(getCustomerAccessToken()!, payload);
        } else {
          // Fallback for non-API configured or no token (should not happen in production)
          submitRxOrder(payload);
        }
        toast.success("Order submitted", {
          description: cartHasRx ? "Staff will review your prescription. You'll be notified when the order is approved." : "Your order has been placed successfully.",
          duration: 6000,
        });
        setCart([]);
        setRxPrescriptionFileName("");
        setRxPrescriptionFileUrl("");
        setRxPreviewUrl("");
        setShowCart(false);
        // Switch to account view to show the new order
        setActiveView("account");
        setAuthView("profile");
        setOnlineOrdersTick((n) => n + 1);
      } catch (error) {
        console.error("Order submission failed:", error);
        toast.error("Could not submit order", {
          description: "Check your connection and that the API is running, and you are logged in.",
        });
      }
    })();
  };

  // Login Component
  const LoginView = () => {
    const [loginUsername, setLoginUsername] = useState("");
    const [loginPassword, setLoginPassword] = useState("");
    const [loginPin, setLoginPin] = useState("");
    const [usePin, setUsePin] = useState(false);
    const [showLoginPassword, setShowLoginPassword] = useState(false);
    const [loginError, setLoginError] = useState("");
    const [isLoginLoading, setIsLoginLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoginError("");
      setIsLoginLoading(true);

      let result;
      if (usePin) {
        result = await loginWithPin(loginUsername, loginPin, selectedPharmacy?.subdomain || "");
      } else {
        result = await login(loginUsername, loginPassword, selectedPharmacy?.subdomain || "");
      }

      if (!result.success) {
        setLoginError(result.error || "Login failed");
      } else {
        setLoginUsername("");
        setLoginPassword("");
        setLoginPin("");
        setAuthView("profile");
      }
      setIsLoginLoading(false);
    };

    if (!selectedPharmacy) return null;

    return (
      <div className="pb-24 px-4 py-6">
        <div className="text-center mb-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1e3a5f] text-white mx-auto mb-4">
            <Pill className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Welcome Back</h2>
          <p className="text-muted-foreground mt-1">Sign in to {selectedPharmacy.name}</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {loginError && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
              {loginError}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Enter your username"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="pl-10 h-12 text-base"
                autoFocus
                required
              />
            </div>
          </div>

          {!usePin ? (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type={showLoginPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="pl-10 pr-10 h-12 text-base"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                >
                  {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">PIN Code</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="password"
                  inputMode="numeric"
                  placeholder="Enter 4-digit PIN"
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  maxLength={4}
                  className="pl-10 h-12 text-base text-center tracking-widest text-lg"
                  required
                />
              </div>
            </div>
          )}

          <Button
            type="submit"
            className="w-full bg-emerald-500 hover:bg-emerald-600 h-12 text-base font-semibold"
            disabled={isLoginLoading}
          >
            {isLoginLoading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <LogIn className="h-4 w-4 mr-2" />
            )}
            Sign In
          </Button>
        </form>

        <div className="mt-4 text-center">
          <button
            type="button"
            className="text-sm text-emerald-600 font-medium hover:underline"
            onClick={() => setUsePin(!usePin)}
          >
            {usePin ? "Use Password instead" : "Use PIN code instead"}
          </button>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground">
            Don't have an account?{" "}
            <button
              className="text-emerald-600 font-medium hover:underline"
              onClick={() => setAuthView("register")}
            >
              Register
            </button>
          </p>
        </div>

        <div className="mt-8 rounded-xl bg-muted/50 p-4">
          <p className="text-xs text-muted-foreground font-medium mb-2">Demo Credentials:</p>
          <p className="text-xs text-muted-foreground">Username: johnmwalimu</p>
          <p className="text-xs text-muted-foreground">Password: password123</p>
          <p className="text-xs text-muted-foreground">PIN: 1234</p>
        </div>
      </div>
    );
  };

  // Register Component - Single page form
  const RegisterView = () => {
    const [formData, setFormData] = useState({
      fullName: "",
      username: "",
      phone: "",
      password: "",
      confirmPassword: "",
      pin: "",
      setPin: false,
      shareLocation: true,
      agreedTerms: false,
    });
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [location, setLocation] = useState<{ 
      lat: number; 
      lng: number; 
      address: string;
      place_name?: string;
      area?: string;
      city?: string;
      country?: string;
    } | null>(null);
    const [showLocationPicker, setShowLocationPicker] = useState(false);

    const formatPhoneNumber = (val: string) => {
      const digits = val.replace(/\D/g, "");
      if (digits.startsWith("255")) {
        return digits.slice(0, 12);
      }
      if (digits.startsWith("0")) {
        return ("255" + digits.slice(1)).slice(0, 12);
      }
      if (digits.length <= 9 && (digits.startsWith("6") || digits.startsWith("7"))) {
        return ("255" + digits).slice(0, 12);
      }
      return digits.slice(0, 12);
    };

    const updateField = (field: string, value: any) => {
      setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setError("");

      if (!formData.fullName.trim()) {
        setError("Please enter your full name");
        return;
      }
      if (!formData.username.trim()) {
        setError("Please enter a username");
        return;
      }
      if (!formData.phone.trim() || formData.phone.length < 10) {
        setError("Please enter a valid phone number");
        return;
      }
      if (formData.password.length < 6) {
        setError("Password must be at least 6 characters");
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match");
        return;
      }
      if (formData.setPin && (!formData.pin || formData.pin.length < 4)) {
        setError("PIN must be 4 digits");
        return;
      }
      if (!location) {
        setError("Please select your delivery location");
        return;
      }
      if (!formData.agreedTerms) {
        setError("Please accept the Terms & Conditions");
        return;
      }

      setIsLoading(true);

      const result = await register({
        fullName: formData.fullName,
        username: formData.username.trim().toLowerCase(),
        phone: formData.phone,
        password: formData.password,
        pin: formData.setPin ? formData.pin : undefined,
        email: "",
        location: location,
        shareLocation: formData.shareLocation,
        acceptedTerms: formData.agreedTerms,
        pharmacySubdomain: selectedPharmacy?.subdomain || "",
      });

      if (!result.success) {
        setError(result.error || "Registration failed");
      } else {
        toast.success("Account created successfully!");
        setAuthView("profile");
      }
      setIsLoading(false);
    };

    if (!selectedPharmacy) return null;

    return (
      <div className="pb-24 px-4 py-6">
        <div className="flex items-center gap-4 mb-6">
          <button
            className="flex items-center gap-1 text-muted-foreground hover:text-foreground"
            onClick={() => setAuthView("login")}
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="text-sm">Back to Login</span>
          </button>
        </div>

        <div className="text-center mb-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white mx-auto mb-4">
            <UserPlus className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Create Account</h2>
          <p className="text-muted-foreground mt-1">Join {selectedPharmacy.name}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Full Name */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="John Mwalimu"
                value={formData.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                className="pl-9 h-11 text-base"
                autoFocus
                required
              />
            </div>
          </div>

          {/* Username */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Username</label>
            <div className="relative">
              <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="johnmwalimu"
                value={formData.username}
                onChange={(e) => updateField("username", e.target.value.toLowerCase())}
                className="pl-9 h-11 text-base"
                required
              />
            </div>
          </div>

          {/* Phone Number */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Phone Number</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="tel"
                inputMode="numeric"
                placeholder="7xx xxx xxx"
                value={formData.phone.startsWith("255") ? formData.phone.slice(3) : formData.phone}
                onChange={(e) => updateField("phone", formatPhoneNumber(e.target.value))}
                className="pl-9 h-11 text-base"
                required
              />
            </div>
            <p className="text-[10px] text-muted-foreground px-1">We'll send a verification code if needed</p>
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="At least 6 characters"
                value={formData.password}
                onChange={(e) => updateField("password", e.target.value)}
                className="pl-9 pr-9 h-11 text-base"
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Confirm Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={(e) => updateField("confirmPassword", e.target.value)}
                className="pl-9 h-11 text-base"
                required
              />
            </div>
          </div>

          {/* PIN Option */}
          <div className="flex items-center gap-3 p-2">
            <Checkbox
              id="setup-pin"
              checked={formData.setPin}
              onCheckedChange={(v) => updateField("setPin", Boolean(v))}
            />
            <Label htmlFor="setup-pin" className="text-sm text-foreground cursor-pointer">
              Enable 4-digit PIN for quick login
            </Label>
          </div>

          {formData.setPin && (
            <div className="space-y-1 animate-in fade-in duration-200">
              <label className="text-sm font-medium text-foreground">PIN Code</label>
              <div className="relative">
                <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="password"
                  inputMode="numeric"
                  placeholder="Enter 4-digit PIN"
                  value={formData.pin}
                  onChange={(e) => updateField("pin", e.target.value.replace(/\D/g, "").slice(0, 4))}
                  maxLength={4}
                  className="pl-9 h-11 text-base text-center tracking-widest text-lg"
                  required={formData.setPin}
                />
              </div>
            </div>
          )}

          {/* Delivery Location */}
          <div className="space-y-1">
            <label className="text-sm font-medium text-foreground">Delivery Location</label>
            <button
              type="button"
              onClick={() => setShowLocationPicker(true)}
              className={cn(
                "w-full flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-all",
                location
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-dashed border-muted-foreground/30 bg-white hover:border-emerald-300"
              )}
            >
              <div className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                location ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"
              )}>
                <MapPin className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                {location ? (
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground">Delivery Point</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {typeof location === 'string' ? location : (location?.address || "Tap to select")}
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="font-medium text-foreground text-sm">Set Delivery Address</p>
                    <p className="text-xs text-muted-foreground">Tap to select on map</p>
                  </>
                )}
              </div>
              {location && <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />}
            </button>
          </div>

          {/* Share Location */}
          <div className="flex items-center gap-2">
            <Checkbox
              id="share-location"
              checked={formData.shareLocation}
              onCheckedChange={(v) => updateField("shareLocation", Boolean(v))}
            />
            <Label htmlFor="share-location" className="text-xs text-foreground cursor-pointer">
              Automatically detect my location
            </Label>
          </div>

          {/* Terms */}
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
            <div className="flex items-start gap-2">
              <Checkbox
                id="terms"
                checked={formData.agreedTerms}
                onCheckedChange={(v) => updateField("agreedTerms", Boolean(v))}
                className="mt-0.5"
              />
              <Label htmlFor="terms" className="text-xs leading-relaxed font-normal cursor-pointer text-muted-foreground">
                I agree to the{" "}
                <Link href="/legal/terms" className="text-emerald-600 font-semibold hover:underline" target="_blank">
                  Terms & Conditions
                </Link>{" "}
                and{" "}
                <Link href="/legal/privacy" className="text-emerald-600 font-semibold hover:underline" target="_blank">
                  Privacy Policy
                </Link>
              </Label>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-white font-semibold mt-2"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <CheckCircle2 className="h-4 w-4 mr-2" />
            )}
            Create Account
          </Button>
        </form>

        {showLocationPicker && (
          <LocationPicker
            onLocationSelect={(loc) => {
              setLocation(loc);
              setShowLocationPicker(false);
            }}
            onClose={() => setShowLocationPicker(false)}
            initialLocation={location ? { lat: location.lat, lng: location.lng } : undefined}
            showContinueButton={true}
          />
        )}
      </div>
    );
  };

  // Profile View Component
  const ProfileView = () => {
    if (!user) return <LoginView />;

    const handleLogout = () => {
      logout();
      setAuthView("login");
    };

    return (
      <div className="pb-24">
        <div className="bg-[#1e3a5f] px-4 py-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white text-2xl font-bold">
              {user.fullName.charAt(0)}
            </div>
            <div className="text-white flex-1">
              <h2 className="text-lg font-semibold">{user.fullName}</h2>
              <p className="text-sm text-white/70">@{user.username}</p>
              <p className="text-xs text-white/50">{user.phone}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-white/70 hover:text-white"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>

          <button
            onClick={() => setShowLocationPicker(true)}
            className="mt-4 w-full flex items-center gap-3 rounded-lg bg-white/10 px-3 py-2"
          >
            <MapPin className="h-4 w-4 text-red-400" />
            <div className="flex-1 text-left">
              <p className="text-xs text-white/50">Delivery Location</p>
              <p className="text-sm text-white font-medium truncate">
                {typeof user.location === 'string' ? user.location : (user.location?.address || "No location set")}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-white/50" />
          </button>

          <div className="flex gap-4 mt-4">
            <div className="flex-1 rounded-lg bg-white/10 px-3 py-2 text-center">
              <p className="text-lg font-bold text-white">{myRxList.length}</p>
              <p className="text-xs text-white/70">Orders</p>
            </div>
            <div className="flex-1 rounded-lg bg-white/10 px-3 py-2 text-center">
              <p className="text-lg font-bold text-white">{wishlist.length}</p>
              <p className="text-xs text-white/70">Wishlist</p>
            </div>
          </div>
        </div>

        <div className="px-4 py-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
            Your Orders
          </h3>
          <div className="space-y-2">
            {myRxList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/20 p-6 text-sm text-muted-foreground text-center">
                No orders yet
              </div>
            ) : (
              myRxList.slice(0, 5).map((o) => {
                const paid = sumPaymentsForOrder(o);
                let statusLabel = "Unknown";
                if (o.status === "pending") statusLabel = "Pending";
                else if (o.status === "approved" || o.status === "processing") statusLabel = "Processing";
                else if (o.status === "ready") statusLabel = "Ready for Pickup";
                else if (o.status === "delivered") statusLabel = "Delivered";
                else if (o.status === "rejected") statusLabel = "Rejected";
                else if (o.status === "cancelled") statusLabel = "Cancelled";

                return (
                  <div key={o.id} className="rounded-xl border border-border bg-card p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs text-muted-foreground">{o.id.slice(0, 8)}</p>
                        <p className="font-medium text-foreground">{statusLabel}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(o.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-emerald-600">{formatTZS(o.totalTZS)}</p>
                        <p className="text-[11px] text-muted-foreground">Paid: {formatTZS(paid)}</p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  };

  // --- Main View ---

  const renderView = () => {
    if (!selectedPharmacy) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
          <Loader2 className="h-10 w-10 animate-spin text-emerald-500 mb-4" />
          <h2 className="text-xl font-bold">Loading Pharmacy...</h2>
          <p className="text-muted-foreground text-sm mt-2">Connecting to MediCare SaaS Platform</p>
        </div>
      );
    }

    if (activeView === "account") {
      if (authView === "login") return <LoginView />;
      if (authView === "register") return <RegisterView />;
      if (authView === "profile") return <ProfileView />;
      return <LoginView />;
    }

    if (activeView === "search") {
      return (
        <div className="pb-24 px-4 py-4">
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search medicines, vitamins..."
              className="pl-10 h-12 text-base rounded-xl border-border bg-card shadow-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
            />
          </div>

          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground">Results</h3>
            <Select value={searchFilter} onValueChange={(v: any) => setSearchFilter(v)}>
              <SelectTrigger className="w-[140px] h-9 text-xs">
                <SlidersHorizontal className="h-3 w-3 mr-2" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Popularity</SelectItem>
                <SelectItem value="price-low">Price: Low to High</SelectItem>
                <SelectItem value="price-high">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} addToCart={addToCart} />
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center py-12">
              <div className="bg-muted h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground">No products found for "{searchQuery}"</p>
            </div>
          )}
        </div>
      );
    }

    if (activeView === "scan") {
      return (
        <div className="pb-24 px-4 py-6">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-foreground">Scan & Order</h2>
            <p className="text-muted-foreground mt-1">Order quickly using your camera</p>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-8">
            <button
              onClick={() => setScanMode("barcode")}
              className={cn(
                "flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all",
                scanMode === "barcode" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "bg-card border-border"
              )}
            >
              <QrCode className="h-6 w-6" />
              <span className="text-xs font-medium">Barcode</span>
            </button>
            <button
              onClick={() => setScanMode("prescription")}
              className={cn(
                "flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all",
                scanMode === "prescription" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "bg-card border-border"
              )}
            >
              <FileText className="h-6 w-6" />
              <span className="text-xs font-medium">Rx Photo</span>
            </button>
            <button
              onClick={() => setScanMode("qrcode")}
              className={cn(
                "flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all",
                scanMode === "qrcode" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "bg-card border-border"
              )}
            >
              <QrCode className="h-6 w-6" />
              <span className="text-xs font-medium">Store QR</span>
            </button>
          </div>

          <div className="relative aspect-square w-full max-w-sm mx-auto rounded-3xl overflow-hidden border-4 border-emerald-500 shadow-xl bg-black group flex flex-col">
            {scanMode === "qrcode" ? (
              <div className="w-full h-full bg-white flex flex-col items-center justify-center relative">
                {qrVerifyMode === "camera" ? (
                  <Scanner
                    onScan={(detected: any) => {
                      if (detected && detected.length > 0) {
                        const val = detected[0].rawValue || (typeof detected === "string" ? detected : null);
                        if (val && val.includes("/verify/")) {
                          const url = new URL(val, window.location.origin);
                          window.location.href = url.pathname;
                        }
                      }
                    }}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-300">
                    <div className="bg-white p-3 rounded-2xl border-2 border-emerald-100 shadow-md mb-4 bg-gradient-to-br from-white to-emerald-50">
                      <QRCodeSVG
                        value={`${typeof window !== 'undefined' ? window.location.protocol + '//' + window.location.host : ''}/verify/${selectedPharmacy.id}`}
                        size={140}
                        level="H"
                      />
                    </div>
                    <p className="text-sm font-bold text-slate-800 mb-1">Official Pharmacy QR ID</p>
                    <p className="text-[11px] text-slate-500 mb-5 leading-tight">Proceed digitally to instantly verify</p>
                    <Button
                      className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-200/50 rounded-full pl-6 pr-6 w-full font-bold"
                      onClick={() => window.location.href = `/verify/${selectedPharmacy.id}`}
                    >
                      Verify Now
                      <CheckCircle2 className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                )}

                {/* Mode Switcher inside the square at the top */}
                <div className="absolute top-3 inset-x-0 mx-auto w-fit z-20 flex bg-white/90 backdrop-blur-md rounded-full shadow border border-slate-200/50 p-1">
                  <button
                    className={cn("px-4 py-1.5 rounded-full text-xs font-bold transition-all", qrVerifyMode === "digital" ? "bg-emerald-500 text-white shadow-sm" : "text-slate-500")}
                    onClick={() => setQrVerifyMode("digital")}
                  >
                    Digital
                  </button>
                  <button
                    className={cn("px-4 py-1.5 rounded-full text-xs font-bold transition-all", qrVerifyMode === "camera" ? "bg-emerald-500 text-white shadow-sm" : "text-slate-500")}
                    onClick={() => setQrVerifyMode("camera")}
                  >
                    Camera
                  </button>
                </div>
              </div>
            ) : isScanning ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-full h-1 bg-emerald-500/50 absolute top-0 animate-[scan_2s_infinite]" />
                <Loader2 className="h-12 w-12 text-white animate-spin" />
              </div>
            ) : scanResult ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-emerald-900/90 text-white">
                <CheckCircle2 className="h-16 w-16 mb-4 text-emerald-400" />
                <h3 className="text-xl font-bold mb-2">Scan Success</h3>
                <p className="mb-6 opacity-90">{scanResult}</p>
                <Button variant="secondary" className="w-full" onClick={() => setScanResult(null)}>
                  Scan Another
                </Button>
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white/50">
                <Camera className="h-16 w-16 mb-4" />
                <p className="text-sm font-medium">Camera Viewfinder</p>
                <Button variant="secondary" size="sm" className="mt-6" onClick={simulateScan}>
                  Tap to Scan
                </Button>
              </div>
            )}

            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4">
              <button className="h-12 w-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                <Flashlight className="h-6 w-6" />
              </button>
              <button className="h-12 w-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                <Image className="h-6 w-6" />
              </button>
            </div>
          </div>

          <div className="mt-8 rounded-2xl bg-muted/50 p-4">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-emerald-600 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Secure Scanning</p>
                <p className="text-xs text-muted-foreground">Your data is encrypted and only used to process your order.</p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (activeView === "wishlist") {
      return (
        <div className="pb-24 px-4 py-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-foreground">Your Wishlist</h2>
            <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
              {wishlist.length} Items
            </Badge>
          </div>

          {wishlist.length === 0 ? (
            <div className="text-center py-20">
              <div className="bg-muted h-20 w-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Your wishlist is empty</h3>
              <p className="text-muted-foreground mb-8">Save items you love to find them easily later.</p>
              <Button onClick={() => setActiveView("home")} className="bg-emerald-500 hover:bg-emerald-600">
                Browse Products
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {wishlist.map((item) => (
                <ProductCard key={item.product.id} product={item.product} addToCart={addToCart} />
              ))}
            </div>
          )}
        </div>
      );
    }

    // Home view
    return (
      <div className="pb-24">
        <div className="px-4 py-6">
          <div className="relative h-44 w-full rounded-3xl bg-[#1e3a5f] overflow-hidden group shadow-lg">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/20 to-transparent" />
            <div className="relative h-full flex flex-col justify-center p-6 z-10">
              <Badge className="w-fit mb-2 bg-emerald-500 hover:bg-emerald-500">20% Discount</Badge>
              <h2 className="text-2xl font-bold text-white mb-1">Ramadan Health Care</h2>
              <p className="text-white/80 text-sm mb-4 max-w-[200px]">Get essential vitamins and supplements at special prices.</p>
              <Button size="sm" className="w-fit bg-white text-[#1e3a5f] hover:bg-white/90 rounded-full font-bold">
                Shop Now
              </Button>
            </div>
            <div className="absolute right-[-20px] top-[-20px] h-48 w-48 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition-all duration-500" />
            <Pill className="absolute right-8 top-1/2 -translate-y-1/2 h-24 w-24 text-white/5 rotate-12" />
          </div>
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between px-4 mb-4">
            <h3 className="font-bold text-lg text-foreground">Categories</h3>
            <button className="text-sm font-medium text-emerald-600 hover:text-emerald-700">See All</button>
          </div>
          <div className="flex gap-4 overflow-x-auto px-4 pb-2 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  "flex flex-col items-center gap-2 shrink-0 transition-all",
                  activeCategory === cat.id ? "scale-105" : "opacity-70 hover:opacity-100"
                )}
              >
                <div className={cn(
                  "h-16 w-16 rounded-2xl flex items-center justify-center shadow-sm",
                  activeCategory === cat.id ? "bg-emerald-500 text-white shadow-emerald-200" : "bg-card text-muted-foreground"
                )}>
                  {cat.icon}
                </div>
                <span className={cn(
                  "text-xs font-semibold",
                  activeCategory === cat.id ? "text-emerald-700" : "text-muted-foreground"
                )}>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg text-foreground">Popular Products</h3>
            <button className="text-sm font-medium text-emerald-600 hover:text-emerald-700">View All</button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {filteredProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} addToCart={addToCart} />
            ))}
          </div>
        </div>

        <div className="px-4 mb-8">
          <h3 className="font-bold text-lg text-foreground mb-4">Health Articles</h3>
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="flex gap-4 p-3 rounded-2xl bg-card border border-border shadow-sm">
                <div className="h-20 w-20 rounded-xl bg-muted flex items-center justify-center shrink-0">
                  <FileText className="h-8 w-8 text-muted-foreground/50" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <h4 className="font-bold text-sm text-foreground mb-1 leading-snug">Essential Vitamins for Daily Energy</h4>
                  <p className="text-xs text-muted-foreground line-clamp-2">Learn which vitamins you need to maintain peak performance throughout the day.</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const ProductCard = ({ product, addToCart }: { product: Product; addToCart: (product: Product, sellPackageId?: string) => void }) => {
    if (!product) {
      return null; // Don't render anything if product is undefined
    }
    const pkg = sellPackageByProduct[product.id] ?? "base";
    const displayPrice = pricePerSellUnit(product.price, pkg, product.packagingLevels);
    const options = getSellOptions({ ...product, packagingLevels: product.packagingLevels || [] });

    return (
      <div className="group relative rounded-2xl border border-border bg-card p-3 transition-all hover:shadow-md hover:border-emerald-200 overflow-hidden flex flex-col">
        {product.requiresPrescription && (
          <div className="absolute top-2 left-2 z-10">
            <Badge className="bg-red-100 text-red-700 hover:bg-red-100 text-[10px] px-1.5 py-0 border-none font-bold">
              Rx Required
            </Badge>
          </div>
        )}

        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product);
          }}
          className={cn(
            "absolute top-2 right-2 z-10 h-8 w-8 rounded-full flex items-center justify-center shadow-sm transition-all bg-white/80 backdrop-blur-sm",
            isInWishlist(product.id) ? "text-red-500 scale-110" : "text-muted-foreground hover:text-red-500"
          )}
        >
          <Heart className={cn("h-4 w-4", isInWishlist(product.id) && "fill-current")} />
        </button>

        {isPartialSale(pkg, product.packagingLevels) && (
          <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-50/90 backdrop-blur-sm border border-amber-200 text-amber-700 shadow-sm animate-in fade-in duration-300">
            <AlertTriangle className="h-3 w-3" />
            <span className="text-[9px] font-black uppercase tracking-tight">Partial Pack</span>
          </div>
        )}

        <div className="relative aspect-square w-full rounded-xl bg-muted/30 mb-3 flex items-center justify-center overflow-hidden group-hover:scale-105 transition-transform duration-300">
          {product.image ? (
            <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <Pill className="h-12 w-12 text-muted-foreground/20" />
          )}
        </div>

        <div className="flex-1 flex flex-col">
          <h4 className="font-bold text-sm text-foreground line-clamp-1 mb-1">{product.name}</h4>
          <p className="text-xs text-muted-foreground mb-2 line-clamp-1">
            {product.category.replace("_", " ")}
          </p>

          <div className="mt-auto space-y-3">
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-black text-emerald-600">
                {formatTZS(displayPrice)}
              </p>
            </div>

            {options.length > 1 && (
              <div className="space-y-1">
                <Select
                  value={pkg}
                  onValueChange={(v) => setSellPackageByProduct((prev) => ({ ...prev, [product.id]: v }))}
                >
                  <SelectTrigger className="h-8 text-[10px] py-0 px-2 border-muted focus:ring-emerald-500 bg-emerald-50/30">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {options.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id} className="text-xs">
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <Button
              size="sm"
              onClick={() => addToCart(product, pkg)}
              disabled={product.stock <= 0}
              className={cn(
                "w-full h-9 rounded-xl font-bold transition-all",
                product.stock <= 0 ? "bg-muted text-muted-foreground" : "bg-[#1e3a5f] hover:bg-[#2a5285] text-white"
              )}
            >
              <ShoppingCart className="h-3.5 w-3.5 mr-2" />
              {product.stock <= 0 ? "Out of Stock" : "Add to Cart"}
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background font-sans text-foreground pb-12 max-w-md mx-auto border-x border-border shadow-2xl relative">
      <header className="sticky top-0 z-40 w-full bg-background/80 backdrop-blur-xl border-b border-border px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-200">
              <Pill className="h-6 w-6" />
            </div>
            {selectedPharmacy && (
              <div>
                <h1 className="text-lg font-black text-foreground tracking-tight leading-none">{selectedPharmacy.name}</h1>
                <div className="flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3 w-3 text-emerald-500" />
                  <span className="text-[10px] font-medium text-muted-foreground truncate max-w-[150px]">
                    {selectedPharmacy.location}
                  </span>
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button className="h-10 w-10 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground transition-colors relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2.5 right-2.5 h-2 w-2 bg-red-500 rounded-full border-2 border-background" />
            </button>
            <button
              onClick={() => setShowCart(true)}
              className="h-10 w-10 rounded-full bg-[#1e3a5f] flex items-center justify-center text-white shadow-md relative group"
            >
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 min-w-[20px] flex items-center justify-center bg-emerald-500 text-white border-2 border-background p-0 text-[10px] font-bold">
                  {cartCount}
                </Badge>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="relative">{renderView()}</main>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-background/80 backdrop-blur-xl border-t border-border px-6 py-3 z-40">
        <div className="flex items-center justify-between">
          <NavButton active={activeView === "home"} icon={<Home />} label="Home" onClick={() => setActiveView("home")} />
          <NavButton active={activeView === "search"} icon={<Search />} label="Search" onClick={() => setActiveView("search")} />
          <div className="relative -mt-10">
            <button
              onClick={() => setActiveView("scan")}
              className={cn(
                "h-14 w-14 rounded-full flex items-center justify-center shadow-xl transition-all border-4 border-background",
                activeView === "scan" ? "bg-emerald-500 text-white scale-110" : "bg-[#1e3a5f] text-white hover:scale-105"
              )}
            >
              <QrCode className="h-7 w-7" />
            </button>
          </div>
          <NavButton active={activeView === "wishlist"} icon={<Heart />} label="Wishlist" onClick={() => setActiveView("wishlist")} />
          <NavButton active={activeView === "account"} icon={<User />} label="Account" onClick={() => setActiveView("account")} />
        </div>
      </nav>

      {showCart && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md bg-background rounded-t-[32px] p-6 shadow-2xl animate-in slide-in-from-bottom duration-300 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold">Your Cart</h3>
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                  {cartCount} Items
                </Badge>
              </div>
              <button
                onClick={() => setShowCart(false)}
                className="h-10 w-10 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 no-scrollbar">
              {cart.length === 0 ? (
                <div className="text-center py-12">
                  <div className="bg-muted h-20 w-20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ShoppingCart className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground">Your cart is empty</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => {
                    const price = pricePerSellUnit(item.product.price, item.sellPackageId, item.product.packagingLevels);
                    const partial = isPartialSale(item.sellPackageId, item.product.packagingLevels);
                    const suggestion = item.sellPackageId === "base" ? getSmartPriceSuggestion(item.product, item.quantity) : null;
                    
                    return (
                      <div key={`${item.product.id}-${item.sellPackageId}`} className="flex flex-col gap-3 p-4 rounded-3xl bg-muted/20 border border-border/50 shadow-sm">
                        <div className="flex gap-4">
                          <div className="h-16 w-16 rounded-2xl bg-white border border-border flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                            {item.product.image ? (
                              <img src={item.product.image} alt={item.product.name} className="h-full w-full object-cover" />
                            ) : (
                              <Pill className="h-8 w-8 text-muted-foreground/30" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                              <h4 className="font-bold text-sm text-[#1e3a5f] line-clamp-1">{item.product.name}</h4>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="bg-white border-muted text-[10px] font-bold px-2 py-0 h-5">
                                {item.sellPackageId === "base" ? (item.product.baseUnitLabel || "Unit") : item.sellPackageId}
                              </Badge>
                              {partial && (
                                <span className="flex items-center gap-1 text-[9px] font-black text-amber-600 uppercase tracking-tighter">
                                  <AlertTriangle className="h-2.5 w-2.5" />
                                  Opened Pack
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {suggestion && (
                          <div className="p-2.5 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-start gap-2.5 animate-in slide-in-from-top-2 duration-500">
                            <Sparkles className="h-4 w-4 text-indigo-500 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-[10px] font-black text-indigo-700 leading-none mb-1">SMART SAVING: -{formatTZS(suggestion.savings)}</p>
                              <p className="text-[9px] text-indigo-600/80 mb-2 leading-tight">{suggestion.text}</p>
                              <Button 
                                size="sm" 
                                variant="secondary" 
                                className="h-6 text-[9px] bg-indigo-600 text-white hover:bg-indigo-700 font-bold px-3 shadow-md"
                                onClick={() => {
                                  // Simplified: remove all and add suggestion
                                  setCart(prev => prev.filter(i => !(i.product.id === item.product.id && i.sellPackageId === item.sellPackageId)));
                                  suggestion.combination.forEach(comb => {
                                    for(let i=0; i<comb.quantity; i++) addToCart(item.product, comb.unitId);
                                  });
                                }}
                              >
                                Apply Deal 🔥
                              </Button>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 bg-white rounded-2xl border border-border p-1 shadow-sm">
                            <button
                              onClick={() => updateQuantity(item.product.id, item.sellPackageId, -1)}
                              className="h-8 w-8 rounded-xl flex items-center justify-center hover:bg-rose-50 text-muted-foreground transition-colors"
                            >
                              {item.quantity === 1 ? <Trash2 className="h-4 w-4 text-rose-400" /> : <Minus className="h-4 w-4" />}
                            </button>
                            <span className="text-sm font-black w-4 text-center text-[#1e3a5f]">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.product.id, item.sellPackageId, 1)}
                              className="h-8 w-8 rounded-xl flex items-center justify-center bg-emerald-500 text-white hover:bg-emerald-600 shadow-md transition-all active:scale-95"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] font-bold text-muted-foreground mb-0.5">{formatTZS(price)} / unit</p>
                            <p className="font-black text-emerald-600 text-lg leading-none">{formatTZS(price * item.quantity)}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="mt-6 pt-6 border-t border-border space-y-4">
                {cartHasRx && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3">
                    <div className="flex gap-3">
                      <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-bold text-amber-900">Prescription Required</p>
                        <p className="text-xs text-amber-700">Your cart has Rx items. Upload your doctor's prescription to proceed.</p>
                      </div>
                    </div>

                    {/* Preview */}
                    {rxPreviewUrl && (
                      <div className="relative rounded-xl overflow-hidden border-2 border-amber-300 bg-white">
                        <img src={rxPreviewUrl} alt="Prescription preview" className="w-full h-32 object-cover" />
                        <button
                          onClick={() => { setRxPreviewUrl(""); setRxPrescriptionFileName(""); setRxPrescriptionFileUrl(""); }}
                          className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/60 flex items-center justify-center text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <div className="absolute bottom-0 left-0 right-0 bg-emerald-500/90 text-white text-[10px] font-bold px-3 py-1.5 flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {rxUploading ? "Uploading..." : "Prescription ready"}
                        </div>
                      </div>
                    )}

                    {/* Upload Button */}
                    {!rxPreviewUrl && (
                      <label className={cn(
                        "flex items-center justify-center gap-3 p-4 rounded-xl border-2 border-dashed cursor-pointer transition-all",
                        rxUploading ? "border-amber-300 bg-amber-50 opacity-70" : "border-amber-300 bg-white hover:bg-amber-50"
                      )}>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          className="hidden"
                          disabled={rxUploading}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handlePrescriptionUpload(f);
                          }}
                        />
                        <div className="text-center">
                          {rxUploading ? (
                            <Loader2 className="h-8 w-8 text-amber-500 animate-spin mx-auto mb-1" />
                          ) : (
                            <Camera className="h-8 w-8 text-amber-400 mx-auto mb-1" />
                          )}
                          <p className="text-xs font-bold text-amber-800">
                            {rxUploading ? "Uploading..." : "Tap to upload prescription"}
                          </p>
                          <p className="text-[10px] text-amber-600 mt-0.5">Photo or PDF of doctor's note</p>
                        </div>
                      </label>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-medium">Total Amount</span>
                  <span className="text-2xl font-black text-[#1e3a5f]">{formatTZS(cartTotal)}</span>
                </div>
                <Button
                  onClick={handleCheckout}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 py-7 text-lg font-bold rounded-2xl shadow-lg shadow-emerald-100"
                >
                  {cartHasRx ? "Submit for Review" : "Confirm Order"}
                  <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
                <p className="text-[10px] text-center text-muted-foreground">
                  Secure checkout powered by MediCare Platform
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {showLocationPicker && (
        <LocationPicker
          onLocationSelect={(loc) => {
            if (user) updateLocation(loc);
            setShowLocationPicker(false);
          }}
          onClose={() => setShowLocationPicker(false)}
          initialLocation={user?.location && typeof user.location !== 'string' ? { lat: user.location.lat, lng: user.location.lng } : undefined}
          showContinueButton={true}
        />
      )}
    </div>
  );
}

const NavButton = ({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-all",
        active ? "text-emerald-600" : "text-muted-foreground hover:text-foreground"
      )}
    >
      <div className={cn("transition-transform", active ? "scale-110" : "")}>
        {icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
      {active && <div className="h-1 w-1 rounded-full bg-emerald-600 mt-0.5" />}
    </button>
  );
};