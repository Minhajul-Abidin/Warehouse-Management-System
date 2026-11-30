// The rule-based assistant: read-only. It never calls anything except data lookups.

import type {
  Answer,
  ApiOrder,
  ApiProduct,
  ApiPurchaseOrder,
  ApiStock,
  DataSource,
} from "./types";
import { bestNameMatches, extract, fold, tokens, type Entities } from "./text";
import { daysAgoIso, money, num, plural, qty, title, todayIso } from "./format";

const ADJECTIVES = new Set([
  "basic", "premium", "compact", "heavy", "duty", "eco", "pro", "classic", "deluxe", "standard",
]);
const GENERIC_WORDS = new Set([
  "level", "order", "stock", "price", "product", "report", "status", "total", "value", "unit",
  "item", "list", "show", "tell", "give", "about", "please", "much", "many", "have", "what",
  "need", "with", "from", "that", "this", "there", "which", "where", "info", "detail", "quantity",
  "available", "reorder", "supplier", "customer", "purchase", "inventory", "category", "units",
]);

const ORDER_STATUSES = ["NEW", "CONFIRMED", "PICKING", "PICKED", "PACKED", "DISPATCHED", "CANCELLED"];
const PO_STATUSES = ["DRAFT", "ORDERED", "PARTIALLY_RECEIVED", "RECEIVED", "CANCELLED"];
const OPEN_ORDER = ["NEW", "CONFIRMED", "PICKING", "PICKED", "PACKED"];
const CLOSED_PO = ["RECEIVED", "CANCELLED"];

const ORDER_STATUS_WORDS: [RegExp, string][] = [
  [/\bnew\b/, "NEW"],
  [/\bconfirmed\b/, "CONFIRMED"],
  [/\bpicked\b/, "PICKED"],
  [/\bpacked\b/, "PACKED"],
  [/\b(dispatched|shipped|sent out|delivered)\b/, "DISPATCHED"],
  [/\b(cancelled|canceled)\b/, "CANCELLED"],
];
const PO_STATUS_WORDS: [RegExp, string][] = [
  [/\bdraft\b/, "DRAFT"],
  [/\bpartial(ly)?( received)?\b/, "PARTIALLY_RECEIVED"],
  [/\b(ordered|placed)\b/, "ORDERED"],
  [/\breceived\b/, "RECEIVED"],
  [/\b(cancelled|canceled)\b/, "CANCELLED"],
];

const SUGGESTIONS = [
  "What is low on stock?",
  "Orders by status",
  "Top 5 ordered products",
  "Open purchase orders",
  "Stock value by category",
  "Summarise suppliers",
];

// ---------------------------------------------------------------- stock helpers

type StockInfo = {
  onHand: number;
  reserved: number;
  available: number;
  bins: { bin: string; onHand: number; reserved: number }[];
};

function stockMap(rows: ApiStock[]): Map<number, StockInfo> {
  const m = new Map<number, StockInfo>();
  for (const r of rows) {
    const s = m.get(r.productId) ?? { onHand: 0, reserved: 0, available: 0, bins: [] };
    s.onHand += num(r.onHand);
    s.reserved += num(r.reserved);
    s.available += num(r.available);
    s.bins.push({ bin: r.binCode, onHand: num(r.onHand), reserved: num(r.reserved) });
    m.set(r.productId, s);
  }
  return m;
}

const EMPTY: StockInfo = { onHand: 0, reserved: 0, available: 0, bins: [] };
type Level = "out" | "low" | "ok";

/** Same rule as the Products page. */
function levelOf(p: ApiProduct, s: StockInfo): Level {
  const reorder = num(p.reorderLevel);
  if (s.onHand <= 0) return "out";
  if (reorder > 0 && s.available <= reorder) return "low";
  return "ok";
}
const LEVEL_TEXT: Record<Level, string> = { out: "Out of stock", low: "Low stock", ok: "In stock" };

function limitRows(rows: string[][], max: number): { rows: string[][]; more: number } {
  return { rows: rows.slice(0, max), more: Math.max(0, rows.length - max) };
}

function withMore(text: string, more: number, what: string): string {
  return more > 0 ? `${text}\n…and ${more} more ${what}${more === 1 ? "" : "s"} not shown.` : text;
}

// ---------------------------------------------------------------- matching

