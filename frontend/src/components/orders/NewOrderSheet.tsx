"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Plus, Trash2, Search } from "lucide-react";
import {
  createOrder,
  getCustomers,
  getProducts,
  type CustomerInfo,
} from "@/lib/api";
import { getSession } from "@/lib/auth";
import type { Product } from "@/types";

type Line = { product: Product; qty: number };

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function NewOrderSheet({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [customers, setCustomers] = useState<CustomerInfo[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    Promise.all([getCustomers(), getProducts()])
      .then(([c, p]) => {
        setCustomers(c);
        setProducts(p);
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

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          !lines.some((l) => l.product.id === p.id) &&
          (p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [query, products, lines]);

  const total = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);

  if (!open) return null;

  function addProduct(p: Product) {
    setLines((cur) => [...cur, { product: p, qty: 1 }]);
    setQuery("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerId) return setError("Please choose a customer");
    if (lines.length === 0) return setError("Add at least one product");
    if (lines.some((l) => !(l.qty > 0)))
      return setError("Quantities must be greater than 0");
    setSaving(true);
    setError(null);
    try {
      await createOrder(
        Number(customerId),
        getSession()?.user.id ?? null,
        lines.map((l) => ({
          productId: Number(l.product.id),
          quantity: l.qty,
        })),
      );
      onCreated();
      onClose();
    } catch (err) {
      setError((err as Error).message);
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
        className="flex max-h-[90vh] w-full flex-col rounded-t-2xl bg-white shadow-xl md:max-w-xl md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="New order"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <h2 className="text-base font-semibold text-slate-900 md:text-lg">
            New order
          </h2>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form
          id="order-form"
          onSubmit={submit}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4 md:px-6 md:py-5"
        >
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">
              Customer
            </span>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="form-input"
            >
              <option value="">Select a customer…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="mb-1 block text-xs font-medium text-slate-600">
              Add products
            </span>
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or SKU…"
                className="form-input pl-9"
                type="search"
              />
            </div>
            {matches.length > 0 && (
              <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {matches.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => addProduct(p)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-slate-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-slate-900">
                          {p.name}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {p.sku} · {p.qty} in stock · {money.format(p.price)}
                        </span>
                      </span>
                      <Plus size={16} className="shrink-0 text-blue-600" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {query.trim() && matches.length === 0 && (
              <p className="mt-2 text-xs text-slate-500">
                No matching products.
              </p>
            )}
          </div>

          {lines.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {lines.map((l) => (
                <li
                  key={l.product.id}
                  className="flex items-center gap-3 px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {l.product.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {l.product.sku} · {money.format(l.product.price)} each
                    </p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={l.qty}
                    onChange={(e) =>
                      setLines((cur) =>
                        cur.map((x) =>
                          x.product.id === l.product.id
                            ? { ...x, qty: Number(e.target.value) }
                            : x,
                        ),
                      )
                    }
                    className="form-input w-20 text-right"
                    aria-label={`Quantity for ${l.product.name}`}
                  />
                  <p className="w-20 shrink-0 text-right text-sm font-semibold text-slate-900">
                    {money.format(l.product.price * l.qty)}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setLines((cur) =>
                        cur.filter((x) => x.product.id !== l.product.id),
                      )
                    }
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Remove ${l.product.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">
              {lines.length} product{lines.length === 1 ? "" : "s"}
            </span>
            <span className="font-semibold text-slate-900">
              Total {money.format(total)}
            </span>
          </div>

          <p className="text-xs text-slate-500">
            Creating an order does not touch stock. Open the order afterwards
            and confirm it to reserve the stock and create the pick task.
          </p>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>

        <div className="flex gap-3 border-t border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 md:flex-none"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="order-form"
            disabled={saving}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 md:flex-none"
          >
            {saving ? "Creating…" : "Create order"}
          </button>
        </div>
      </div>
    </div>
  );
}
