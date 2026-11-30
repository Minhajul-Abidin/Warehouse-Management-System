"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { products } from "@/data/mock";
import type { StockMovement } from "@/types";

export function RecordMovementSheet({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (m: StockMovement) => void;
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
        aria-label="Record movement"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <h2 className="text-base font-semibold text-slate-900 md:text-lg">
            Record movement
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
          id="movement-form"
          className="flex-1 space-y-4 overflow-y-auto px-4 py-4 md:px-6 md:py-5"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const productName = String(data.get("product"));
            const type = String(data.get("type")) as StockMovement["type"];
            const rawQty = Number(data.get("qty")) || 0;
            const qty =
              type === "out" || type === "adjustment"
                ? -Math.abs(rawQty)
                : Math.abs(rawQty);

            onSubmit({
              id: `m${Date.now()}`,
              productName,
              type,
              qty,
              user: String(data.get("user")) || "You",
              date: new Date().toISOString().slice(0, 10),
            });
            onClose();
          }}
        >
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">
              Product
            </span>
            <select name="product" required className="form-input">
              <option value="">Select a product…</option>
              {products.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Type
              </span>
              <select
                name="type"
                required
                className="form-input"
                defaultValue="in"
              >
                <option value="in">In</option>
                <option value="out">Out</option>
                <option value="adjustment">Adjustment</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Quantity
              </span>
              <input
                name="qty"
                type="number"
                min={1}
                defaultValue={1}
                required
                className="form-input"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">
              Performed by
            </span>
            <input
              name="user"
              defaultValue="John Doe"
              className="form-input"
              placeholder="Your name"
            />
          </label>

          <p className="text-xs text-slate-500">
            In adds stock · Out removes stock · Adjustment can go either way
            (we&aposll treat it as a decrease for now).
          </p>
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
            form="movement-form"
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 md:flex-none"
          >
            Record
          </button>
        </div>
      </div>
    </div>
  );
}