function findProducts(products: ApiProduct[], msg: Set<string>, loose: boolean): ApiProduct[] {
  const strict: { p: ApiProduct; n: number; adj: number }[] = [];
  for (const p of products) {
    const pt = tokens(p.name);
    const nouns = pt.filter((w) => !ADJECTIVES.has(w));
    const use = nouns.length ? nouns : pt;
    if (use.length && use.every((w) => msg.has(w))) {
      strict.push({ p, n: use.length, adj: pt.filter((w) => ADJECTIVES.has(w) && msg.has(w)).length });
    }
  }
  if (strict.length) {
    const maxN = Math.max(...strict.map((c) => c.n));
    let best = strict.filter((c) => c.n === maxN);
    const maxAdj = Math.max(...best.map((c) => c.adj));
    if (maxAdj > 0) best = best.filter((c) => c.adj === maxAdj);
    return best.map((c) => c.p);
  }
  if (!loose) return [];
  const partial: { p: ApiProduct; score: number }[] = [];
  for (const p of products) {
    const nouns = tokens(p.name).filter((w) => !ADJECTIVES.has(w) && w.length >= 4 && !GENERIC_WORDS.has(w));
    const score = nouns.filter((w) => msg.has(w)).length;
    if (score > 0) partial.push({ p, score });
  }
  partial.sort((a, b) => b.score - a.score);
  return partial.slice(0, 8).map((c) => c.p);
}

function findCategories(products: ApiProduct[], msg: Set<string>): string[] {
  const cats = [...new Set(products.map((p) => p.category).filter((c): c is string => !!c))];
  const ignore = new Set(["and", "supply", "equipment"]);
  let best = 0;
  let found: string[] = [];
  for (const c of cats) {
    const words = tokens(c).filter((w) => !ignore.has(w) && w.length >= 3);
    const score = words.filter((w) => msg.has(w)).length;
    if (score === 0) continue;
    if (score > best) {
      best = score;
      found = [c];
    } else if (score === best) found.push(c);
  }
  return found;
}

// ---------------------------------------------------------------- answers

function help(): Answer {
  return {
    text:
      "I'm your warehouse assistant. I can **look things up and report on them** (read-only, I can't change anything). Try asking:\n" +
      "• Products: “Tell me about ELC-00001”, “price of usb cable”\n" +
      "• Stock: “How many USB cables do we have?”, “stock value of electronics”, “what is low on stock?”\n" +
      "• Orders: “Status of SO-00012”, “open orders”, “dispatched orders last 7 days”, “orders for Müller”\n" +
      "• Purchase orders: “Open purchase orders”, “overdue purchase orders”, “PO-00003”\n" +
      "• Suppliers: “Summarise suppliers”, “supplier Rhein”\n" +
      "• Reports: “Orders by status”, “top 5 ordered products”, “stock by category”, “overview”",
    suggestions: SUGGESTIONS,
  };
}

function refuse(n: string): Answer {
  const del = /\b(delete|remove|erase|destroy)\b/.test(n);
  return {
    text: del
      ? "I can't delete anything, and I never will: I'm read-only. Deleting or changing records has to be done in the app itself."
      : "I'm read-only for now: I can look things up and report on them, but I can't change anything (stock counts, cancelling, dispatching, user permissions). Please use the app screens for that.",
    suggestions: SUGGESTIONS.slice(0, 4),
  };
}

function productCard(p: ApiProduct, s: StockInfo): string {
  const lvl = levelOf(p, s);
  const bins = s.bins
    .filter((b) => b.onHand > 0)
    .map((b) => `${b.bin} (${qty(b.onHand)})`)
    .join(", ");
  return (
    `**${p.name}** (${p.sku})${p.active ? "" : " — inactive"}\n` +
    `Category: ${p.category ?? "none"} · Unit: ${p.unit ?? "PCS"} · Price: ${money(num(p.price))}\n` +
    `On hand: ${qty(s.onHand)} · Reserved: ${qty(s.reserved)} · Available: ${qty(s.available)}\n` +
    `Reorder level: ${qty(p.reorderLevel)} → ${LEVEL_TEXT[lvl]}\n` +
    `Locations: ${bins || "none"}`
  );
}

function productTable(ps: ApiProduct[], sm: Map<number, StockInfo>, max = 8): Answer["table"] {
  const rows = ps.map((p) => {
    const s = sm.get(p.id) ?? EMPTY;
    return [p.sku, p.name, p.category ?? "-", money(num(p.price)), qty(s.onHand), qty(s.available), LEVEL_TEXT[levelOf(p, s)]];
  });
  return {
    headers: ["SKU", "Product", "Category", "Price", "On hand", "Available", "Status"],
    rows: rows.slice(0, max),
  };
}

