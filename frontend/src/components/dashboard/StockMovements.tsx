import { ArrowDownLeft, ArrowUpRight, SlidersHorizontal } from "lucide-react";
import type { StockMovement } from "@/types";

const typeConfig: Record<
  StockMovement["type"],
  { icon: typeof ArrowDownLeft; bg: string; color: string; label: string }
> = {
  in: {
    icon: ArrowDownLeft,
    bg: "bg-emerald-50",
    color: "text-emerald-600",
    label: "In",
  },
  out: {
    icon: ArrowUpRight,
    bg: "bg-red-50",
    color: "text-red-600",
    label: "Out",
  },
  adjustment: {
    icon: SlidersHorizontal,
    bg: "bg-slate-100",
    color: "text-slate-600",
    label: "Adjusted",
  },
};

export function StockMovements({ movements }: { movements: StockMovement[] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-200 px-4 py-3 md:px-5 md:py-4">
        <h2 className="text-sm font-semibold text-slate-900 md:text-base">
          Stock Movements
        </h2>
        <p className="text-xs text-slate-500">Latest in / out / adjustments</p>
      </header>

      {movements.length === 0 ? (
        <p className="px-4 py-6 text-sm text-slate-500 md:px-5">
          No movements yet.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {movements.map((m) => {
            const cfg = typeConfig[m.type];
            const Icon = cfg.icon;
            const sign = m.type === "out" ? "-" : m.type === "in" ? "+" : "";

            return (
              <li
                key={m.id}
                className="flex items-center gap-3 px-4 py-3 md:px-5"
              >
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${cfg.bg} ${cfg.color}`}
                >
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {m.productName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {cfg.label} · {m.user} · {m.date}
                  </p>
                </div>
                <span className={`shrink-0 text-sm font-semibold ${cfg.color}`}>
                  {sign}
                  {Math.abs(m.qty)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
