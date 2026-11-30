import { PageHeader } from "@/components/layout/PageHeader";
import { InvoiceListClient } from "@/components/billing/InvoiceListClient";
import { invoices } from "@/data/mock";

export default function BillingPage() {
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
