import { authFetch } from "@/lib/auth";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

async function get<T>(path: string): Promise<T> {
  const res = await authFetch(`${API}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json();
}

type P = { id: number; price: number | string; costPrice?: number | string | null };
type O = { status: string; orderDate: string; lines: { productId: number; orderedQty: number }[] };
type PO = { status: string; orderDate: string; lines: { productId: number; orderedQty: number }[] };

export type Grain = "day" | "week" | "month";
export type Point = { key: string; label: string; revenue: number; purchases: number; profit: number };
export type Finance = {
  revenue: number;
  purchases: number;
  profit: number;
  marginPct: number | null;
  orderCount: number;
  poCount: number;
  pendingRevenue: number;
  openOrderCount: number;
  estimatedCosts: boolean;
  points: Record<Grain, Point[]>;
};

const REVENUE_STATUS = ["DISPATCHED"];
const OPEN_STATUS = ["NEW", "CONFIRMED", "PICKING", "PICKED", "PACKED"];
const SPEND_STATUS = ["ORDERED", "PARTIALLY_RECEIVED", "RECEIVED"];
const FALLBACK_COST = 0.65; // only used while a product has no cost price yet

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function utc(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
const iso = (d: Date) => d.toISOString().slice(0, 10);

function bucket(date: string, grain: Grain): { key: string; label: string } {
  const d = utc(date);
  if (grain === "month") {
    const key = iso(d).slice(0, 7);
    return { key, label: `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` };
  }
  if (grain === "week") {
    const back = (d.getUTCDay() + 6) % 7; // Monday start
    const mon = new Date(d.getTime() - back * 86400000);
    return { key: iso(mon), label: `${MONTHS[mon.getUTCMonth()]} ${mon.getUTCDate()}` };
  }
  return { key: iso(d), label: `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}` };
}

export async function getFinance(): Promise<Finance> {
  const [products, orders, pos] = await Promise.all([
    get<P[]>("/api/products"),
    get<O[]>("/api/orders"),
    get<PO[]>("/api/purchase-orders"),
  ]);
  let estimatedCosts = false;
  const price = new Map<number, number>();
  const cost = new Map<number, number>();
  for (const p of products) {
    price.set(p.id, Number(p.price) || 0);
    if (p.costPrice == null) {
      estimatedCosts = true;
      cost.set(p.id, (Number(p.price) || 0) * FALLBACK_COST);
    } else cost.set(p.id, Number(p.costPrice) || 0);
  }
  const value = (lines: O["lines"], m: Map<number, number>) =>
    lines.reduce((s, l) => s + Number(l.orderedQty) * (m.get(l.productId) ?? 0), 0);

  const rev = orders.filter((o) => REVENUE_STATUS.includes(o.status));
  const open = orders.filter((o) => OPEN_STATUS.includes(o.status));
  const buy = pos.filter((p) => SPEND_STATUS.includes(p.status));

  const revenue = rev.reduce((s, o) => s + value(o.lines, price), 0);
  const purchases = buy.reduce((s, p) => s + value(p.lines, cost), 0);
  const pendingRevenue = open.reduce((s, o) => s + value(o.lines, price), 0);

  const points = {} as Record<Grain, Point[]>;
  for (const grain of ["day", "week", "month"] as Grain[]) {
    const m = new Map<string, Point>();
    const touch = (date: string) => {
      const b = bucket(date, grain);
      let p = m.get(b.key);
      if (!p) m.set(b.key, (p = { key: b.key, label: b.label, revenue: 0, purchases: 0, profit: 0 }));
      return p;
    };
    for (const o of rev) touch(o.orderDate).revenue += value(o.lines, price);
    for (const p of buy) touch(p.orderDate).purchases += value(p.lines, cost);
    points[grain] = [...m.values()]
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((p) => ({
        ...p,
        revenue: Math.round(p.revenue * 100) / 100,
        purchases: Math.round(p.purchases * 100) / 100,
        profit: Math.round((p.revenue - p.purchases) * 100) / 100,
      }));
  }

  return {
    revenue,
    purchases,
    profit: revenue - purchases,
    marginPct: revenue > 0 ? ((revenue - purchases) / revenue) * 100 : null,
    orderCount: rev.length,
    poCount: buy.length,
    pendingRevenue,
    openOrderCount: open.length,
    estimatedCosts,
    points,
  };
}
