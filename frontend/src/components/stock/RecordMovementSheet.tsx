"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { adjustStock, getBins, getProducts, type BinInfo } from "@/lib/api";
import { useSession } from "@/lib/auth";
import type { Product } from "@/types";

export function RecordMovementSheet({
  open,
  onClose,
  onRecorded,
}: {
  open: boolean;
  onClose: () => void;
  onRecorded: () => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [bins, setBins] = useState<BinInfo[]>([]);
  const { session } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;

    Promise.all([getProducts(), getBins()])
      .then(([p, b]) => {
        setProducts(p);
        setBins(b);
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
        aria-label="Record stock count"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <h2 className="text-base font-semibold text-slate-900 md:text-lg">
            Record stock count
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
          onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            setSaving(true);
            setError(null);
            try {
              await adjustStock(
                Number(data.get("product")),
                Number(data.get("bin")),
                Number(data.get("qty")),
                session?.user.id ?? null,
              );
              onRecorded();
              onClose();
            } catch (err) {
              setError(
                (err as Error).message.includes("(403)")
                  ? "Your role is not allowed to record stock counts."
                  : (err as Error).message,
              );
            } finally {
              setSaving(false);
            }
          }}
        >
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">
              Product
            </span>
            <select name="product" required className="form-input">
              <option value="">Select a product…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">
              Bin
            </span>
            <select name="bin" required className="form-input">
              <option value="">Select a bin…</option>
              {bins.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} ({b.zoneName})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">
              Counted quantity in this bin
            </span>
            <input
              name="qty"
              type="number"
              min={0}
              defaultValue={0}
              required
              className="form-input"
            />
          </label>

          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
            Performed by:{" "}
            <span className="font-medium text-slate-900">
              {session?.user.name ?? "unknown"}
            </span>
          </p>

          <p className="text-xs text-slate-500">
            Enter what you actually counted. The system records the difference
            as an adjustment.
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
            form="movement-form"
            disabled={saving}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 md:flex-none"
          >
            {saving ? "Saving…" : "Record"}
          </button>
        </div>
      </div>
    </div>
  );
}
