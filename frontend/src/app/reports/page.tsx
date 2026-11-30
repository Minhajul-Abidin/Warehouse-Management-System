"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { FinanceSection } from "@/components/reports/FinanceSection";
import { StockByProductChart } from "@/components/reports/StockByProductChart";
import { OrdersByStatusChart } from "@/components/reports/OrdersByStatusChart";
import { TopProducts } from "@/components/reports/TopProducts";
import { getDashboard, getMovements, getProducts } from "@/lib/api";
import type { Product, StockMovement } from "@/types";

export default function ReportsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getProducts(), getDashboard(), getMovements()])
      .then(([p, d, m]) => {
        setProducts(p);
        setCounts(d.ordersByStatus);
        setMovements(m);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <>
      <PageHeader title="Reports" subtitle="Live from the warehouse database" />

      {error && (
        <p className="mb-4 text-sm text-red-600">Backend not reachable: {error}</p>
      )}

      <FinanceSection />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <StockByProductChart products={products} />
        <OrdersByStatusChart counts={counts} />
        <TopProducts movements={movements} />
      </div>
    </>
  );
}
