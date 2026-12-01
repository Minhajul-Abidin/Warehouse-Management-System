"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { MovementFeed } from "@/components/stock/MovementFeed";
import { RecordMovementSheet } from "@/components/stock/RecordMovementSheet";
import { getMovements } from "@/lib/api";
import type { StockMovement } from "@/types";

export default function StockPage() {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const reload = useCallback(() => {
    getMovements()
      .then(setMovements)
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return (
    <>
      <PageHeader
        title="Stock"
        subtitle={`${movements.length} movements tracked`}
      />

      {error && (
        <p className="mb-4 text-sm text-red-600">
          Backend not reachable: {error}
        </p>
      )}

      <MovementFeed movements={movements} onRecord={() => setSheetOpen(true)} />

      <RecordMovementSheet
        key={sheetOpen ? "open" : "closed"}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onRecorded={reload}
      />
    </>
  );
}
