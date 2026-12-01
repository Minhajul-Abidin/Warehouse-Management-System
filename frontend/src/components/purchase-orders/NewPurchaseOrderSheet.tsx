"use client";

import { useEffect, useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import {
  createPurchaseOrder,
  getProductOptions,
  getSuppliers,
  type ProductOption,
  type SupplierInfo,
} from "@/lib/api";
import { getSession } from "@/lib/auth";

type Line = { productId: number; qty: string };

export function NewPurchaseOrderSheet({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [suppliers, setSuppliers] = useState<SupplierInfo[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [expected, setExpected] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [pick, setPick] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;

    Promise.all([getSuppliers(), getProductOptions()])
      .then(([s, p]) => {
        setSuppliers(s);
        setProducts(p.filter((x) => x.active));
      })
      .catch((e: Error) => setError(e.message));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const byId = new Map(products.map((p) => [p.id, p]));
  const available = products.filter(
    (p) => !lines.some((l) => l.productId === p.id),
  );

  function addLine() {
    if (!pick) return;
    setLines((ls) => [...ls, { productId: Number(pick), qty: "1" }]);
    setPick("");
  }

  async function save() {
    setError(null);
    if (!supplierId) return setError("Choose a supplier");
    if (lines.length === 0) return setError("Add at least one product");
    const payload = lines.map((l) => ({
      productId: l.productId,
      quantity: Number(l.qty),
    }));
    if (payload.some((l) => !(l.quantity > 0)))
      return setError("Every quantity must be above zero");
    setSaving(true);
    try {
      await createPurchaseOrder(
        Number(supplierId),
        expected || null,
        getSession()?.user.id ?? null,
        payload,
      );
      onCreated();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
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
        aria-label="New purchase order"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <h2 className="text-base font-semibold text-slate-900 md:text-lg">
            New purchase order
          </h2>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 md:px-6">
          <label className="block text-sm font-medium text-slate-900">
            Supplier
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="form-input mt-1 w-full"
            >
              <option value="">Choose a supplier…</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-slate-900">
            Expected delivery (optional)
            <input
              type="date"
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              className="form-input mt-1 w-full"
            />
          </label>

          <div>
            <p className="mb-1 text-sm font-medium text-slate-900">Products</p>
            <div className="flex gap-2">
              <select
                value={pick}
                onChange={(e) => setPick(e.target.value)}
                className="form-input min-w-0 flex-1"
              >
                <option value="">Choose a product…</option>
                {available.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} · {p.name}
                  </option>
                ))}
              </select>
              <button
                onClick={addLine}
                disabled={!pick}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 text-sm font-medium text-white disabled:opacity-50"
              >
                <Plus size={14} /> Add
              </button>
            </div>

            {lines.length > 0 && (
              <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {lines.map((l) => (
                  <li
                    key={l.productId}
                    className="flex items-center gap-3 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {byId.get(l.productId)?.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {byId.get(l.productId)?.sku}
                      </p>
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={l.qty}
                      onChange={(e) =>
                        setLines((ls) =>
                          ls.map((x) =>
                            x.productId === l.productId
                              ? { ...x, qty: e.target.value }
                              : x,
                          ),
                        )
                      }
                      className="form-input w-24"
                      aria-label="Quantity"
                    />
                    <button
                      onClick={() =>
                        setLines((ls) =>
                          ls.filter((x) => x.productId !== l.productId),
                        )
                      }
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                      aria-label="Remove"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <div className="flex gap-3 border-t border-slate-200 px-4 py-3 md:justify-end md:px-6 md:py-4">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 md:flex-none"
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 md:flex-none"
          >
            {saving ? "Saving…" : "Create draft"}
          </button>
        </div>
      </div>
    </div>
  );
}