async function productAnswer(ds: DataSource, ps: ApiProduct[], mode: "info" | "stock"): Promise<Answer> {
  const sm = stockMap(await ds.stock());
  if (ps.length === 1) {
    const s = sm.get(ps[0].id) ?? EMPTY;
    if (mode === "stock") {
      return {
        text:
          `We have **${qty(s.onHand)}** of **${ps[0].name}** (${ps[0].sku}) on hand: ${qty(s.reserved)} reserved, ` +
          `**${qty(s.available)}** available.\n` +
          (s.bins.some((b) => b.onHand > 0)
            ? "Locations: " + s.bins.filter((b) => b.onHand > 0).map((b) => `${b.bin} (${qty(b.onHand)})`).join(", ")
            : "It is not stored anywhere right now.") +
          `\nStatus: ${LEVEL_TEXT[levelOf(ps[0], s)]} (reorder level ${qty(ps[0].reorderLevel)}).`,
      };
    }
    return { text: productCard(ps[0], s) };
  }
  const totalOn = ps.reduce((sum, p) => sum + (sm.get(p.id) ?? EMPTY).onHand, 0);
  return {
    text:
      `I found **${ps.length} products** that match` +
      (mode === "stock" ? `, with **${qty(totalOn)}** units on hand in total.` : ".") +
      (ps.length > 8 ? " Showing the first 8." : ""),
    table: productTable(ps, sm),
    suggestions: ps.slice(0, 3).map((p) => `Tell me about ${p.sku}`),
  };
}

async function lowStock(ds: DataSource, only: "low" | "out" | "both"): Promise<Answer> {
  const [products, stock] = await Promise.all([ds.products(), ds.stock()]);
  const sm = stockMap(stock);
  const active = products.filter((p) => p.active);
  const items = active
    .map((p) => ({ p, s: sm.get(p.id) ?? EMPTY }))
    .map((x) => ({ ...x, lvl: levelOf(x.p, x.s) }));
  const out = items.filter((x) => x.lvl === "out");
  const low = items.filter((x) => x.lvl === "low");
  const pick = only === "out" ? out : only === "low" ? low : [...out, ...low];
  if (pick.length === 0) {
    return { text: "Good news: no active products are low or out of stock right now." };
  }
  pick.sort((a, b) => a.s.available - b.s.available);
  const rows = pick.map((x) => [
    x.p.sku,
    x.p.name,
    qty(x.s.available),
    qty(x.p.reorderLevel),
    LEVEL_TEXT[x.lvl],
  ]);
  const lim = limitRows(rows, 15);
  const head =
    only === "out"
      ? `**${plural(out.length, "product")}** out of stock.`
      : only === "low"
        ? `**${plural(low.length, "product")}** low on stock.`
        : `**${plural(out.length, "product")}** out of stock and **${plural(low.length, "product")}** low on stock (available at or below the reorder level).`;
  return {
    text: withMore(head, lim.more, "product"),
    table: { headers: ["SKU", "Product", "Available", "Reorder level", "Status"], rows: lim.rows },
    suggestions: ["Open purchase orders", "Stock value by category"],
  };
}

function orderItemCount(o: ApiOrder): number {
  return o.lines.reduce((s, l) => s + num(l.orderedQty), 0);
}

function orderTable(orders: ApiOrder[], max = 10): { table: Answer["table"]; more: number } {
  const lim = limitRows(
    orders.map((o) => [o.orderNumber, o.customerName, o.orderDate, title(o.status), qty(orderItemCount(o))]),
    max,
  );
  return { table: { headers: ["Order", "Customer", "Date", "Status", "Items"], rows: lim.rows }, more: lim.more };
}

async function orderDetail(ds: DataSource, no: string): Promise<Answer> {
  const orders = await ds.orders();
  const o = orders.find((x) => x.orderNumber === no);
  if (!o) return { text: `I can't find an order **${no}**.`, suggestions: ["Open orders", "Orders by status"] };
  const picked = (o.pickLines ?? []).reduce((s, l) => s + num(l.pickedQty), 0);
  const requested = (o.pickLines ?? []).reduce((s, l) => s + num(l.requestedQty), 0);
  return {
    text:
      `**${o.orderNumber}** for **${o.customerName}**\n` +
      `Status: **${title(o.status)}** · Order date: ${o.orderDate}\n` +
      `${plural(o.lines.length, "line")}, ${qty(orderItemCount(o))} items in total.` +
      (requested > 0 ? `\nPicking: ${qty(picked)} of ${qty(requested)} picked.` : ""),
    table: {
      headers: ["SKU", "Product", "Quantity"],
      rows: o.lines.map((l) => [l.sku, l.productName, qty(l.orderedQty)]),
    },
  };
}

