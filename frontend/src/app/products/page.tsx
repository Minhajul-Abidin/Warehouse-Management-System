"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProductList } from "@/components/products/ProductList";
import { ProductFormSheet } from "@/components/products/ProductFormSheet";
import { getProducts } from "@/lib/api";
import type { Product } from "@/types";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const load = useCallback(() => {
    return getProducts()
      .then((p) => {
        setProducts(p);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setSheetOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setSheetOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={`${products.length} SKUs in inventory`}
      />

      {error && (
        <p className="mb-4 text-sm text-red-600">
          Backend not reachable: {error}
        </p>
      )}

      <ProductList products={products} onEdit={openEdit} onAdd={openAdd} />

      <ProductFormSheet
        key={sheetOpen ? `form-${editing?.id ?? "new"}` : "closed"}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSaved={load}
        initial={editing}
      />
    </>
  );
}
