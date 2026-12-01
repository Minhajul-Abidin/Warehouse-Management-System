"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  PoStatusBadge,
  PurchaseOrderDetailSheet,
  PO_LABEL,
} from "@/components/purchase-orders/PurchaseOrderDetailSheet";
import { NewPurchaseOrderSheet } from "@/components/purchase-orders/NewPurchaseOrderSheet";
import { getPurchaseOrders, type PurchaseOrderInfo } from "@/lib/api";
import { canManage, useSession } from "@/lib/auth";

const FILTERS = [
  "ALL",
  "DRAFT",
  "ORDERED",
  "PARTIALLY_RECEIVED",
  "RECEIVED",
  "CANCELLED",
] as const;

export default function PurchaseOrdersPage() {
  const [pos, setPos] = useState<PurchaseOrderInfo[]>([]);
  const [selected, setSelected] = useState<PurchaseOrderInfo | null>(null);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");
  const [error, setError] = useState<string | null>(null);
  const { session } = useSession();
  const canCreate = canManage(session?.user.role);

  const load = useCallback(() => {
    return getPurchaseOrders()
      .then((list) => {
        setPos(list);
        setError(null);
        setSelected((cur) =>
          cur ? (list.find((x) => x.id === cur.id) ?? null) : null,
        );
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const shown = filter === "ALL" ? pos : pos.filter((p) => p.status === filter);

  return (
    <>
      <PageHeader
        title="Purchase orders"
        subtitle={`${pos.length} purchase orders`}
        actions={
          canCreate ? (
            <button
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus size={16} /> New purchase order
            </button>
          ) : undefined
        }
      />

      {error && (
        <p className="mb-4 text-sm text-red-600">
          Backend not reachable: {error}
        </p>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              filter === f
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {f === "ALL" ? "All" : PO_LABEL[f]}
          </button>
        ))}
      </div>

      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {shown.length === 0 && (
          <li className="px-4 py-8 text-center text-sm text-slate-500">
            No purchase orders here.
          </li>
        )}
        {shown.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => setSelected(p)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {p.poNumber}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {p.supplierName} · {p.orderDate} · {p.lines.length} item
                  {p.lines.length === 1 ? "" : "s"}
                </p>
              </div>
              <PoStatusBadge status={p.status} />
            </button>
          </li>
        ))}
      </ul>

      <PurchaseOrderDetailSheet
        key={selected ? `po-${selected.id}-${selected.status}` : "po-closed"}
        po={selected}
        onClose={() => setSelected(null)}
        onChanged={load}
      />

      <NewPurchaseOrderSheet
        key={creating ? "po-new" : "po-new-closed"}
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={load}
      />
    </>
  );
}
