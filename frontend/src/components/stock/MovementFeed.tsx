"use client";

import { useMemo, useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import {
  ArrowDownLeft,
  ArrowUpRight,
  SlidersHorizontal,
  Plus,
} from "lucide-react";
import type { StockMovement } from "@/types";

type FilterKey = "all" | StockMovement["type"];

const filters: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "in", label: "In" },
  { key: "out", label: "Out" },
  { key: "adjustment", label: "Adjustments" },
];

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
    label: "Adjustment",
  },
};

export function MovementFeed({
  movements,
  onRecord,
}: {
  movements: StockMovement[];
  onRecord: () => void;
}) {
  const [filter, setFilter] = useState<FilterKey>("all");

  // Hydration-safe "current time" — null during SSR, Date on client
  const hydrated = useHydrated();
  const now = hydrated ? new Date() : null;

  const filtered = useMemo(
    () =>
      filter === "all" ? movements : movements.filter((m) => m.type === filter),
    [movements, filter],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, StockMovement[]>();
    for (const m of filtered) {
      const arr = map.get(m.date) ?? [];
      arr.push(m);
      map.set(m.date, arr);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  const totals = useMemo(() => {
    let inQty = 0,
      outQty = 0,
      adjQty = 0;
    for (const m of movements) {
      if (m.type === "in") inQty += Math.abs(m.qty);
      else if (m.type === "out") outQty += Math.abs(m.qty);
      else adjQty += m.qty;
    }
    return { inQty, outQty, adjQty };
  }, [movements]);

  return (
    <>
      <div className="mb-4 grid grid-cols-3 gap-3">
        <SummaryCell
          label="Received"
          value={`+${totals.inQty}`}
          tone="emerald"
        />
        <SummaryCell label="Shipped" value={`-${totals.outQty}`} tone="red" />
        <SummaryCell
          label="Adjusted"
          value={`${totals.adjQty >= 0 ? "+" : ""}${totals.adjQty}`}
          tone="slate"
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {filters.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors ${
                  active
                    ? "bg-blue-600 text-white ring-blue-600"
                    : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <button
          onClick={onRecord}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 md:py-2"
        >
          <Plus size={16} /> Record movement
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-900">No movements</p>
          <p className="mt-1 text-sm text-slate-500">
            Nothing recorded for this filter yet.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([date, items]) => (
            <div key={date}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {formatDate(date, now)}
              </h3>
              <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {items.map((m, i) => {
                  const cfg = typeConfig[m.type];
                  const Icon = cfg.icon;
                  const sign = m.qty > 0 ? "+" : "";
                  return (
                    <li
                      key={m.id}
                      className={`flex items-center gap-3 px-4 py-3 md:px-5 ${
                        i > 0 ? "border-t border-slate-100" : ""
                      }`}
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
                          {cfg.label} · by {m.user}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-sm font-semibold ${cfg.color}`}
                      >
                        {sign}
                        {m.qty}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function SummaryCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "emerald" | "red" | "slate";
}) {
  const toneMap = {
    emerald: "text-emerald-600",
    red: "text-red-600",
    slate: "text-slate-600",
  } as const;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm md:p-4">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500 md:text-xs">
        {label}
      </p>
      <p className={`mt-1 text-lg font-bold md:text-xl ${toneMap[tone]}`}>
        {value}
      </p>
    </div>
  );
}

function formatDate(iso: string, now: Date | null) {
  const d = new Date(iso);

  // SSR / pre-hydration: only absolute format (no "Today" yet — no `new Date()` here)
  if (!now) {
    return d.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }

  const today = now;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();

  if (same(d, today)) return "Today";
  if (same(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
