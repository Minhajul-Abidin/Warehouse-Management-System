"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { PageSkeleton } from "@/components/reports/PageSkeleton";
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
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([getProducts(), getDashboard(), getMovements()])
      .then(([p, d, m]) => {
        if (cancelled) return;
        setProducts(p);
        setCounts(d.ordersByStatus);
        setMovements(m);
        setUpdatedAt(new Date().toLocaleTimeString("en-US"));
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.message);
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  }, []);

  const exportCsv = useCallback(() => {
    const rows: string[] = ["Section,Metric,Value"];
    for (const p of products) {
      rows.push(`Stock,"${p.sku} (${p.name})",${p.qty}`);
    }
    for (const [status, count] of Object.entries(counts)) {
      rows.push(`Orders,"${status}",${count}`);
    }
    for (const m of movements) {
      rows.push(`Movement,"${m.date} · ${m.productName} · ${m.type}",${m.qty}`);
    }
    const blob = new Blob([rows.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wms-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [products, counts, movements]);

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle={
          updatedAt
            ? `Live from the warehouse database · updated ${updatedAt}`
            : "Live from the warehouse database"
        }
        actions={
          <>
            <button
              type="button"
              onClick={exportCsv}
              disabled={loading || products.length === 0}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download size={15} /> Export CSV
            </button>
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              {loading ? "Refreshing…" : "Refresh"}
            </button>
          </>
        }
      />

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">
            Could not load reports
          </p>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
          >
            <RefreshCw size={13} /> Try again
          </button>
        </div>
      ) : loading ? (
        <PageSkeleton />
      ) : (
        <>
          <FinanceSection refreshKey={refreshKey} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <StockByProductChart products={products} />
            <OrdersByStatusChart counts={counts} />
            <TopProducts movements={movements} />
          </div>
        </>
      )}
    </>
  );
}
