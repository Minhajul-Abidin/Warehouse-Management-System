import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { Invoice } from "@/types";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#0f172a",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  brand: { fontSize: 20, fontFamily: "Helvetica-Bold", color: "#2563eb" },
  brandSub: { fontSize: 9, color: "#64748b", marginTop: 2 },
  title: { fontSize: 24, fontFamily: "Helvetica-Bold", textAlign: "right" },
  meta: { textAlign: "right", marginTop: 4, color: "#475569" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#64748b",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  value: { fontSize: 10 },
  table: { marginTop: 10 },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 3,
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    color: "#475569",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  colName: { flex: 4 },
  colSku: { flex: 2, color: "#64748b" },
  colQty: { flex: 1, textAlign: "right" },
  colPrice: { flex: 2, textAlign: "right" },
  colTotal: { flex: 2, textAlign: "right" },
  totals: { marginTop: 16, alignItems: "flex-end" },
  totalRow: {
    flexDirection: "row",
    width: 180,
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  totalLabel: { color: "#475569" },
  grandTotal: {
    flexDirection: "row",
    width: 180,
    justifyContent: "space-between",
    paddingTop: 8,
    marginTop: 6,
    borderTopWidth: 2,
    borderTopColor: "#2563eb",
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
    color: "#2563eb",
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    fontSize: 8,
    color: "#94a3b8",
    textAlign: "center",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 8,
  },
  statusBadge: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 3,
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
  },
});

const statusColor: Record<Invoice["status"], { bg: string; fg: string }> = {
  paid: { bg: "#dcfce7", fg: "#166534" },
  unpaid: { bg: "#fef3c7", fg: "#92400e" },
  overdue: { bg: "#fee2e2", fg: "#991b1b" },
};

export function InvoicePDF({ invoice }: { invoice: Invoice }) {
  const subtotal = invoice.lines.reduce((s, l) => s + l.qty * l.price, 0);
  const tax = subtotal * invoice.taxRate;
  const total = subtotal + tax;
  const status = statusColor[invoice.status];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>WMS</Text>
            <Text style={styles.brandSub}>Warehouse Management System</Text>
            <Text style={styles.brandSub}>Main Warehouse · Berlin, DE</Text>
          </View>
          <View>
            <Text style={styles.title}>INVOICE</Text>
            <Text style={styles.meta}>{invoice.id}</Text>
            <View style={{ alignItems: "flex-end", marginTop: 6 }}>
              <Text
                style={[
                  styles.statusBadge,
                  { backgroundColor: status.bg, color: status.fg },
                ]}
              >
                {invoice.status}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Bill To</Text>
            <Text style={[styles.value, { fontFamily: "Helvetica-Bold" }]}>
              {invoice.customer}
            </Text>
            <Text style={[styles.value, { color: "#475569" }]}>
              {invoice.email}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Details</Text>
            <Text style={styles.value}>Order: {invoice.orderId}</Text>
            <Text style={styles.value}>Issued: {invoice.issuedAt}</Text>
            <Text style={styles.value}>Due: {invoice.dueAt}</Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colName}>Item</Text>
            <Text style={styles.colSku}>SKU</Text>
            <Text style={styles.colQty}>Qty</Text>
            <Text style={styles.colPrice}>Price</Text>
            <Text style={styles.colTotal}>Total</Text>
          </View>
          {invoice.lines.map((line, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={styles.colName}>{line.name}</Text>
              <Text style={styles.colSku}>{line.sku}</Text>
              <Text style={styles.colQty}>{line.qty}</Text>
              <Text style={styles.colPrice}>${line.price.toFixed(2)}</Text>
              <Text style={styles.colTotal}>
                ${(line.qty * line.price).toFixed(2)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text>${subtotal.toFixed(2)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>
              Tax ({(invoice.taxRate * 100).toFixed(0)}%)
            </Text>
            <Text>${tax.toFixed(2)}</Text>
          </View>
          <View style={styles.grandTotal}>
            <Text>Total</Text>
            <Text>${total.toFixed(2)}</Text>
          </View>
        </View>

        <Text style={styles.footer}>
          Thank you for your business · Payment due within 30 days · WMS Invoice{" "}
          {invoice.id}
        </Text>
      </Page>
    </Document>
  );
}
