"use client";

import { useEffect, useState } from "react";
import { Package, AlertTriangle, ClipboardList, Truck } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { RecentOrders } from "@/components/dashboard/RecentOrders";
import { LowStockAlerts } from "@/components/dashboard/LowStockAlerts";
import { StockMovements } from "@/components/dashboard/StockMovements";
import {
  getDashboard,
  getMovements,
  getRecentOrders,
  type Dashboard,
  type OrderSummary,
} from "@/lib/api";
import type { StockMovement } from "@/types";

export default function Home() {
  const [dash, setDash] = useState<Dashboard | null>(null);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getDashboard(), getRecentOrders(), getMovements()])
      .then(([d, o, m]) => {
        setDash(d);
        setOrders(o);
        setMovements(m.slice(0, 6));
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const byStatus: Record<string, number> = dash?.ordersByStatus ?? {};
  const openOrders =
    (byStatus.NEW ?? 0) +
    (byStatus.CONFIRMED ?? 0) +
    (byStatus.PICKED ?? 0) +
    (byStatus.PACKED ?? 0);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Overview of your warehouse" />

      {error && (
        <p className="mb-4 text-sm text-red-600">Backend not reachable: {error}</p>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <StatCard
          label="Products"
          value={dash?.activeProducts ?? 0}
          hint="active SKUs"
          icon={Package}
          tone="blue"
        />
        <StatCard
          label="Low Stock"
          value={dash?.lowStock.length ?? 0}
          hint="at or below reorder level"
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          label="Open Orders"
          value={openOrders}
          hint="new to packed"
          icon={ClipboardList}
          tone="red"
        />
        <StatCard
          label="Dispatched"
          value={byStatus.DISPATCHED ?? 0}
          hint="sent to customers"
          icon={Truck}
          tone="emerald"
        />
      </div>

      {/* Panels */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:mt-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentOrders orders={orders} />
        </div>
        <div className="space-y-4">
          <LowStockAlerts items={dash?.lowStock ?? []} />
          <StockMovements movements={movements} />
        </div>
      </div>
    </>
  );
}
