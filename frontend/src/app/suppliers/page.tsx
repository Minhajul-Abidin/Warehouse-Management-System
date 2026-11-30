"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { SupplierList } from "@/app/suppliers/SupplierList";
import { SupplierDetailSheet } from "@/app/suppliers/SupplierDetailSheet";
import { getSuppliers, type SupplierInfo } from "@/lib/api";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<SupplierInfo[]>([]);
  const [selected, setSelected] = useState<SupplierInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSuppliers()
      .then(setSuppliers)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <>
      <PageHeader title="Suppliers" subtitle={`${suppliers.length} suppliers`} />

      {error && (
        <p className="mb-4 text-sm text-red-600">Backend not reachable: {error}</p>
      )}

      <SupplierList suppliers={suppliers} onOpen={setSelected} />

      <SupplierDetailSheet
        supplier={selected}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
