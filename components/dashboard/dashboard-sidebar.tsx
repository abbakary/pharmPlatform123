"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearPlatformSession } from "@/lib/platform-auth";
import { useSidebar } from "@/hooks/use-sidebar";
import { usePlatformAuth } from "@/lib/platform-auth-context";
import { buildCustomerPortalUrlForPharmacyProfile } from "@/lib/customer-portal";
import { toast } from "sonner";
import { useState } from "react";
import {
  LayoutDashboard,
  Store,
  Users,
  BarChart3,
  Settings,
  Package,
  ShoppingCart,
  FileText,
  Brain,
  Eye,
  Zap,
  LogOut,
  ChevronDown,
  Pill,
  Building2,
  CreditCard,
  TrendingUp,
  AlertCircle,
  Shield,
  Database,
  Truck,
  DollarSign,
  Activity,
  Menu,
  X,
  Home,
  Inbox,
  MapPin,
  ExternalLink,
  Copy,
  Share2,
  MonitorPlay,
} from "lucide-react";

interface NavItem {
  id?: string;
  label: string;
  href?: string;
  icon: React.ReactNode;
  badge?: number;
  submenu?: NavItem[];
}

interface NavSection {
  title?: string;
  items: NavItem[];
}

interface DashboardSidebarProps {
  role: "super_admin" | "pharmacy_owner" | "staff";
  pharmacyName?: string;
}

const superAdminNavSections: NavSection[] = [
  {
    items: [
      { label: "Dashboard", href: "/super-admin", icon: <LayoutDashboard className="h-5 w-5" /> },
      {
        label: "Pharmacies",
        href: "/super-admin/pharmacies",
        icon: <Store className="h-5 w-5" />,
        submenu: [
          { label: "All Pharmacies", href: "/super-admin/pharmacies", icon: <Store className="h-5 w-5" /> },
          { label: "Create Pharmacy", href: "/super-admin/pharmacies/create", icon: <Store className="h-5 w-5" /> },
          { label: "Pharmacy Analytics", href: "/super-admin/analytics", icon: <TrendingUp className="h-5 w-5" /> },
        ],
      },
      {
        label: "Users",
        href: "/super-admin/users",
        icon: <Users className="h-5 w-5" />,
        submenu: [
          { label: "All Users", href: "/super-admin/users", icon: <Users className="h-5 w-5" /> },
          { label: "Roles & Permissions", href: "/super-admin/users/roles", icon: <Shield className="h-5 w-5" /> },
          { label: "Activity Logs", href: "/super-admin/activity-logs", icon: <Activity className="h-5 w-5" /> },
        ],
      },
      {
        label: "Analytics",
        href: "/super-admin/analytics",
        icon: <BarChart3 className="h-5 w-5" />,
        submenu: [
          { label: "Insights Hub", href: "/super-admin/intelligence/insights", icon: <Brain className="h-5 w-5" /> },
          { label: "Demand Trends", href: "/super-admin/intelligence/demand-trends", icon: <TrendingUp className="h-5 w-5" /> },
          { label: "Pricing Analytics", href: "/super-admin/intelligence/pricing-analytics", icon: <CreditCard className="h-5 w-5" /> },
        ],
      },
      {
        label: "Subscriptions",
        href: "/super-admin/subscriptions",
        icon: <CreditCard className="h-5 w-5" />,
      },
      {
        label: "Ads & Billing",
        href: "/super-admin/ads-billing",
        icon: <MonitorPlay className="h-5 w-5" />,
      },
      {
        label: "Payments",
        href: "/super-admin/payments/transactions",
        icon: <CreditCard className="h-5 w-5" />,
        submenu: [
          { label: "Transactions", href: "/super-admin/payments/transactions", icon: <CreditCard className="h-5 w-5" /> },
          { label: "Payment Methods", href: "/super-admin/payments/payment-methods", icon: <CreditCard className="h-5 w-5" /> },
          { label: "Payouts", href: "/super-admin/payments/payouts", icon: <CreditCard className="h-5 w-5" /> },
        ],
      },
      {
        label: "Reports",
        href: "/super-admin/reports/sales-report",
        icon: <FileText className="h-5 w-5" />,
        submenu: [
          { label: "Sales Report", href: "/super-admin/reports/sales-report", icon: <FileText className="h-5 w-5" /> },
          { label: "Inventory Report", href: "/super-admin/reports/inventory-report", icon: <Database className="h-5 w-5" /> },
          { label: "User Report", href: "/super-admin/reports/user-report", icon: <Users className="h-5 w-5" /> },
        ],
      },
      {
        label: "System",
        href: "/super-admin/settings",
        icon: <Settings className="h-5 w-5" />,
        submenu: [
          { label: "Settings", href: "/super-admin/settings", icon: <Settings className="h-5 w-5" /> },
          { label: "Security", href: "/super-admin/system/security", icon: <Shield className="h-5 w-5" /> },
          { label: "Backup & Recovery", href: "/super-admin/system/backup-recovery", icon: <Database className="h-5 w-5" /> },
        ],
      },
    ],
  },
];

