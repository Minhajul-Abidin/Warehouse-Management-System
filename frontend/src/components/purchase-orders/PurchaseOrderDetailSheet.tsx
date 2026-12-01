"use client";

import { useEffect, useState } from "react";
import { X, Package } from "lucide-react";
import {
  cancelPurchaseOrder,
  getBins,
  placePurchaseOrder,
  receivePurchaseOrder,
  type BinInfo,
  type PurchaseOrderInfo,
} from "@/lib/api";
import { canManage, useSession } from "@/lib/auth";

export const PO_LABEL: Record<string, string> = {
  DRAFT: "Draft",
  ORDERED: "Ordered",
  PARTIALLY_RECEIVED: "Partly received",
  RECEIVED: "Received",
  CANCELLED: "Cancelled",
};
const PO_COLOR: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  ORDERED: "bg-blue-100 text-blue-700",
  PARTIALLY_RECEIVED: "bg-amber-100 text-amber-800",
  RECEIVED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};
export function PoStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${PO_COLOR[status] ?? PO_COLOR.DRAFT}`}
    >
      {PO_LABEL[status] ?? status}
    </span>
  );
}

type Row = { accepted: string; rejected: string; binId: string };

export function PurchaseOrderDetailSheet({
  po,
  onClose,
  onChanged,
}: {
  po: PurchaseOrderInfo | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { session } = useSession();
  const manager = canManage(session?.user.role);
  const userId = session?.user.id ?? null;
  const [bins, setBins] = useState<BinInfo[]>([]);
  const [rows, setRows] = useState<Record<number, Row>>(() => {
    if (!po) return {};
    const init: Record<number, Row> = {};
    for (const l of po.lines) {
      init[l.productId] = {
        accepted: String(l.outstandingQty),
        rejected: "0",
        binId: "",
      };
    }
    return init;
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const poId = po?.id;

  useEffect(() => {
    if (!poId) return;
    getBins()
      .then(setBins)
      .catch(() => setBins([]));
  }, [poId]);

  useEffect(() => {
    if (!po) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [po, onClose]);

  if (!po) return null;

  const canPlace = manager && po.status === "DRAFT";
  const canCancel =
    manager && (po.status === "DRAFT" || po.status === "ORDERED");
  const canReceive =
    po.status === "ORDERED" || po.status === "PARTIALLY_RECEIVED";

  const setRow = (productId: number, patch: Partial<Row>) =>
    setRows((r) => ({ ...r, [productId]: { ...r[productId], ...patch } }));

  async function run(kind: "place" | "cancel" | "receive") {
    if (!po) return;
    setBusy(kind);
    setError(null);
    try {
      if (kind === "place") await placePurchaseOrder(po.id);
      else if (kind === "cancel") await cancelPurchaseOrder(po.id);
      else {
        const lines = po.lines
          .map((l) => {
            const r = rows[l.productId];
            return {
              productId: l.productId,
              binId: r?.binId ? Number(r.binId) : null,
              acceptedQty: Number(r?.accepted || 0),
              rejectedQty: Number(r?.rejected || 0),
              sku: l.sku,
            };
          })
          .filter((l) => l.acceptedQty > 0 || l.rejectedQty > 0);
        if (lines.length === 0)
          throw new Error("Enter a quantity for at least one line");
        const missing = lines.find(
          (l) => l.acceptedQty > 0 && l.binId === null,
        );
        if (missing) throw new Error(`Choose a bin for ${missing.sku}`);
        await receivePurchaseOrder(
          po.id,
          userId,
          lines.map((l) => ({
            productId: l.productId,
            binId: l.binId,
            acceptedQty: l.acceptedQty,
            rejectedQty: l.rejectedQty,
          })),
        );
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
        className="flex max-h-[90vh] w-full flex-col rounded-t-2xl bg-white shadow-xl md:max-w-2xl md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Purchase order ${po.poNumber}`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-slate-900 md:text-lg">
              {po.poNumber}
            </h2>
            <p className="text-xs text-slate-500">
              {po.supplierName} · ordered {po.orderDate}
              {po.expectedDate ? ` · expected ${po.expectedDate}` : ""}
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

        <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6">
          <div className="mb-4">
            <PoStatusBadge status={po.status} />
            <p className="mt-2 text-xs text-slate-500">
              Flow: Draft → Ordered → Received
            </p>
          </div>

          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Package size={16} className="text-slate-500" />
            Items ({po.lines.length})
          </h3>

          <ul className="space-y-3">
            {po.lines.map((l) => {
              const r = rows[l.productId];
              return (
                <li
                  key={l.id}
                  className="rounded-lg border border-slate-200 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {l.productName}
                      </p>
                      <p className="text-xs text-slate-500">{l.sku}</p>
                    </div>
                    <p className="shrink-0 text-right text-xs text-slate-600">
                      Ordered{" "}
                      <span className="font-semibold text-slate-900">
                        {l.orderedQty}
                      </span>
                      <br />
                      Received{" "}
                      <span className="font-semibold text-slate-900">
                        {l.receivedQty}
                      </span>
                    </p>
                  </div>
                  {canReceive && l.outstandingQty > 0 && r && (
                    <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
                      <label className="text-xs text-slate-600">
                        Accepted
                        <input
                          type="number"
                          min={0}
                          max={l.outstandingQty}
                          value={r.accepted}
                          onChange={(e) =>
                            setRow(l.productId, { accepted: e.target.value })
                          }
                          className="form-input mt-1 w-full"
                        />
                      </label>
                      <label className="text-xs text-slate-600">
                        Rejected
                        <input
                          type="number"
                          min={0}
                          value={r.rejected}
                          onChange={(e) =>
                            setRow(l.productId, { rejected: e.target.value })
                          }
                          className="form-input mt-1 w-full"
                        />
                      </label>
                      <label className="col-span-2 text-xs text-slate-600">
                        Put away in bin
                        <select
                          value={r.binId}
                          onChange={(e) =>
                            setRow(l.productId, { binId: e.target.value })
                          }
                          className="form-input mt-1 w-full"
                        >
                          <option value="">Choose a bin…</option>
                          {bins.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.code} ({b.zoneName})
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {canReceive && (
            <p className="mt-4 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800">
              Receiving adds the accepted quantity to stock in the chosen bin.
              Rejected goods are recorded but not added. You can receive in
              several deliveries.
            </p>
          )}
          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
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
                  : "Cancel PO"}
            </button>
          )}
          {canPlace && (
            <button
              onClick={() => run("place")}
              disabled={busy !== null}
              className={primary}
            >
              {busy === "place" ? "Placing…" : "Place order"}
            </button>
          )}
          {canReceive && (
            <button
              onClick={() => run("receive")}
              disabled={busy !== null}
              className={primary}
            >
              {busy === "receive" ? "Receiving…" : "Receive goods"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