function periodFilter(n: string): { from: string | null; label: string } {
  if (/\btoday\b/.test(n)) return { from: todayIso(), label: "today" };
  const days = /\blast (\d{1,3}) days?\b/.exec(n);
  if (days) return { from: daysAgoIso(Number(days[1])), label: `in the last ${days[1]} days` };
  if (/\b(this|last) week\b/.test(n)) return { from: daysAgoIso(7), label: "in the last 7 days" };
  if (/\b(this|last) month\b/.test(n)) return { from: daysAgoIso(30), label: "in the last 30 days" };
  return { from: null, label: "" };
}

async function ordersAnswer(ds: DataSource, n: string, msg: Set<string>): Promise<Answer> {
  const [orders, customers] = await Promise.all([ds.orders(), ds.customers()]);
  let list = [...orders].sort((a, b) => b.id - a.id);
  const notes: string[] = [];

  const statuses = ORDER_STATUS_WORDS.filter(([re]) => re.test(n)).map(([, s]) => s);
  if (statuses.length) {
    list = list.filter((o) => statuses.includes(o.status));
    notes.push(statuses.map(title).join("/").toLowerCase());
  } else if (/\b(open|pending|outstanding|active|unfinished)\b/.test(n)) {
    list = list.filter((o) => OPEN_ORDER.includes(o.status));
    notes.push("open");
  }

  const cust = bestNameMatches(customers, (c) => c.name, msg);
  if (cust.length && cust.length < customers.length) {
    const names = new Set(cust.map((c) => c.name));
    list = list.filter((o) => names.has(o.customerName));
    notes.push(cust.length === 1 ? `for ${cust[0].name}` : `for ${cust.length} matching customers`);
  }

  const { from, label } = periodFilter(n);
  if (from) {
    list = list.filter((o) => o.orderDate >= from);
    notes.push(label);
  }

  const desc = notes.length ? ` (${notes.join(", ")})` : "";
  if (list.length === 0) {
    return { text: `No orders found${desc}.`, suggestions: ["Orders by status", "Open orders"] };
  }
  const units = list.reduce((s, o) => s + orderItemCount(o), 0);
  const { table, more } = orderTable(list);
  return {
    text: withMore(`**${plural(list.length, "order")}**${desc}, ${qty(units)} items in total.`, more, "order"),
    table,
    suggestions: ["Orders by status"],
  };
}

function poOutstanding(po: ApiPurchaseOrder): number {
  return po.lines.reduce((s, l) => s + num(l.outstandingQty), 0);
}

async function poDetail(ds: DataSource, no: string): Promise<Answer> {
  const pos = await ds.purchaseOrders();
  const po = pos.find((x) => x.poNumber === no);
  if (!po) return { text: `I can't find a purchase order **${no}**.`, suggestions: ["Open purchase orders"] };
  const overdue =
    po.expectedDate && po.expectedDate < todayIso() && !CLOSED_PO.includes(po.status) && po.status !== "DRAFT";
  return {
    text:
      `**${po.poNumber}** from **${po.supplierName}**\n` +
      `Status: **${title(po.status)}** · Ordered: ${po.orderDate} · Expected: ${po.expectedDate ?? "not set"}` +
      (overdue ? " (overdue)" : "") +
      `\nOutstanding: ${qty(poOutstanding(po))} units.`,
    table: {
      headers: ["SKU", "Product", "Ordered", "Received", "Outstanding"],
      rows: po.lines.map((l) => [l.sku, l.productName, qty(l.orderedQty), qty(l.receivedQty), qty(l.outstandingQty)]),
    },
  };
}

