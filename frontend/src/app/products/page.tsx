"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProductList } from "@/components/products/ProductList";
import { ProductFormSheet } from "@/components/products/ProductFormSheet";
import { products as initialProducts } from "@/data/mock";
import type { Product } from "@/types";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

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

      <ProductList products={products} onEdit={openEdit} onAdd={openAdd} />

      <ProductFormSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        initial={editing}
      />
    </>
  );
}