const pharmacyOwnerNavSections: NavSection[] = [
  {
    items: [
      { label: "Dashboard", href: "/pharmacy-owner", icon: <LayoutDashboard className="h-5 w-5" /> },
      {
        label: "Inventory",
        href: "/pharmacy-owner/inventory",
        icon: <Package className="h-5 w-5" />,
        submenu: [
          { label: "All Products", href: "/pharmacy-owner/inventory", icon: <Package className="h-5 w-5" /> },
          { label: "Add Product", href: "/pharmacy-owner/inventory/add-product", icon: <Package className="h-5 w-5" /> },
          { label: "Stock Alerts", href: "/pharmacy-owner/stock-alerts", icon: <AlertCircle className="h-5 w-5" /> },
          { label: "Expiry Tracking", href: "/pharmacy-owner/expiry-tracking", icon: <AlertCircle className="h-5 w-5" /> },
        ],
      },
      {
        label: "Sales",
        href: "/pharmacy-owner/sales",
        icon: <ShoppingCart className="h-5 w-5" />,
        submenu: [
          { label: "Orders", href: "/pharmacy-owner/orders", icon: <ShoppingCart className="h-5 w-5" /> },
          { label: "Pricing", href: "/pharmacy-owner/sales/pricing", icon: <DollarSign className="h-5 w-5" /> },
          { label: "Promotions", href: "/pharmacy-owner/sales/promotions", icon: <Zap className="h-5 w-5" /> },
        ],
      },
      {
        label: "Staff",
        href: "/pharmacy-owner/staff",
        icon: <Users className="h-5 w-5" />,
        submenu: [
          { label: "Team Members", href: "/pharmacy-owner/staff", icon: <Users className="h-5 w-5" /> },
          { label: "Roles & Permissions", href: "/pharmacy-owner/staff/roles", icon: <Users className="h-5 w-5" /> },
          { label: "Activity Log", href: "/pharmacy-owner/staff/activity", icon: <Users className="h-5 w-5" /> },
        ],
      },
      {
        label: "Customers",
        href: "/pharmacy-owner/customers",
        icon: <Home className="h-5 w-5" />,
        submenu: [
          { label: "All Customers", href: "/pharmacy-owner/customers", icon: <Users className="h-5 w-5" /> },
          { label: "Analytics", href: "/pharmacy-owner/customers/analytics", icon: <TrendingUp className="h-5 w-5" /> },
          { label: "Prescriptions", href: "/pharmacy-owner/prescriptions", icon: <Shield className="h-5 w-5" /> },
        ],
      },
      {
            label: "Reports",
            href: "/pharmacy-owner/reports",
            icon: <FileText className="h-5 w-5" />,
            submenu: [
              { label: "Sales Report", href: "/pharmacy-owner/reports", icon: <FileText className="h-5 w-5" /> },
              { label: "AI Insights Dashboard", href: "/pharmacy-owner/ai-insights", icon: <Brain className="h-5 w-5" /> },
              { label: "Stock Forecast", href: "/pharmacy-owner/stock-forecast", icon: <TrendingUp className="h-5 w-5" /> },
            ],
          },
      {
        label: "Billing",
        href: "/pharmacy-owner/billing",
        icon: <CreditCard className="h-5 w-5" />,
      },
      {
        label: "Settings",
        href: "/pharmacy-owner/settings",
        icon: <Settings className="h-5 w-5" />,
        submenu: [
          { label: "Pharmacy Info", href: "/pharmacy-owner/settings", icon: <Settings className="h-5 w-5" /> },
          { label: "Delivery Zones", href: "/pharmacy-owner/settings/delivery-zones", icon: <MapPin className="h-5 w-5" /> },
          { label: "Payment Methods", href: "/pharmacy-owner/settings/payment-methods", icon: <DollarSign className="h-5 w-5" /> },
        ],
      },
    ],
  },
];