async function purchaseOrdersAnswer(ds: DataSource, n: string, msg: Set<string>): Promise<Answer> {
  const [pos, suppliers] = await Promise.all([ds.purchaseOrders(), ds.suppliers()]);
  let list = [...pos].sort((a, b) => b.id - a.id);
  const notes: string[] = [];
  const statuses = PO_STATUS_WORDS.filter(([re]) => re.test(n)).map(([, s]) => s);
  const today = todayIso();

  if (/\b(overdue|late|delayed|behind)\b/.test(n)) {
    list = list.filter(
      (p) => p.expectedDate && p.expectedDate < today && ["ORDERED", "PARTIALLY_RECEIVED"].includes(p.status),
    );
    notes.push("overdue");
  } else if (statuses.length) {
    // "partially received" also contains "received": keep only the most specific match
    const use = statuses.includes("PARTIALLY_RECEIVED") ? ["PARTIALLY_RECEIVED"] : statuses;
    list = list.filter((p) => use.includes(p.status));
    notes.push(use.map((s) => title(s).toLowerCase()).join("/"));
  } else if (/\b(open|pending|outstanding|incoming|expected|active)\b/.test(n)) {
    list = list.filter((p) => !CLOSED_PO.includes(p.status));
    notes.push("open");
  }

  const sup = bestNameMatches(suppliers, (s) => s.name, msg);
  if (sup.length && sup.length < suppliers.length) {
    const names = new Set(sup.map((s) => s.name));
    list = list.filter((p) => names.has(p.supplierName));
    notes.push(sup.length === 1 ? `from ${sup[0].name}` : `from ${sup.length} matching suppliers`);
  }

  const desc = notes.length ? ` (${notes.join(", ")})` : "";
  if (list.length === 0) return { text: `No purchase orders found${desc}.`, suggestions: ["Open purchase orders"] };
  const lim = limitRows(
    list.map((p) => [p.poNumber, p.supplierName, title(p.status), p.expectedDate ?? "-", qty(poOutstanding(p))]),
    10,
  );
  return {
    text: withMore(
      `**${plural(list.length, "purchase order")}**${desc}, ${qty(list.reduce((s, p) => s + poOutstanding(p), 0))} units still outstanding.`,
      lim.more,
      "purchase order",
    ),
    table: { headers: ["PO", "Supplier", "Status", "Expected", "Outstanding"], rows: lim.rows },
    suggestions: ["Overdue purchase orders", "Summarise suppliers"],
  };
}

async function suppliersAnswer(ds: DataSource, msg: Set<string>): Promise<Answer> {
  const [suppliers, pos] = await Promise.all([ds.suppliers(), ds.purchaseOrders()]);
  const matched = bestNameMatches(suppliers, (s) => s.name, msg);
  if (matched.length === 1) {
    const s = matched[0];
    const mine = pos.filter((p) => p.supplierId === s.id);
    const byStatus = PO_STATUSES.map((st) => [st, mine.filter((p) => p.status === st).length] as const).filter(
      ([, c]) => c > 0,
    );
    const outstanding = mine
      .filter((p) => !CLOSED_PO.includes(p.status))
      .reduce((sum, p) => sum + poOutstanding(p), 0);
    const products = new Set(mine.flatMap((p) => p.lines.map((l) => l.productId)));
    const recent = [...mine].sort((a, b) => b.id - a.id).slice(0, 5);
    return {
      text:
        `**${s.name}**\nContact: ${s.contactName ?? "-"} · ${s.email ?? "no email"} · ${s.phone ?? "no phone"}\n` +
        (mine.length
          ? `${plural(mine.length, "purchase order")} (${byStatus.map(([st, c]) => `${c} ${title(st).toLowerCase()}`).join(", ")}).\n` +
            `Supplies ${plural(products.size, "different product")}; ${qty(outstanding)} units still outstanding.`
          : "No purchase orders with this supplier yet."),
      table: recent.length
        ? {
            headers: ["PO", "Status", "Ordered", "Expected", "Outstanding"],
            rows: recent.map((p) => [p.poNumber, title(p.status), p.orderDate, p.expectedDate ?? "-", qty(poOutstanding(p))]),
          }
        : undefined,
    };
  }
  const list = matched.length ? matched : suppliers;
  const rows = list
    .map((s) => {
      const mine = pos.filter((p) => p.supplierId === s.id);
      const open = mine.filter((p) => !CLOSED_PO.includes(p.status));
      return { s, total: mine.length, open: open.length, out: open.reduce((sum, p) => sum + poOutstanding(p), 0) };
    })
    .sort((a, b) => b.total - a.total);
  const lim = limitRows(
    rows.map((r) => [r.s.name, r.s.contactName ?? "-", String(r.total), String(r.open), qty(r.out)]),
    12,
  );
  return {
    text: withMore(
      `**${plural(list.length, "supplier")}**${matched.length ? " match" : ""}; ${plural(pos.length, "purchase order")} in total, ${plural(pos.filter((p) => !CLOSED_PO.includes(p.status)).length, "open one")}.`,
      lim.more,
      "supplier",
    ),
    table: { headers: ["Supplier", "Contact", "POs", "Open", "Units outstanding"], rows: lim.rows },
    suggestions: ["Overdue purchase orders"],
  };
}

type CatRow = { cat: string; products: number; units: number; value: number; low: number; out: number };

