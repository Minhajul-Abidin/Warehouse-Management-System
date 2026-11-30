"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { OrderList } from "@/components/orders/OrderList";
import { OrderDetailSheet } from "@/components/orders/OrderDetailSheet";
import { orders } from "@/data/mock";
import type { Order } from "@/types";

export default function OrdersPage() {
  const [selected, setSelected] = useState<Order | null>(null);

  return (
    <>
      <PageHeader title="Orders" subtitle={`${orders.length} orders`} />

      <OrderList orders={orders} onOpen={setSelected} />

      <OrderDetailSheet order={selected} onClose={() => setSelected(null)} />
    </>
  );
}
