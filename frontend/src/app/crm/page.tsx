"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { PageHeader } from "@/components/layout/PageHeader";
import { ChartCard } from "@/components/reports/ChartCard";
import {
  getCrmSegments,
  SEGMENT_STYLE,
  type CrmSegmentation,
  type CustomerSegment,
  type SegmentName,
} from "@/lib/crm";

const money = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function SegmentBadge({ segment }: { segment: SegmentName }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${SEGMENT_STYLE[segment].badge}`}
    >
      {segment}
    </span>
  );
}

export default function CrmPage() {
  const [data, setData] = useState<CrmSegmentation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<SegmentName | "All">("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    getCrmSegments()
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, []);

  const customers = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.customers.filter(
      (c) =>
        (filter === "All" || c.segment === filter) &&
        (q === "" ||
          c.name.toLowerCase().includes(q) ||
          (c.city ?? "").toLowerCase().includes(q) ||
          (c.country ?? "").toLowerCase().includes(q)),
    );
  }, [data, filter, query]);

  const bySegment = useMemo(() => {
    const m = new Map<SegmentName, CustomerSegment[]>();
    for (const c of data?.customers ?? []) {
      m.set(c.segment, [...(m.get(c.segment) ?? []), c]);
    }
    return m;
  }, [data]);

  return (
    <>
      <PageHeader
        title="CRM"
        subtitle="Customer segmentation with RFM analysis and K-Means clustering"
      />

      {error && <p className="mb-4 text-sm text-red-600">Backend not reachable: {error}</p>}
      {!data && !error && <p className="text-sm text-slate-500">Loading customer segments…</p>}

      {data && (
        <>
          {/* Segment cards (click to filter the table) */}
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {data.segments.map((s) => {
              const active = filter === s.name;
              return (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setFilter(active ? "All" : s.name)}
                  className={`rounded-xl border bg-white p-4 text-left shadow-sm transition hover:border-slate-300 ${
                    active ? "border-slate-900 ring-1 ring-slate-900" : "border-slate-200"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <SegmentBadge segment={s.name} />
                    <span className="text-xs text-slate-500">{s.revenueSharePct}% of revenue</span>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">
                    {s.customerCount}
                    <span className="ml-1 text-sm font-medium text-slate-500">customers</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{s.description}</p>
                  <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Last order</dt>
                      <dd className="font-semibold text-slate-800">{Math.round(s.avgRecencyDays)} d ago</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Orders</dt>
                      <dd className="font-semibold text-slate-800">{s.avgFrequency}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Avg spend</dt>
                      <dd className="font-semibold text-slate-800">{money(s.avgMonetary)}</dd>
                    </div>
                  </dl>
                </button>
              );
            })}
          </div>

          <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Scatter: frequency vs spend, one colour per segment */}
            <ChartCard
              className="lg:col-span-2"
              title="Customer map"
              subtitle="Each dot is a customer: number of orders vs total spend, coloured by segment"
            >
              <div className="h-72 w-full md:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      type="number"
                      dataKey="frequency"
                      name="Orders"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={{ stroke: "#e2e8f0" }}
                      label={{ value: "Orders (frequency)", position: "insideBottom", offset: -4, fontSize: 11, fill: "#64748b" }}
                    />
                    <YAxis
                      type="number"
                      dataKey="monetary"
                      name="Spend"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={false}
                      width={64}
                      tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
                    />
                    <ZAxis type="number" dataKey="recencyDays" range={[40, 40]} name="Days since last order" />
                    <Tooltip
                      cursor={{ strokeDasharray: "3 3" }}
                      content={({ payload }) => {
                        const c = payload?.[0]?.payload as CustomerSegment | undefined;
                        if (!c) return null;
                        return (
                          <div className="rounded-lg border border-slate-200 bg-white p-2 text-xs shadow">
                            <p className="font-semibold text-slate-900">{c.name}</p>
                            <p className="text-slate-500">{c.segment}</p>
                            <p>{c.frequency} orders · {money(c.monetary)}</p>
                            <p>Last order {c.recencyDays} days ago</p>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {data.segments.map((s) => (
                      <Scatter
                        key={s.name}
                        name={s.name}
                        data={bySegment.get(s.name) ?? []}
                        fill={SEGMENT_STYLE[s.name].color}
                        fillOpacity={filter === "All" || filter === s.name ? 0.85 : 0.15}
                      />
                    ))}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* How it works (for the presentation) */}
            <ChartCard title="How the segments are made" subtitle={`${data.method} · as of ${data.asOf}`}>
              <ol className="list-decimal space-y-2 pl-4 text-sm text-slate-600">
                <li>
                  For every customer we compute <b>R</b>ecency (days since the last order),{" "}
                  <b>F</b>requency (number of orders) and <b>M</b>onetary value (total spend).
                </li>
                <li>The three values are standardised so that none of them dominates.</li>
                <li>
                  <b>K-Means</b> groups customers into {data.clusters} clusters of similar buying
                  behaviour.
                </li>
                <li>
                  Clusters are named by their centre: best overall = VIP, longest without an order = At
                  Risk, the others = Loyal and Occasional.
                </li>
              </ol>
              <p className="mt-3 text-xs text-slate-500">
                Recomputed from the live orders every time this page opens.
              </p>
            </ChartCard>
          </div>

          {/* Customer table */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 md:text-base">Customers</h2>
                <p className="text-xs text-slate-500">
                  {customers.length} of {data.customers.length} customers
                  {filter !== "All" && ` · segment: ${filter}`}
                </p>
              </div>
              <div className="flex gap-2">
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value as SegmentName | "All")}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="All">All segments</option>
                  {data.segments.map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search customer, city, country…"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm md:w-64"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Segment</th>
                    <th className="px-4 py-3 text-right">Orders</th>
                    <th className="px-4 py-3 text-right">Total spend</th>
                    <th className="px-4 py-3 text-right">Last order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((c) => (
                    <tr key={c.customerId} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {[c.city, c.country].filter(Boolean).join(", ") || "-"}
                      </td>
                      <td className="px-4 py-3">
                        <SegmentBadge segment={c.segment} />
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">{c.frequency}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">{money(c.monetary)}</td>
                      <td className="px-4 py-3 text-right text-slate-600">
                        {c.lastOrderDate ? `${c.recencyDays} d ago` : "never"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