async function categoryRows(ds: DataSource): Promise<{ rows: CatRow[]; sm: Map<number, StockInfo>; products: ApiProduct[] }> {
  const [products, stock] = await Promise.all([ds.products(), ds.stock()]);
  const sm = stockMap(stock);
  const by = new Map<string, CatRow>();
  for (const p of products) {
    const cat = p.category ?? "Uncategorised";
    const r = by.get(cat) ?? { cat, products: 0, units: 0, value: 0, low: 0, out: 0 };
    const s = sm.get(p.id) ?? EMPTY;
    r.products += p.active ? 1 : 0;
    r.units += s.onHand;
    r.value += s.onHand * num(p.price);
    if (p.active) {
      const lvl = levelOf(p, s);
      if (lvl === "low") r.low++;
      if (lvl === "out") r.out++;
    }
    by.set(cat, r);
  }
  return { rows: [...by.values()].sort((a, b) => b.value - a.value), sm, products };
}

const catTable = (rows: CatRow[]): Answer["table"] => ({
  headers: ["Category", "Products", "Units", "Value", "Low", "Out"],
  rows: rows.map((r) => [r.cat, String(r.products), qty(r.units), money(r.value), String(r.low), String(r.out)]),
});

async function stockByCategory(ds: DataSource, only?: string[]): Promise<Answer> {
  const { rows, sm, products } = await categoryRows(ds);
  const use = only ? rows.filter((r) => only.includes(r.cat)) : rows;
  const units = use.reduce((s, r) => s + r.units, 0);
  const value = use.reduce((s, r) => s + r.value, 0);
  if (only && only.length === 1) {
    const cat = only[0];
    const mine = products
      .filter((p) => p.category === cat && p.active)
      .map((p) => ({ p, s: sm.get(p.id) ?? EMPTY }))
      .sort((a, b) => a.s.available - b.s.available);
    return {
      text:
        `**${cat}**: ${plural(use[0]?.products ?? 0, "active product")}, **${qty(units)}** units on hand, stock value **${money(value)}**.\n` +
        `${use[0]?.low ?? 0} low on stock, ${use[0]?.out ?? 0} out of stock. Lowest stock first:`,
      table: productTable(mine.map((x) => x.p), sm, 8),
    };
  }
  return {
    text: `Stock by category: **${qty(units)}** units on hand, total value **${money(value)}**.`,
    table: catTable(use),
    suggestions: ["What is low on stock?"],
  };
}

async function stockValue(ds: DataSource, cats: string[]): Promise<Answer> {
  if (cats.length) return stockByCategory(ds, cats);
  return stockByCategory(ds);
}

async function stockOverview(ds: DataSource): Promise<Answer> {
  const { rows } = await categoryRows(ds);
  const [orders, pos] = await Promise.all([ds.orders(), ds.purchaseOrders()]);
  const units = rows.reduce((s, r) => s + r.units, 0);
  const value = rows.reduce((s, r) => s + r.value, 0);
  const products = rows.reduce((s, r) => s + r.products, 0);
  const low = rows.reduce((s, r) => s + r.low, 0);
  const out = rows.reduce((s, r) => s + r.out, 0);
  const openOrders = orders.filter((o) => OPEN_ORDER.includes(o.status)).length;
  const openPos = pos.filter((p) => !CLOSED_PO.includes(p.status)).length;
  return {
    text:
      `**Overview**\n• ${plural(products, "active product")}, **${qty(units)}** units on hand, worth **${money(value)}**\n` +
      `• **${low}** low on stock, **${out}** out of stock\n` +
      `• ${plural(openOrders, "open customer order")} (of ${orders.length})\n` +
      `• ${plural(openPos, "open purchase order")} (of ${pos.length})`,
    table: catTable(rows),
    suggestions: ["What is low on stock?", "Orders by status", "Top 5 ordered products"],
  };
}

async function ordersByStatus(ds: DataSource, includePos: boolean): Promise<Answer> {
  const orders = await ds.orders();
  const rows = ORDER_STATUSES.map((st) => [title(st), String(orders.filter((o) => o.status === st).length)]);
  if (!includePos) {
    return {
      text: `**${plural(orders.length, "customer order")}** in total.`,
      table: { headers: ["Status", "Orders"], rows },
      suggestions: ["Purchase orders by status", "Open orders"],
    };
  }
  const pos = await ds.purchaseOrders();
  const prows = PO_STATUSES.map((st) => [title(st), String(pos.filter((p) => p.status === st).length)]);
  return {
    text: `**${plural(pos.length, "purchase order")}** in total.`,
    table: { headers: ["Status", "Purchase orders"], rows: prows },
    suggestions: ["Orders by status", "Overdue purchase orders"],
  };
}

