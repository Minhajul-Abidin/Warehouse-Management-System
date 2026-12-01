"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  adjustStock,
  createProduct,
  getBins,
  updateProduct,
  type BinInfo,
} from "@/lib/api";
import { useSession } from "@/lib/auth";
import type { Product } from "@/types";

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initial?: Product | null;
};

function friendly(message: string): string {
  return message.includes("(403)")
    ? "Your role is not allowed to change products."
    : message;
}

export function ProductFormSheet({ open, onClose, onSaved, initial }: Props) {
  const { session } = useSession();
  const [bins, setBins] = useState<BinInfo[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = Boolean(initial);

  // Bins are only needed to place the opening stock of a NEW product
  useEffect(() => {
    if (!open || isEdit) return;
    getBins()
      .then(setBins)
      .catch(() => setBins([]));
  }, [open, isEdit]);

  // Lock body scroll while open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const input = {
      sku: String(data.get("sku") ?? "").trim(),
      name: String(data.get("name") ?? "").trim(),
      category: String(data.get("category") ?? "").trim() || null,
      price: Number(data.get("price") ?? 0),
      costPrice: Number(data.get("costPrice") ?? 0),
      reorderLevel: Number(data.get("reorderLevel") ?? 0),
      unit: initial?.unit ?? "PCS",
      active: initial?.active ?? true,
    };
    setSaving(true);
    setError(null);
    try {
      if (initial) {
        await updateProduct(Number(initial.id), input);
      } else {
        const created = await createProduct(input);
        const qty = Number(data.get("qty") ?? 0);
        const bin = Number(data.get("bin") ?? 0);
        if (qty > 0 && bin > 0) {
          await adjustStock(created.id, bin, qty, session?.user.id ?? null);
        }
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(friendly((err as Error).message));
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
        aria-label={isEdit ? "Edit product" : "Add product"}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <h2 className="text-base font-semibold text-slate-900 md:text-lg">
            {isEdit ? "Edit product" : "Add product"}
          </h2>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body (key resets the fields when switching between products) */}
        <form
          id="product-form"
          key={initial?.id ?? "new"}
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4 md:px-6 md:py-5"
          onSubmit={submit}
        >
          <Field label="Product name">
            <input
              name="name"
              defaultValue={initial?.name}
              required
              className="form-input"
              placeholder="e.g. Wireless Scanner X1"
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="SKU">
              <input
                name="sku"
                defaultValue={initial?.sku}
                required
                className="form-input"
                placeholder="SCN-X1-001"
              />
            </Field>
            <Field label="Category">
              <input
                name="category"
                defaultValue={
                  initial?.category === "Uncategorised" ? "" : initial?.category
                }
                className="form-input"
                placeholder="Hardware"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Selling price ($)">
              <input
                name="price"
                type="number"
                step="0.01"
                min={0}
                defaultValue={initial?.price ?? 0}
                required
                className="form-input"
              />
            </Field>
            <Field label="Cost price ($)">
              <input
                name="costPrice"
                type="number"
                step="0.01"
                min={0}
                defaultValue={initial?.costPrice ?? 0}
                required
                className="form-input"
              />
            </Field>
          </div>

          <Field label="Reorder level">
            <input
              name="reorderLevel"
              type="number"
              min={0}
              defaultValue={initial?.reorderLevel ?? 0}
              className="form-input"
            />
          </Field>

          {isEdit ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Current stock: {initial?.qty ?? 0} ({initial?.location ?? "-"}).
              To change quantities, record a stock count on the Stock page.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Opening quantity">
                <input
                  name="qty"
                  type="number"
                  min={0}
                  defaultValue={0}
                  className="form-input"
                />
              </Field>
              <Field label="Bin">
                <select name="bin" className="form-input" defaultValue="">
                  <option value="">No stock yet</option>
                  {bins.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} ({b.zoneName})
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>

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
            type="submit"
            form="product-form"
            disabled={saving}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 md:flex-none"
          >
            {saving ? "Saving…" : isEdit ? "Save changes" : "Add product"}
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
