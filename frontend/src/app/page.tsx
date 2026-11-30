import { Package, AlertTriangle, ClipboardList, Truck } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { RecentOrders } from "@/components/dashboard/RecentOrders";
import { LowStockAlerts } from "@/components/dashboard/LowStockAlerts";
import { StockMovements } from "@/components/dashboard/StockMovements";
import { products, orders } from "@/data/mock";

export default function Home() {
  const lowCount = products.filter(
    (p) => p.status === "low-stock" || p.status === "out-of-stock",
  ).length;
  const openOrders = orders.filter(
    (o) => o.status === "pending" || o.status === "processing",
  ).length;
  const shippedToday = orders.filter((o) => o.status === "shipped").length;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Overview of your warehouse" />

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <StatCard
          label="Products"
          value={products.length}
          hint="total SKUs"
          icon={Package}
          tone="blue"
        />
        <StatCard
          label="Low Stock"
          value={lowCount}
          hint="need reorder"
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          label="Open Orders"
          value={openOrders}
          hint="pending + processing"
          icon={ClipboardList}
          tone="red"
        />
        <StatCard
          label="Shipped"
          value={shippedToday}
          hint="in transit"
          icon={Truck}
          tone="emerald"
        />
      </div>

      {/* Panels */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:mt-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentOrders />
        </div>
        <div className="space-y-4">
          <LowStockAlerts />
          <StockMovements />
        </div>
      </div>
    </>
  );
}
