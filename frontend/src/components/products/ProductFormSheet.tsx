"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import type { Product } from "@/types";

type Props = {
  open: boolean;
  onClose: () => void;
  initial?: Product | null;
};

export function ProductFormSheet({ open, onClose, initial }: Props) {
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

  const isEdit = Boolean(initial);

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

        {/* Body */}
        <form
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4 md:px-6 md:py-5"
          onSubmit={(e) => {
            e.preventDefault();
            // TODO: wire to state / API
            onClose();
          }}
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
                defaultValue={initial?.category}
                className="form-input"
                placeholder="Hardware"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Quantity">
              <input
                name="qty"
                type="number"
                min={0}
                defaultValue={initial?.qty ?? 0}
                required
                className="form-input"
              />
            </Field>
            <Field label="Price ($)">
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
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Reorder level">
              <input
                name="reorderLevel"
                type="number"
                min={0}
                defaultValue={initial?.reorderLevel ?? 0}
                className="form-input"
              />
            </Field>
            <Field label="Location">
              <input
                name="location"
                defaultValue={initial?.location}
                className="form-input"
                placeholder="A-01-03"
              />
            </Field>
          </div>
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
            form=""
            onClick={onClose}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 md:flex-none"
          >
            {isEdit ? "Save changes" : "Add product"}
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
