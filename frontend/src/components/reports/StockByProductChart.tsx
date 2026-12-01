"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { ChartCard } from "./ChartCard";
import type { Product } from "@/types";

const TOP_N = 8;

export function StockByProductChart({ products }: { products: Product[] }) {
  const data = [...products]
    .sort((a, b) => b.qty - a.qty)
    .slice(0, TOP_N)
    .map((p) => ({
      name: p.sku,
      fullName: p.name,
      units: p.qty,
    }));

  const height = Math.max(240, data.length * 36);

  return (
    <ChartCard title="Top Stock Holdings" subtitle="Units on hand by SKU">
      {data.length === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">
          No products in the warehouse yet.
        </p>
      ) : (
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={{ stroke: "#e2e8f0" }}
                width={80}
              />
              <Tooltip
                formatter={(v) => [`${v} units`, "On hand"]}
                labelFormatter={(sku) => {
                  const item = data.find((d) => d.name === sku);
                  return item?.fullName ?? sku;
                }}
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="units" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
