"use client";

import { useEffect, useState } from "react";
import { X, Package, MapPin, Truck } from "lucide-react";
import {
  cancelOrder,
  completePick,
  confirmOrder,
  dispatchOrder,
  packOrder,
  type OrderDetail,
} from "@/lib/api";
import { canManage, useSession } from "@/lib/auth";
import { OrderStatusBadge } from "@/components/ui/OrderStatusBadge";

type Action = "confirm" | "cancel" | "pick" | "pack" | "dispatch";

export function OrderDetailSheet({
  order,
  onClose,
  onChanged,
}: {
  order: OrderDetail | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState<Action | null>(null);
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [packages, setPackages] = useState("1");
  const [carrier, setCarrier] = useState("");
  const [tracking, setTracking] = useState("");
  const { session } = useSession();
  const manager = canManage(session?.user.role);
  const userId = session?.user.id ?? null;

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

  const pickTaskId =
    (order as OrderDetail & { pickTaskId?: number | null }).pickTaskId ?? null;
  const canConfirm = manager && order.status === "NEW";
  const canCancel =
    manager && (order.status === "NEW" || order.status === "CONFIRMED");
  const canPick = order.status === "CONFIRMED" && pickTaskId !== null;
  const canPack = order.status === "PICKED";
  const canDispatch = order.status === "PACKED";

  async function run(kind: Action) {
    if (!order) return;
    setBusy(kind);
    setError(null);
    try {
      if (kind === "confirm") await confirmOrder(order.id);
      else if (kind === "cancel") await cancelOrder(order.id);
      else if (kind === "pick")
        await completePick(pickTaskId as number, userId);
      else if (kind === "pack") {
        const n = Number(packages);
        if (!Number.isInteger(n) || n < 1)
          throw new Error("Enter at least 1 package");
        await packOrder(order.id, n, userId);
      } else {
        if (!carrier.trim()) throw new Error("Enter the carrier");
        await dispatchOrder(order.id, carrier.trim(), tracking.trim(), userId);
      }
      setArmed(false);
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const primary =
    "flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 md:flex-none";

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

        <div className="flex-1 overflow-y-auto">
          <div className="border-b border-slate-100 px-4 py-4 md:px-6">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Status
            </p>
            <div className="mt-1">
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Flow: New → Confirmed → Picked → Packed → Dispatched
            </p>
          </div>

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

          {canPick && (
            <p className="mx-4 mb-4 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800 md:mx-6">
              Completing the pick takes the goods out of the bins listed above
              and reduces stock.
            </p>
          )}

          {canPack && (
            <div className="mx-4 mb-4 rounded-lg border border-slate-200 p-3 md:mx-6">
              <label
                className="text-sm font-medium text-slate-900"
                htmlFor="pkg"
              >
                Number of packages
              </label>
              <input
                id="pkg"
                type="number"
                min={1}
                value={packages}
                onChange={(e) => setPackages(e.target.value)}
                className="form-input mt-1 w-full"
              />
            </div>
          )}

          {canDispatch && (
            <div className="mx-4 mb-4 space-y-3 rounded-lg border border-slate-200 p-3 md:mx-6">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Truck size={16} className="text-slate-500" />
                Hand over to carrier
              </h3>
              <input
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="Carrier (e.g. DHL)"
                className="form-input w-full"
              />
              <input
                value={tracking}
                onChange={(e) => setTracking(e.target.value)}
                placeholder="Tracking number (optional)"
                className="form-input w-full"
              />
            </div>
          )}

          {error && (
            <p className="px-4 pb-4 text-sm text-red-600 md:px-6">{error}</p>
          )}
        </div>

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
              {busy === "cancel"
                ? "Cancelling…"
                : armed
                  ? "Click again to cancel"
                  : "Cancel order"}
            </button>
          )}
          {canConfirm && (
            <button
              onClick={() => run("confirm")}
              disabled={busy !== null}
              className={primary}
            >
              {busy === "confirm" ? "Confirming…" : "Confirm order"}
            </button>
          )}
          {canPick && (
            <button
              onClick={() => run("pick")}
              disabled={busy !== null}
              className={primary}
            >
              {busy === "pick" ? "Picking…" : "Complete pick"}
            </button>
          )}
          {canPack && (
            <button
              onClick={() => run("pack")}
              disabled={busy !== null}
              className={primary}
            >
              {busy === "pack" ? "Saving…" : "Mark as packed"}
            </button>
          )}
          {canDispatch && (
            <button
              onClick={() => run("dispatch")}
              disabled={busy !== null}
              className={primary}
            >
              {busy === "dispatch" ? "Dispatching…" : "Dispatch order"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