const staffNavSections: NavSection[] = [
  {
    items: [
      { label: "Dashboard", href: "/staff", icon: <LayoutDashboard className="h-5 w-5" /> },
      {
        label: "Point of Sale",
        href: "/staff/pos",
        icon: <ShoppingCart className="h-5 w-5" />,
        submenu: [
          { label: "Point of Sale", href: "/staff/pos", icon: <ShoppingCart className="h-5 w-5" /> },
          { label: "Inventory", href: "/staff/inventory", icon: <Package className="h-5 w-5" /> },
          { label: "Orders", href: "/staff/orders", icon: <FileText className="h-5 w-5" /> },
          { label: "Prescriptions", href: "/staff/prescriptions", icon: <Shield className="h-5 w-5" /> },
          { label: "Customers", href: "/staff/customers", icon: <Users className="h-5 w-5" /> },
        ],
      },
    ],
  },
];

export function DashboardSidebar({ role, pharmacyName }: DashboardSidebarProps) {
  const { session } = usePlatformAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { isCollapsed, toggleCollapse, isMounted } = useSidebar();
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

  const portalUrl = buildCustomerPortalUrlForPharmacyProfile({
    subdomain: session?.pharmacyId || "pharmacy",
  });

  const handleCopyPortalUrl = () => {
    navigator.clipboard.writeText(portalUrl);
    toast.success("Customer portal link copied!");
  };

  const handleSharePortal = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: pharmacyName || "Our Pharmacy",
          text: `Shop online at ${pharmacyName || "our pharmacy"}!`,
          url: portalUrl,
        });
      } catch (err) {
        console.error("Share failed:", err);
      }
    } else {
      handleCopyPortalUrl();
    }
  };

  const navSections =
    role === "super_admin"
      ? superAdminNavSections
      : role === "pharmacy_owner"
      ? pharmacyOwnerNavSections
      : staffNavSections;

  const brandName = role === "super_admin" ? "MediCare" : pharmacyName || "MediCare";
  const brandSubtext = role === "super_admin" ? "Admin" : "Online";
  const roleLabel = role === "super_admin" ? "Super Admin" : role === "pharmacy_owner" ? "Pharmacy Owner" : "Staff";

  const keyForItem = (item: NavItem) => item.id || item.href || item.label;

  const isItemActive = (item: NavItem): boolean => {
    const selfActive =
      item.href != null && (pathname === item.href || pathname.startsWith(item.href + "/"));
    if (selfActive) return true;
    if (!item.submenu) return false;
    return item.submenu.some((child) => isItemActive(child));
  };

  const toggleExpanded = (item: NavItem) => {
    const key = keyForItem(item);
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderNavItem = (item: NavItem) => {
    const key = keyForItem(item);
    const active = isItemActive(item);
    const hasSubmenu = !!item.submenu?.length;
    const expanded = !!expandedKeys[key] || (hasSubmenu ? item.submenu!.some(isItemActive) : false);

    const commonClass = cn(
      "sidebar-nav-item flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
      active
        ? "sidebar-nav-item-active bg-[#2d4a6f] text-white"
        : "sidebar-nav-item-inactive text-white/80 hover:bg-[#2d4a6f] hover:text-white"
    );

    if (hasSubmenu) {
      return (
        <div key={key} className="space-y-1">
          <button
            type="button"
            onClick={() => toggleExpanded(item)}
            className={cn(commonClass, "w-full text-left")}
            title={isCollapsed ? item.label : undefined}
          >
            {item.icon}
            {!isCollapsed && <span className="flex-1">{item.label}</span>}
            {!isCollapsed && (
              <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", expanded ? "rotate-180" : "")} />
            )}
          </button>

          {!isCollapsed && expanded && (
            <div className="space-y-1 pl-4">
              {item.submenu!.map((child) => {
                const childActive = isItemActive(child);
                const childClass = cn(
                  "sidebar-nav-item flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors pl-5",
                  childActive
                    ? "sidebar-nav-item-active bg-[#2d4a6f] text-white"
                    : "sidebar-nav-item-inactive text-white/80 hover:bg-[#2d4a6f] hover:text-white"
                );
                return (
                  <Link
                    key={keyForItem(child)}
                    href={child.href || "#"}
                    className={childClass}
                    title={isCollapsed ? child.label : undefined}
                  >
                    {child.icon}
                    <span className="flex-1">{child.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // Simple link item
    return (
      <Link
        key={key}
        href={item.href || "#"}
        className={commonClass}
        title={isCollapsed ? item.label : undefined}
      >
        {item.icon}
        {!isCollapsed && <span className="flex-1">{item.label}</span>}
        {item.badge && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-semibold text-white">
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  // Prevent hydration mismatch
  if (!isMounted) {
    return (
      <aside className="sidebar flex h-screen w-64 flex-col bg-[#1e3a5f] text-white transition-all duration-300" />
    );
  }

  return (
    <aside
      className={cn(
        "sidebar flex h-screen flex-col bg-[#1e3a5f] text-white transition-all duration-300",
        isCollapsed ? "w-20" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className="sidebar-header flex items-center gap-2 border-b border-white/10 px-4 py-4">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-emerald-500">
          <Pill className="h-6 w-6 text-white" />
        </div>
        {!isCollapsed && (
          <div className="flex flex-col">
            <div className="flex items-center gap-1">
              <span className="text-lg font-bold text-white">{brandName}</span>
              <span className="text-lg font-normal text-emerald-400">{brandSubtext}</span>
            </div>
            <span className="text-xs font-medium text-white/60">{roleLabel}</span>
          </div>
        )}
      </div>

      {/* Navigation Sections */}
      <nav className="sidebar-nav flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {navSections.map((section, idx) => (
          <div key={idx} className="sidebar-section space-y-1">
            {section.title && !isCollapsed && (
              <h3 className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white/50">
                {section.title}
              </h3>
            )}
            <div className="space-y-1">{section.items.map(renderNavItem)}</div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer border-t border-white/10 space-y-2 p-3">
        {role === "pharmacy_owner" || role === "staff" ? (
          <>
            <div className="sidebar-org-info">
              <button
                className="sidebar-org-button flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-white/80 transition-colors hover:bg-[#2d4a6f] hover:text-white"
                title={isCollapsed ? pharmacyName : undefined}
              >
                <Building2 className="h-5 w-5 flex-shrink-0" />
                {!isCollapsed && <span className="truncate">{pharmacyName || "MediCare"}</span>}
              </button>
            </div>
          </>
        ) : null}

        {/* Collapse Toggle */}
        <button
          onClick={toggleCollapse}
          className="sidebar-collapse-btn flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/80 transition-colors hover:bg-[#2d4a6f] hover:text-white"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
          {!isCollapsed && <span>{isCollapsed ? "Expand" : "Collapse"}</span>}
        </button>

        {/* Logout */}
        <button
          type="button"
          onClick={() => {
            clearPlatformSession();
            router.push("/login");
          }}
          className="sidebar-logout-btn flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/80 transition-colors hover:bg-[#2d4a6f] hover:text-white"
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
