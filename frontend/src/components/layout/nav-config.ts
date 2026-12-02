import type { LucideIcon } from "lucide-react";
import { canManage, type Role } from "@/lib/auth";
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
  /** Only managers and admins see this page. */
  managerOnly?: boolean;
};

export const sidebarNav: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/orders", label: "Orders", icon: ClipboardList },
  { href: "/purchase-orders", label: "Purchase orders", icon: ShoppingCart },
  { href: "/assistant", label: "Assistant", icon: Bot },
  { href: "/stock", label: "Stock", icon: ArrowLeftRight },
  { href: "/suppliers", label: "Suppliers", icon: Truck, managerOnly: true },
  { href: "/crm", label: "CRM", icon: Users, managerOnly: true },
  { href: "/reports", label: "Reports", icon: BarChart3, managerOnly: true },
  { href: "/billing", label: "Billing", icon: Receipt, managerOnly: true },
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
  { href: "/suppliers", label: "Suppliers", icon: Truck, managerOnly: true },
  { href: "/crm", label: "CRM", icon: Users, managerOnly: true },
  { href: "/reports", label: "Reports", icon: BarChart3, managerOnly: true },
  { href: "/billing", label: "Billing", icon: Receipt, managerOnly: true },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** The items a role may see. Operators do not get the manager-only pages. */
export function navForRole(items: NavItem[], role?: Role): NavItem[] {
  return items.filter((i) => !i.managerOnly || canManage(role));
}

/** False when the page is manager-only and the role is not a manager or admin. */
export function isPageAllowed(pathname: string, role?: Role): boolean {
  const item = sidebarNav.find(
    (i) =>
      i.href !== "/" && (pathname === i.href || pathname.startsWith(i.href + "/")),
  );
  return !item?.managerOnly || canManage(role);
}
