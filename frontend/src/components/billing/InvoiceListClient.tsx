"use client";

import dynamic from "next/dynamic";
import type { Invoice } from "@/types";

const InvoiceList = dynamic(
  () => import("./InvoiceList").then((mod) => mod.InvoiceList),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading invoices…
      </div>
    ),
  },
);

export function InvoiceListClient({ invoices }: { invoices: Invoice[] }) {
  return <InvoiceList invoices={invoices} />;
}
