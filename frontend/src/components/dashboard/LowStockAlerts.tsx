import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { products } from "@/data/mock";

export function LowStockAlerts() {
  const low = products.filter(
    (p) => p.status === "low-stock" || p.status === "out-of-stock",
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 md:px-5 md:py-4">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-amber-50 text-amber-600">
            <AlertTriangle size={16} />
          </span>
          <h2 className="text-sm font-semibold text-slate-900 md:text-base">
            Low Stock
          </h2>
        </div>
        <Link
          href="/products"
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 md:text-sm"
        >
          Manage <ArrowRight size={14} />
        </Link>
      </header>

      {low.length === 0 ? (
        <p className="px-4 py-6 text-sm text-slate-500 md:px-5">
          All products are well-stocked. ✅
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {low.map((p) => (
            <li
              key={p.id}
              className="flex items-start justify-between gap-3 px-4 py-3 md:px-5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">
                  {p.name}
                </p>
                <p className="text-xs text-slate-500">
                  {p.sku} · {p.location}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p
                  className={`text-sm font-semibold ${
                    p.qty === 0 ? "text-red-600" : "text-amber-600"
                  }`}
                >
                  {p.qty} left
                </p>
                <p className="text-xs text-slate-500">
                  reorder at {p.reorderLevel}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
