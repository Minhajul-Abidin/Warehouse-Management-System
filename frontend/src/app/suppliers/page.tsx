"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { SupplierList } from "@/app/suppliers/SupplierList";
import { SupplierDetailSheet } from "@/app/suppliers/SupplierDetailSheet";
import { suppliers } from "@/data/mock";
import type { Supplier } from "@/types";

export default function SuppliersPage() {
  const [selected, setSelected] = useState<Supplier | null>(null);

  const activeCount = suppliers.filter((s) => s.active).length;

  return (
    <>
      <PageHeader
        title="Suppliers"
        subtitle={`${activeCount} active · ${suppliers.length} total`}
      />

      <SupplierList suppliers={suppliers} onOpen={setSelected} />

      <SupplierDetailSheet
        supplier={selected}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
