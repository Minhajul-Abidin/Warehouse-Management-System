import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  ArrowLeftRight,
  Truck,
  BarChart3,
  Settings,
  Bot,
  Receipt,
  ShoppingCart,
  Users,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const sidebarNav: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/orders", label: "Orders", icon: ClipboardList },
  { href: "/purchase-orders", label: "Purchase orders", icon: ShoppingCart },
  { href: "/assistant", label: "Assistant", icon: Bot },
  { href: "/stock", label: "Stock", icon: ArrowLeftRight },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
  { href: "/crm", label: "CRM", icon: Users },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/billing", label: "Billing", icon: Receipt },
  { href: "/settings", label: "Settings", icon: Settings },
];

export const bottomNavPrimary: NavItem[] = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/orders", label: "Orders", icon: ClipboardList },
  { href: "/purchase-orders", label: "Purchase orders", icon: ShoppingCart },
  { href: "/assistant", label: "Assistant", icon: Bot },
  { href: "/stock", label: "Stock", icon: ArrowLeftRight },
];

export const moreMenuNav: NavItem[] = [
  { href: "/assistant", label: "Assistant", icon: Bot },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
  { href: "/crm", label: "CRM", icon: Users },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/billing", label: "Billing", icon: Receipt },
  { href: "/settings", label: "Settings", icon: Settings },
];
