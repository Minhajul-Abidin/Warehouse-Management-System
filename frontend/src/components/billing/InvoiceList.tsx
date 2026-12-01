"use client";

import { useMemo, useState } from "react";
import { pdf } from "@react-pdf/renderer";
import { Search, Download, Loader2 } from "lucide-react";
import type { Invoice } from "@/types";
import { InvoicePDF } from "./InvoicePDF";

type FilterKey = "all" | Invoice["status"];

const filters: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "paid", label: "Paid" },
  { key: "unpaid", label: "Unpaid" },
  { key: "overdue", label: "Overdue" },
];

const statusStyles: Record<Invoice["status"], string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  unpaid: "bg-amber-50 text-amber-700 ring-amber-200",
  overdue: "bg-red-50 text-red-700 ring-red-200",
};

const PAGE_SIZE = 50;

/** Builds the PDF only when the user clicks (building one per row on load froze the page). */
function PdfButton({ invoice, className, label }: { invoice: Invoice; className: string; label: string }) {
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const blob = await pdf(<InvoicePDF invoice={invoice} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${invoice.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" onClick={download} disabled={busy} className={className}>
      {busy ? (
        <>
          <Loader2 size={13} className="animate-spin" /> Preparing
        </>
      ) : (
        <>
          <Download size={13} /> {label}
        </>
      )}
    </button>
  );
}

function invoiceTotal(inv: Invoice) {
  const sub = inv.lines.reduce((s, l) => s + l.qty * l.price, 0);
  return sub + sub * inv.taxRate;
}

export function InvoiceList({ invoices }: { invoices: Invoice[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (filter !== "all" && inv.status !== filter) return false;
      if (!q) return true;
      return (
        inv.id.toLowerCase().includes(q) ||
        inv.customer.toLowerCase().includes(q) ||
        inv.orderId.toLowerCase().includes(q)
      );
    });
  }, [invoices, query, filter]);
  const visible = filtered.slice(0, limit);

  return (
    <>
      <div className="relative mb-4 md:max-w-sm">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE_SIZE);
          }}
          placeholder="Search invoice, customer, or order…"
          className="form-input pl-9"
          type="search"
        />
      </div>

      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {filters.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => {
                setFilter(f.key);
                setLimit(PAGE_SIZE);
              }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors ${
                active
                  ? "bg-blue-600 text-white ring-blue-600"
                  : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-900">
            No invoices found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try a different search or filter.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {visible.map((inv) => (
              <li
                key={inv.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {inv.customer}
                    </p>
                    <p className="text-xs text-slate-500">
                      {inv.id} · {inv.issuedAt}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${statusStyles[inv.status]}`}
                  >
                    {inv.status}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">
                    ${invoiceTotal(inv).toFixed(2)}
                  </p>
                  <PdfButton
                    invoice={inv}
                    label="PDF"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-70"
                  />
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Issued</th>
                  <th className="px-4 py-3">Due</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {inv.id}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{inv.customer}</td>
                    <td className="px-4 py-3 text-slate-600">{inv.orderId}</td>
                    <td className="px-4 py-3 text-slate-500">{inv.issuedAt}</td>
                    <td className="px-4 py-3 text-slate-500">{inv.dueAt}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      ${invoiceTotal(inv).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${statusStyles[inv.status]}`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <PdfButton
                        invoice={inv}
                        label="Download"
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-70"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filtered.length > visible.length && (
            <div className="mt-4 flex flex-col items-center gap-2">
              <p className="text-xs text-slate-500">
                Showing {visible.length} of {filtered.length} invoices
              </p>
              <button
                type="button"
                onClick={() => setLimit((n) => n + PAGE_SIZE)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
              >
                Show more
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
