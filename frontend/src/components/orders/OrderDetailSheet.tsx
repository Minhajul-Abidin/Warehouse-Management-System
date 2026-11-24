"use client";

import { useEffect } from "react";
import { X, Package } from "lucide-react";
import type { Order } from "@/types";
import { StatusBadge } from "@/components/ui/StatusBadge";

export function OrderDetailSheet({
  order,
  onClose,
}: {
  order: Order | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!order) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [order, onClose]);

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full flex-col rounded-t-2xl bg-white shadow-xl md:max-w-lg md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${order.id}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-slate-900 md:text-lg">
              {order.id}
            </h2>
            <p className="text-xs text-slate-500">
              {order.customer} · {order.createdAt}
            </p>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {/* Summary */}
          <div className="border-b border-slate-100 px-4 py-4 md:px-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Status
                </p>
                <div className="mt-1">
                  <StatusBadge status={order.status} />
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Total
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  ${order.total.toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {/* Lines */}
          <div className="px-4 py-4 md:px-6">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Package size={16} className="text-slate-500" />
              Items ({order.lines.length})
            </h3>
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {order.lines.map((line) => (
                <li
                  key={line.productId}
                  className="flex items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {line.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {line.sku} · {line.qty} × ${line.price.toFixed(2)}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-slate-900">
                    ${(line.qty * line.price).toFixed(2)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <button
            onClick={onClose}
            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 md:w-auto md:float-right"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