async function topProducts(ds: DataSource, n: number): Promise<Answer> {
  const orders = (await ds.orders()).filter((o) => o.status !== "CANCELLED");
  const by = new Map<number, { sku: string; name: string; qty: number; orders: number }>();
  for (const o of orders) {
    for (const l of o.lines) {
      const r = by.get(l.productId) ?? { sku: l.sku, name: l.productName, qty: 0, orders: 0 };
      r.qty += num(l.orderedQty);
      r.orders += 1;
      by.set(l.productId, r);
    }
  }
  const top = [...by.values()].sort((a, b) => b.qty - a.qty).slice(0, n);
  return {
    text: `Top **${top.length}** products by quantity ordered (cancelled orders excluded):`,
    table: {
      headers: ["#", "SKU", "Product", "Units ordered", "Orders"],
      rows: top.map((r, i) => [String(i + 1), r.sku, r.name, qty(r.qty), String(r.orders)]),
    },
  };
}

async function topCustomers(ds: DataSource, n: number): Promise<Answer> {
  const orders = (await ds.orders()).filter((o) => o.status !== "CANCELLED");
  const by = new Map<string, { orders: number; units: number }>();
  for (const o of orders) {
    const r = by.get(o.customerName) ?? { orders: 0, units: 0 };
    r.orders += 1;
    r.units += orderItemCount(o);
    by.set(o.customerName, r);
  }
  const top = [...by.entries()].sort((a, b) => b[1].orders - a[1].orders || b[1].units - a[1].units).slice(0, n);
  return {
    text: `Top **${top.length}** customers by number of orders (cancelled excluded):`,
    table: {
      headers: ["#", "Customer", "Orders", "Items"],
      rows: top.map(([name, r], i) => [String(i + 1), name, String(r.orders), qty(r.units)]),
    },
  };
}

async function productsOverview(ds: DataSource): Promise<Answer> {
  const { rows, products } = await categoryRows(ds);
  const active = products.filter((p) => p.active).length;
  return {
    text: `We have **${plural(products.length, "product")}**: ${active} active and ${products.length - active} inactive, in ${rows.length} categories.`,
    table: catTable(rows),
    suggestions: ["What is low on stock?", "Stock value by category"],
  };
}

function smallTalk(n: string): Answer | null {
  if (/^(hi|hello|hey|good (morning|afternoon|evening)|hallo)\b/.test(n)) {
    return { text: "Hello! Ask me about products, stock, orders, purchase orders or suppliers.", suggestions: SUGGESTIONS };
  }
  if (/\b(thanks|thank you|thx|cheers)\b/.test(n)) return { text: "You're welcome!" };
  if (/\b(help|what can you do|what do you do|commands|examples)\b/.test(n) || /^\?+$/.test(n)) return help();
  return null;
}

// ---------------------------------------------------------------- understanding the sentence

const ACTION_VERB =
  "(delete|remove|erase|destroy|cancel|dispatch|despatch|ship|modify|adjust|edit|update|change|increase|decrease|reduce|promote|demote|grant|revoke|set|add|create|receive|confirm|pack)";

/** Is the user telling me to DO something (instead of asking a question)? */
function isCommand(n: string): boolean {
  const lead = n.replace(/^(please|pls|can you|could you|would you|will you|i want to|i need to|i would like to|i'd like to|lets|let's|go ahead and)\s+/g, "");
  if (new RegExp(`^${ACTION_VERB}\\b`).test(lead)) return true;
  if (new RegExp(`\\b(can|could|would|will) you (please )?${ACTION_VERB}\\b`).test(n)) return true;
  if (new RegExp(`\\bi (want|need|would like) to ${ACTION_VERB}\\b`).test(n)) return true;
  if (/\b(make|give|promote|demote)\b.*\b(admin|manager|operator|permission|permissions|role)\b/.test(n)) return true;
  return false;
}

