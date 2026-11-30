"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { OrderList } from "@/components/orders/OrderList";
import { OrderDetailSheet } from "@/components/orders/OrderDetailSheet";
import { OrderFormSheet } from "@/components/orders/OrderFormSheet";
import { orders as initialOrders } from "@/data/mock";
import type { Order } from "@/types";

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [selected, setSelected] = useState<Order | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const handleAdd = (order: Order) => {
    setOrders((prev) => [order, ...prev]);
  };

  return (
    <>
      <PageHeader title="Orders" subtitle={`${orders.length} orders`} />

      <OrderList
        orders={orders}
        onOpen={setSelected}
        onAdd={() => setAddOpen(true)}
      />

      <OrderDetailSheet order={selected} onClose={() => setSelected(null)} />

      <OrderFormSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSubmit={handleAdd}
      />
    </>
  );
}
