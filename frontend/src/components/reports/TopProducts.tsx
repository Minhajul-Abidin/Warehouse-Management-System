"use client";

import { topProducts } from "@/data/mock";
import { ChartCard } from "./ChartCard";

export function TopProducts() {
  const max = Math.max(...topProducts.map((p) => p.sold));

  return (
    <ChartCard title="Top Products" subtitle="Units sold (last 7 days)">
      <ul className="space-y-3">
        {topProducts.map((p, i) => {
          const pct = Math.round((p.sold / max) * 100);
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
                  {p.sold}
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
    </ChartCard>
  );
}
