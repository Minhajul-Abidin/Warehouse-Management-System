"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { InvoiceListClient } from "@/components/billing/InvoiceListClient";
import { getOrders, getProducts, type OrderDetail } from "@/lib/api";
import type { Invoice, Product } from "@/types";

const TAX_RATE = 0.19;
const PAYMENT_TERM_DAYS = 30;

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; invoices: Invoice[] };

export default function BillingPage() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [orders, products] = await Promise.all([
          getOrders(),
          getProducts(),
        ]);
        if (cancelled) return;

        const productMap = new Map(products.map((p) => [p.id, p]));
        const invoices = orders
          .filter((o) => o.status !== "CANCELLED" && o.status !== "DRAFT")
          .map((o) => deriveInvoice(o, productMap));

        setState({ kind: "ready", invoices });
      } catch (e) {
        if (cancelled) return;
        setState({
          kind: "error",
          message: e instanceof Error ? e.message : "Failed to load invoices",
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (state.kind === "loading") {
    return (
      <>
        <PageHeader title="Billing" subtitle="Loading invoices…" />
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading invoices…
        </div>
      </>
    );
  }

  if (state.kind === "error") {
    return (
      <>
        <PageHeader title="Billing" subtitle="Failed to load" />
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {state.message}
        </div>
      </>
    );
  }

  const { invoices } = state;
  const unpaid = invoices.filter((i) => i.status !== "paid").length;
  const total = invoices.reduce((s, inv) => {
    const sub = inv.lines.reduce((t, l) => t + l.qty * l.price, 0);
    return s + sub + sub * inv.taxRate;
  }, 0);

  return (
    <>
      <PageHeader
        title="Billing"
        subtitle={`${invoices.length} invoices · ${unpaid} outstanding · $${total.toFixed(2)} billed`}
      />
      <InvoiceListClient invoices={invoices} />
    </>
  );
}

function deriveInvoice(
  order: OrderDetail,
  products: Map<string, Product>,
): Invoice {
  const lines = order.lines.map((l) => {
    const product = products.get(String(l.productId));
    return {
      name: l.productName,
      sku: l.sku,
      qty: l.orderedQty,
      price: product?.price ?? 0,
    };
  });

  const issuedAt = order.orderDate.slice(0, 10);

  return {
    id: `INV-${order.orderNumber}`,
    orderId: order.orderNumber,
    customer: order.customerName,
    email: "—",
    issuedAt,
    dueAt: addDays(issuedAt, PAYMENT_TERM_DAYS),
    // Dispatched orders count as paid; unpaid ones past the due date are overdue.
    status:
      order.status === "DISPATCHED"
        ? "paid"
        : addDays(issuedAt, PAYMENT_TERM_DAYS) < new Date().toISOString().slice(0, 10)
          ? "overdue"
          : "unpaid",
    lines,
    taxRate: TAX_RATE,
  };
}

function addDays(iso: string, days: number): string {
  const datePart = iso.slice(0, 10);
  const d = new Date(`${datePart}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
