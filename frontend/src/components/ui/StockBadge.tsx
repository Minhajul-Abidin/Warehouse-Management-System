import type { Product } from "@/types";

const styles: Record<Product["status"], { label: string; className: string }> =
  {
    "in-stock": {
      label: "In stock",
      className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    },
    "low-stock": {
      label: "Low stock",
      className: "bg-amber-50 text-amber-700 ring-amber-200",
    },
    "out-of-stock": {
      label: "Out of stock",
      className: "bg-red-50 text-red-700 ring-red-200",
    },
  };

export function StockBadge({ status }: { status: Product["status"] }) {
  const s = styles[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.className}`}
    >
      {s.label}
    </span>
  );
}
