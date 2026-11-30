import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { OrderSummary } from "@/lib/api";
import { OrderStatusBadge } from "@/components/ui/OrderStatusBadge";

export function RecentOrders({ orders }: { orders: OrderSummary[] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 md:px-5 md:py-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 md:text-base">
            Recent Orders
          </h2>
          <p className="text-xs text-slate-500">Latest activity</p>
        </div>
        <Link
          href="/orders"
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 md:text-sm"
        >
          View all <ArrowRight size={14} />
        </Link>
      </header>

      {orders.length === 0 ? (
        <p className="px-4 py-6 text-sm text-slate-500 md:px-5">No orders yet.</p>
      ) : (
        <>
          {/* Mobile: card list */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {orders.map((o) => (
              <li key={o.id} className="px-4 py-3">
                <p className="truncate text-sm font-medium text-slate-900">
                  {o.customerName}
                </p>
                <p className="text-xs text-slate-500">
                  {o.orderNumber} · {o.itemCount} items · {o.orderDate}
                </p>
                <div className="mt-2">
                  <OrderStatusBadge status={o.status} />
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Items</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {o.orderNumber}
                    </td>
                    <td className="px-5 py-3 text-slate-700">{o.customerName}</td>
                    <td className="px-5 py-3 text-slate-700">{o.itemCount}</td>
                    <td className="px-5 py-3 text-slate-500">{o.orderDate}</td>
                    <td className="px-5 py-3">
                      <OrderStatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
