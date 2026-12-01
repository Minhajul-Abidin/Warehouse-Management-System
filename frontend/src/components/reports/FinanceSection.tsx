"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  ShoppingCart,
} from "lucide-react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getFinance, type Finance, type Grain } from "@/lib/finance";

const usd = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
const usdShort = (n: number) =>
  Math.abs(n) >= 1000
    ? `$${(n / 1000).toFixed(Math.abs(n) >= 10000 ? 0 : 1)}k`
    : `$${Math.round(n)}`;

const GRAINS: { id: Grain; label: string }[] = [
  { id: "day", label: "Daily" },
  { id: "week", label: "Weekly" },
  { id: "month", label: "Monthly" },
];
const SERIES = [
  { key: "revenue", label: "Revenue", color: "#2563eb" },
  { key: "purchases", label: "Purchase orders", color: "#f59e0b" },
  { key: "profit", label: "Profit / loss", color: "#10b981" },
] as const;

function Kpi(props: {
  title: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  tone?: "neutral" | "good" | "bad";
}) {
  const tone =
    props.tone === "good"
      ? "text-emerald-600"
      : props.tone === "bad"
        ? "text-red-600"
        : "text-slate-900";
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{props.title}</p>
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-50 text-slate-600">
          {props.icon}
        </span>
      </div>
      <p className={`mt-2 text-2xl font-bold md:text-3xl ${tone}`}>
        {props.value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{props.sub}</p>
    </div>
  );
}
export function FinanceSection({ refreshKey = 0 }: { refreshKey?: number }) {
  const [data, setData] = useState<Finance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [grain, setGrain] = useState<Grain>("week");
  const [hidden, setHidden] = useState<Record<string, boolean>>({});

  useEffect(() => {
    getFinance()
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [refreshKey]);

  useEffect(() => {
    getFinance()
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error)
    return (
      <p className="mb-4 text-sm text-red-600">
        Could not load financials: {error}
      </p>
    );
  if (!data)
    return <p className="mb-4 text-sm text-slate-500">Loading financials…</p>;

  const loss = data.profit < 0;
  const points = data.points[grain];

  return (
    <section className="mb-4 space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Kpi
          title="Revenue"
          value={usd(data.revenue)}
          sub={`${data.orderCount} dispatched orders · ${usd(data.pendingRevenue)} still open (${data.openOrderCount} orders)`}
          icon={<Banknote size={18} />}
        />
        <Kpi
          title="Purchase spend"
          value={usd(data.purchases)}
          sub={`${data.poCount} purchase orders placed or received`}
          icon={<ShoppingCart size={18} />}
        />
        <Kpi
          title={loss ? "Loss" : "Profit"}
          value={(loss ? "-" : "") + usd(Math.abs(data.profit))}
          sub={
            data.marginPct === null
              ? "No revenue yet"
              : `${data.marginPct.toFixed(1)}% margin (revenue minus purchase spend)`
          }
          icon={
            loss ? <ArrowDownRight size={18} /> : <ArrowUpRight size={18} />
          }
          tone={loss ? "bad" : "good"}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 md:text-base">
              Purchase orders vs revenue
            </h2>
            <p className="text-xs text-slate-500">
              Revenue = dispatched orders at selling price. Purchases =
              ordered/received POs at cost price. Click a legend chip to show or
              hide a series.
            </p>
          </div>
          <div className="inline-flex shrink-0 rounded-lg border border-slate-200 p-0.5">
            {GRAINS.map((g) => (
              <button
                key={g.id}
                onClick={() => setGrain(g.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  grain === g.id
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          {SERIES.map((s) => (
            <button
              key={s.key}
              onClick={() => setHidden((h) => ({ ...h, [s.key]: !h[s.key] }))}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${
                hidden[s.key]
                  ? "border-slate-200 text-slate-400"
                  : "border-slate-300 text-slate-700"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: hidden[s.key] ? "#cbd5e1" : s.color }}
              />
              {s.label}
            </button>
          ))}
        </div>

        {points.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">
            No dispatched orders or purchase orders yet.
          </p>
        ) : (
          <div className="h-72 md:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={points}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#e2e8f0"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={usdShort}
                  width={52}
                />
                <Tooltip
                  formatter={(v) => usd(Number(v))}
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ display: "none" }} />
                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill="#2563eb"
                  radius={[4, 4, 0, 0]}
                  hide={!!hidden.revenue}
                />
                <Bar
                  dataKey="purchases"
                  name="Purchase orders"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                  hide={!!hidden.purchases}
                />
                <Line
                  dataKey="profit"
                  name="Profit / loss"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  hide={!!hidden.profit}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}

        {data.estimatedCosts && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Some products have no cost price yet, so their purchase cost is
            estimated at 65% of the selling price.
          </p>
        )}
      </div>
    </section>
  );
}
