export const num = (v: number | string | null | undefined): number => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

/** 67 -> "67", 12.5 -> "12.5", 1234 -> "1,234" */
export function qty(v: number | string | null | undefined): string {
  const n = Math.round(num(v) * 1000) / 1000;
  return n.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (v: number): string => usd.format(v);

export const plural = (n: number, one: string, many = one + "s"): string =>
  `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

export const title = (s: string): string =>
  s
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

export const todayIso = (): string => new Date().toISOString().slice(0, 10);

export function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}
