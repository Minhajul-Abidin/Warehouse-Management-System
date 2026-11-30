"use client";

import { useEffect, useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import type { Order, OrderStatus } from "@/types";

type DraftLine = { name: string; sku: string; qty: number; price: number };

const statusOptions: OrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

function nextOrderId() {
  return `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function OrderFormSheet({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (o: Order) => void;
}) {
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

  return <FormSheet onClose={onClose} onSubmit={onSubmit} />;
}

function FormSheet({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (o: Order) => void;
}) {
  // Fresh state on every mount — sheet only renders when open
  const [customer, setCustomer] = useState("");
  const [orderId] = useState(() => nextOrderId());
  const [status, setStatus] = useState<OrderStatus>("pending");
  const [lines, setLines] = useState<DraftLine[]>([
    { name: "", sku: "", qty: 1, price: 0 },
  ]);

  const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);
  const valid =
    customer.trim().length > 0 &&
    lines.every((l) => l.name.trim().length > 0 && l.qty > 0);

  const updateLine = (i: number, patch: Partial<DraftLine>) =>
    setLines((prev) =>
      prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)),
    );

  const addLine = () =>
    setLines((prev) => [...prev, { name: "", sku: "", qty: 1, price: 0 }]);

  const removeLine = (i: number) =>
    setLines((prev) =>
      prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev,
    );

  const submit = () => {
    if (!valid) return;
    const order: Order = {
      id: orderId,
      customer: customer.trim(),
      status,
      items: itemCount,
      total: Number(total.toFixed(2)),
      createdAt: new Date().toISOString().slice(0, 10),
      lines: lines.map((l) => ({
        productId: l.sku || l.name,
        name: l.name.trim(),
        sku: l.sku.trim() || "—",
        qty: l.qty,
        price: l.price,
      })),
    };
    onSubmit(order);
    onClose();
  };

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
        aria-label="Add order"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <h2 className="text-base font-semibold text-slate-900 md:text-lg">
            Add order
          </h2>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Customer">
              <input
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                className="form-input"
                placeholder="Acme Retail"
                autoFocus
              />
            </Field>
            <Field label="Order ID">
              <input
                value={orderId}
                readOnly
                className="form-input bg-slate-50 text-slate-500"
              />
            </Field>
          </div>

          <Field label="Status">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              className="form-input capitalize"
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </Field>

          {/* Line items */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">
                Items ({lines.length})
              </span>
              <button
                type="button"
                onClick={addLine}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50"
              >
                <Plus size={13} /> Add item
              </button>
            </div>

            <div className="space-y-2">
              {lines.map((line, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      value={line.name}
                      onChange={(e) => updateLine(i, { name: e.target.value })}
                      placeholder="Product name"
                      className="form-input flex-1"
                    />
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLine(i)}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                        aria-label="Remove line"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <input
                      value={line.sku}
                      onChange={(e) => updateLine(i, { sku: e.target.value })}
                      placeholder="SKU"
                      className="form-input text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={line.qty}
                      onChange={(e) =>
                        updateLine(i, {
                          qty: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      placeholder="Qty"
                      className="form-input text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={line.price}
                      onChange={(e) =>
                        updateLine(i, {
                          price: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      placeholder="Price"
                      className="form-input text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Total items</span>
              <span className="font-medium text-slate-900">{itemCount}</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-sm text-slate-600">Total</span>
              <span className="text-lg font-bold text-slate-900">
                ${total.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 md:flex-none"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!valid}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300 md:flex-none"
          >
            Add order
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}
