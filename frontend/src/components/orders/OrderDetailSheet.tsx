"use client";

import { useEffect, useState } from "react";
import { X, Package, MapPin } from "lucide-react";
import { cancelOrder, confirmOrder, type OrderDetail } from "@/lib/api";
import { canManage, useSession } from "@/lib/auth";
import { OrderStatusBadge } from "@/components/ui/OrderStatusBadge";

export function OrderDetailSheet({
  order,
  onClose,
  onChanged,
}: {
  order: OrderDetail | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState<"confirm" | "cancel" | null>(null);
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const orderId = order?.id;
  const { session } = useSession();
  const manager = canManage(session?.user.role);

  useEffect(() => {
    setBusy(null);
    setArmed(false);
    setError(null);
  }, [orderId]);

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

  const canConfirm = manager && order.status === "NEW";
  const canCancel = manager && (order.status === "NEW" || order.status === "CONFIRMED");

  async function run(kind: "confirm" | "cancel") {
    if (!order) return;
    setBusy(kind);
    setError(null);
    try {
      await (kind === "confirm" ? confirmOrder(order.id) : cancelOrder(order.id));
      setArmed(false);
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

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
        aria-label={`Order ${order.orderNumber}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-slate-900 md:text-lg">
              {order.orderNumber}
            </h2>
            <p className="text-xs text-slate-500">
              {order.customerName} · {order.orderDate}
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
          <div className="border-b border-slate-100 px-4 py-4 md:px-6">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Status
            </p>
            <div className="mt-1">
              <OrderStatusBadge status={order.status} />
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
                      {line.productName}
                    </p>
                    <p className="text-xs text-slate-500">{line.sku}</p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-slate-900">
                    {line.orderedQty}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* Pick list */}
          {order.pickLines.length > 0 && (
            <div className="px-4 pb-4 md:px-6">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <MapPin size={16} className="text-slate-500" />
                Pick list
              </h3>
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {order.pickLines.map((pl) => (
                  <li
                    key={pl.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {pl.sku}
                      </p>
                      <p className="text-xs text-slate-500">Bin {pl.binCode}</p>
                    </div>
                    <p className="shrink-0 text-sm text-slate-700">
                      <span className="font-semibold text-slate-900">
                        {pl.pickedQty}
                      </span>{" "}
                      / {pl.requestedQty} picked
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && <p className="px-4 pb-4 text-sm text-red-600 md:px-6">{error}</p>}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap gap-3 border-t border-slate-200 px-4 py-3 md:justify-end md:px-6 md:py-4">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 md:flex-none"
          >
            Close
          </button>
          {canCancel && (
            <button
              onClick={() => (armed ? run("cancel") : setArmed(true))}
              disabled={busy !== null}
              className="flex-1 rounded-lg border border-red-300 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60 md:flex-none"
            >
              {busy === "cancel" ? "Cancelling…" : armed ? "Click again to cancel" : "Cancel order"}
            </button>
          )}
          {canConfirm && (
            <button
              onClick={() => run("confirm")}
              disabled={busy !== null}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 md:flex-none"
            >
              {busy === "confirm" ? "Confirming…" : "Confirm order"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
