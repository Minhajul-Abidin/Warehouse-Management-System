"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LabelList,
} from "recharts";
import { ChartCard } from "./ChartCard";

const STATUSES = [
  "NEW",
  "CONFIRMED",
  "PICKED",
  "PACKED",
  "DISPATCHED",
  "CANCELLED",
];

export function OrdersByStatusChart({
  counts,
}: {
  counts: Record<string, number>;
}) {
  const data = STATUSES.map((s) => ({
    status: s.toLowerCase(),
    orders: counts[s] ?? 0,
  }));
  const total = data.reduce((sum, d) => sum + d.orders, 0);

  return (
    <ChartCard
      title="Orders by Status"
      subtitle="Where every order is right now"
    >
      {total === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">
          No orders in the system yet.
        </p>
      ) : (
        <div className="h-64 w-full md:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 16, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                vertical={false}
              />
              <XAxis
                dataKey="status"
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={{ stroke: "#e2e8f0" }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
                width={44}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="orders" fill="#6366f1" radius={[4, 4, 0, 0]}>
                <LabelList
                  dataKey="orders"
                  position="top"
                  style={{ fontSize: 11, fill: "#475569", fontWeight: 600 }}
                  formatter={(v) => {
                    const n = Number(v ?? 0);
                    return n > 0 ? String(n) : "";
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