export async function answer(question: string, ds: DataSource): Promise<Answer> {
  const q = question.trim();
  if (!q) return help();
  const n = fold(q).replace(/[?!.,;]+/g, " ").replace(/\s+/g, " ").trim();
  const msg = new Set(tokens(q));
  const e: Entities = extract(q);
  const has = (re: RegExp) => re.test(n);

  if (isCommand(n)) return refuse(n);
  const talk = smallTalk(n);
  if (talk) return talk;

  if (e.orderNos.length) return orderDetail(ds, e.orderNos[0]);
  if (e.poNos.length) return poDetail(ds, e.poNos[0]);

  const qtyWords = /\b(how many|how much|stock|quantity|qty|on hand|available|left|units|do we have|in stock)\b/;
  if (e.skus.length) {
    const products = await ds.products();
    const found = products.filter((p) => e.skus.includes(p.sku.toUpperCase()));
    if (!found.length) return { text: `I can't find a product with SKU **${e.skus[0]}**.`, suggestions: SUGGESTIONS.slice(0, 3) };
    return productAnswer(ds, found, has(qtyWords) && !has(/\b(tell me about|info|detail|price)\b/) ? "stock" : "info");
  }

  if (has(/\b(out of stock|zero stock|no stock|sold out|stocked out|empty)\b/)) return lowStock(ds, "out");
  if (has(/\b(low|running low|running out|reorder|re order|restock|shortage|below)\b/) && !has(/\breorder level\b/))
    return lowStock(ds, has(/\blow\b|running|reorder|re order|restock|shortage|below/) ? "both" : "low");

  if (has(/\b(supplier|suppliers|vendor|vendors)\b/)) return suppliersAnswer(ds, msg);

  const poWords = has(/\b(purchase|purchases|po|pos|inbound|incoming|receiving)\b/) || has(/\boverdue\b/);
  if (poWords) {
    if (has(/\bby status\b|\bbreakdown\b|\bstatistics\b|\bstats\b/)) return ordersByStatus(ds, true);
    return purchaseOrdersAnswer(ds, n, msg);
  }

  if (has(/\borders?\b/)) {
    if (has(/\bby status\b|\bbreakdown\b|\bstatistics\b|\bstats\b|\bsummary\b|\breport\b/)) return ordersByStatus(ds, false);
    if (has(/\b(top|most|best|biggest|largest)\b/) && has(/\bcustomers?\b/)) return topCustomers(ds, e.topN ?? 5);
    if (has(/\b(top|most|best|biggest|popular)\b/) && has(/\b(product|item|sell|ordered)/)) return topProducts(ds, e.topN ?? 5);
    return ordersAnswer(ds, n, msg);
  }

  if (has(/\b(top|best|most|biggest)\b/) && has(/\bcustomers?\b/)) return topCustomers(ds, e.topN ?? 5);
  if (has(/\b(top|best|most|popular|bestsell\w*)\b/) && has(/\b(product|item|sell|sold|ordered|selling|popular)/)) return topProducts(ds, e.topN ?? 5);
  if (has(/\bcustomers?\b/) && !has(/\bstock\b/)) {
    const cs = await ds.customers();
    const m = bestNameMatches(cs, (c) => c.name, msg);
    if (m.length === 1) return ordersAnswer(ds, n, msg);
    return { text: `We have **${plural(cs.length, "customer")}**. Ask for “top 5 customers” or “orders for <customer name>”.`, suggestions: ["Top 5 customers"] };
  }

  const products = await ds.products();
  const cats = findCategories(products, msg);
  const byCategory = has(/\bcategor/);
  if (has(/\b(value|worth|valuation)\b/)) return stockValue(ds, byCategory ? [] : cats);
  if (byCategory) return stockByCategory(ds, cats.length ? cats : undefined);
  if (has(/\b(overview|dashboard|summary|summarise|summarize|statistics|stats|report|reports|status report|everything)\b/)) return stockOverview(ds);

  if (has(/\b(dispatched|shipped|cancelled|canceled|picked|packed|confirmed)\b/)) return ordersAnswer(ds, n, msg);

  const matched = findProducts(products, msg, false);
  if (matched.length) return productAnswer(ds, matched, has(qtyWords) ? "stock" : "info");

  if (cats.length) return stockByCategory(ds, cats);

  if (has(/\b(how many|number of|count|list|show|all)\b.*\bproducts?\b|\bproducts?\b.*\b(do we have|are there)\b|^products?$/)) {
    return productsOverview(ds);
  }
  if (has(/\b(total|all|overall|inventory|stock levels?|warehouse)\b/) || /^stock$/.test(n)) return stockOverview(ds);

  const loose = findProducts(products, msg, true);
  if (loose.length) {
    const r = await productAnswer(ds, loose, has(qtyWords) ? "stock" : "info");
    return { ...r, text: "I'm not sure exactly what you meant, but these products look related.\n" + r.text };
  }

  return {
    text:
      "Sorry, I didn't understand that. I'm a simple rule-based assistant, so I only know certain kinds of questions. Type **help** to see examples.",
    suggestions: SUGGESTIONS,
  };
}
