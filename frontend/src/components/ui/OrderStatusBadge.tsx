const styles: Record<string, string> = {
  NEW: "bg-slate-100 text-slate-700 ring-slate-200",
  CONFIRMED: "bg-blue-50 text-blue-700 ring-blue-200",
  PICKING: "bg-amber-50 text-amber-700 ring-amber-200",
  PICKED: "bg-amber-50 text-amber-700 ring-amber-200",
  PACKED: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  DISPATCHED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED: "bg-red-50 text-red-700 ring-red-200",
};

export function OrderStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${
        styles[status] ?? styles.NEW
      }`}
    >
      {status.toLowerCase()}
    </span>
  );
}
