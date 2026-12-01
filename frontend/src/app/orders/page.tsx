"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { OrderList } from "@/components/orders/OrderList";
import { OrderDetailSheet } from "@/components/orders/OrderDetailSheet";
import { NewOrderSheet } from "@/components/orders/NewOrderSheet";
import { getOrders, type OrderDetail } from "@/lib/api";
import { canManage, useSession } from "@/lib/auth";

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [selected, setSelected] = useState<OrderDetail | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { session } = useSession();
  const canCreate = canManage(session?.user.role);

  const load = useCallback(() => {
    return getOrders()
      .then((o) => {
        setOrders(o);
        setError(null);
        // keep the open sheet in sync with the refreshed data
        setSelected((cur) =>
          cur ? (o.find((x) => x.id === cur.id) ?? null) : null,
        );
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle={`${orders.length} orders`}
        actions={
          canCreate ? (
            <button
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus size={16} /> New order
            </button>
          ) : undefined
        }
      />

      {error && (
        <p className="mb-4 text-sm text-red-600">
          Backend not reachable: {error}
        </p>
      )}

      <OrderList orders={orders} onOpen={setSelected} />

      <OrderDetailSheet
        order={selected}
        onClose={() => setSelected(null)}
        onChanged={load}
      />

      <NewOrderSheet
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={load}
      />
    </>
  );
}

// "use client";

// import { useState } from "react";
// import { PageHeader } from "@/components/layout/PageHeader";
// import { OrderList } from "@/components/orders/OrderList";
// import { OrderDetailSheet } from "@/components/orders/OrderDetailSheet";
// import { OrderFormSheet } from "@/components/orders/OrderFormSheet";
// import { orders as initialOrders } from "@/data/mock";
// import type { Order } from "@/types";

// export default function OrdersPage() {
//   const [orders, setOrders] = useState<Order[]>(initialOrders);
//   const [selected, setSelected] = useState<Order | null>(null);
//   const [addOpen, setAddOpen] = useState(false);

//   const handleAdd = (order: Order) => {
//     setOrders((prev) => [order, ...prev]);
//   };

//   return (
//     <>
//       <PageHeader title="Orders" subtitle={`${orders.length} orders`} />

//       <OrderList
//         orders={orders}
//         onOpen={setSelected}
//         onAdd={() => setAddOpen(true)}
//       />

//       <OrderDetailSheet order={selected} onClose={() => setSelected(null)} />

//       <OrderFormSheet
//         open={addOpen}
//         onClose={() => setAddOpen(false)}
//         onSubmit={handleAdd}
//       />
//     </>
//   );
// }
