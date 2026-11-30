"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { MovementFeed } from "@/components/stock/MovementFeed";
import { RecordMovementSheet } from "@/components/stock/RecordMovementSheet";
import { stockMovements as initialMovements } from "@/data/mock";
import type { StockMovement } from "@/types";

export default function StockPage() {
  const [movements, setMovements] = useState<StockMovement[]>(initialMovements);
  const [sheetOpen, setSheetOpen] = useState(false);

  const handleSubmit = (m: StockMovement) => {
    setMovements((prev) => [m, ...prev]);
  };

  return (
    <>
      <PageHeader
        title="Stock"
        subtitle={`${movements.length} movements tracked`}
      />

      <MovementFeed movements={movements} onRecord={() => setSheetOpen(true)} />

      <RecordMovementSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleSubmit}
      />
    </>
  );
}
