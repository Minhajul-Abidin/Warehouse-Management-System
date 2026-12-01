"use client";

import { ChartCard } from "./ChartCard";
import type { StockMovement } from "@/types";

export function TopProducts({ movements }: { movements: StockMovement[] }) {
  const totals = new Map<string, number>();
  for (const m of movements) {
    if (m.type === "out") {
      totals.set(
        m.productName,
        (totals.get(m.productName) ?? 0) + Math.abs(m.qty),
      );
    }
  }
  const top = [...totals.entries()]
    .map(([name, picked]) => ({ name, picked }))
    .sort((a, b) => b.picked - a.picked)
    .slice(0, 5);
  const max = Math.max(1, ...top.map((p) => p.picked));

  return (
    <ChartCard
      title="Most Picked Products"
      subtitle="Units that left the warehouse"
    >
      {top.length === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">
          Nothing has been picked yet. Stock movements of type &ldquo;out&rdquo;
          will appear here.
        </p>
      ) : (
        <ul className="space-y-3">
          {top.map((p, i) => {
            const pct = Math.round((p.picked / max) * 100);
            return (
              <li key={p.name}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
                      {i + 1}
                    </span>
                    <span className="truncate font-medium text-slate-900">
                      {p.name}
                    </span>
                  </div>
                  <span className="shrink-0 font-semibold text-slate-700">
                    {p.picked}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </ChartCard>
  );
}
