"use client";

import { useMemo, useState } from "react";
import { Search, ChevronRight } from "lucide-react";
import type { OrderDetail } from "@/lib/api";
import { OrderStatusBadge } from "@/components/ui/OrderStatusBadge";

const filters: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "NEW", label: "New" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PICKED", label: "Picked" },
  { key: "PACKED", label: "Packed" },
  { key: "DISPATCHED", label: "Dispatched" },
  { key: "CANCELLED", label: "Cancelled" },
];

export function OrderList({
  orders,
  onOpen,
}: {
  orders: OrderDetail[];
  onOpen: (o: OrderDetail) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== "all" && o.status !== filter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q)
      );
    });
  }, [orders, query, filter]);

  return (
    <>
      {/* Search */}
      <div className="relative mb-4 md:max-w-sm">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search order number or customer…"
          className="form-input pl-9"
          type="search"
        />
      </div>

      {/* Filter chips */}
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {filters.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors ${
                active
                  ? "bg-blue-600 text-white ring-blue-600"
                  : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-900">No orders found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try a different filter or search.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {filtered.map((o) => (
              <li key={o.id}>
                <button
                  onClick={() => onOpen(o)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm active:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {o.customerName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {o.orderNumber} · {o.orderDate}
                      </p>
                    </div>
                    <OrderStatusBadge status={o.status} />
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <p className="text-xs text-slate-500">
                      {o.itemCount} items
                    </p>
                    <ChevronRight size={16} className="text-slate-400" />
                  </div>
                </button>
              </li>
            ))}
          </ul>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((o) => (
                  <tr
                    key={o.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => onOpen(o)}
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {o.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {o.customerName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{o.itemCount}</td>
                    <td className="px-4 py-3 text-slate-500">{o.orderDate}</td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={o.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpen(o);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50"
                      >
                        Open <ChevronRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

// "use client";

// import { useMemo, useState } from "react";
// import { Search, ChevronRight, Plus } from "lucide-react";
// import type { Order, OrderStatus } from "@/types";
// import { StatusBadge } from "@/components/ui/StatusBadge";

// type FilterKey = "all" | OrderStatus;

// const filters: { key: FilterKey; label: string }[] = [
//   { key: "all", label: "All" },
//   { key: "pending", label: "Pending" },
//   { key: "processing", label: "Processing" },
//   { key: "shipped", label: "Shipped" },
//   { key: "delivered", label: "Delivered" },
//   { key: "cancelled", label: "Cancelled" },
// ];

// export function OrderList({
//   orders,
//   onOpen,
//   onAdd,
// }: {
//   orders: Order[];
//   onOpen: (o: Order) => void;
//   onAdd: () => void;
// }) {
//   const [query, setQuery] = useState("");
//   const [filter, setFilter] = useState<FilterKey>("all");

//   const filtered = useMemo(() => {
//     const q = query.trim().toLowerCase();
//     return orders.filter((o) => {
//       if (filter !== "all" && o.status !== filter) return false;
//       if (!q) return true;
//       return (
//         o.id.toLowerCase().includes(q) || o.customer.toLowerCase().includes(q)
//       );
//     });
//   }, [orders, query, filter]);

//   return (
//     <>
//       {/* Toolbar */}
//       <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
//         <div className="relative md:max-w-sm md:flex-1">
//           <Search
//             size={16}
//             className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
//           />
//           <input
//             value={query}
//             onChange={(e) => setQuery(e.target.value)}
//             placeholder="Search order ID or customer…"
//             className="form-input pl-9"
//             type="search"
//           />
//         </div>

//         <button
//           onClick={onAdd}
//           className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 md:py-2"
//         >
//           <Plus size={16} /> Add order
//         </button>
//       </div>

//       {/* Filter chips */}
//       <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
//         {filters.map((f) => {
//           const active = filter === f.key;
//           return (
//             <button
//               key={f.key}
//               onClick={() => setFilter(f.key)}
//               className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors ${
//                 active
//                   ? "bg-blue-600 text-white ring-blue-600"
//                   : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
//               }`}
//             >
//               {f.label}
//             </button>
//           );
//         })}
//       </div>

//       {/* Empty */}
//       {filtered.length === 0 ? (
//         <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
//           <p className="text-sm font-medium text-slate-900">No orders found</p>
//           <p className="mt-1 text-sm text-slate-500">
//             Try a different filter or search.
//           </p>
//         </div>
//       ) : (
//         <>
//           {/* Mobile cards */}
//           <ul className="space-y-3 md:hidden">
//             {filtered.map((o) => (
//               <li key={o.id}>
//                 <button
//                   onClick={() => onOpen(o)}
//                   className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm active:bg-slate-50"
//                 >
//                   <div className="flex items-start justify-between gap-3">
//                     <div className="min-w-0">
//                       <p className="truncate text-sm font-semibold text-slate-900">
//                         {o.customer}
//                       </p>
//                       <p className="text-xs text-slate-500">
//                         {o.id} · {o.createdAt}
//                       </p>
//                     </div>
//                     <StatusBadge status={o.status} />
//                   </div>
//                   <div className="mt-3 flex items-center justify-between">
//                     <p className="text-xs text-slate-500">{o.items} items</p>
//                     <div className="flex items-center gap-2">
//                       <span className="text-sm font-semibold text-slate-900">
//                         ${o.total.toFixed(2)}
//                       </span>
//                       <ChevronRight size={16} className="text-slate-400" />
//                     </div>
//                   </div>
//                 </button>
//               </li>
//             ))}
//           </ul>

//           {/* Desktop table */}
//           <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
//             <table className="w-full text-left text-sm">
//               <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
//                 <tr>
//                   <th className="px-4 py-3">Order</th>
//                   <th className="px-4 py-3">Customer</th>
//                   <th className="px-4 py-3">Items</th>
//                   <th className="px-4 py-3">Total</th>
//                   <th className="px-4 py-3">Date</th>
//                   <th className="px-4 py-3">Status</th>
//                   <th className="px-4 py-3 text-right">View</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-slate-100">
//                 {filtered.map((o) => (
//                   <tr
//                     key={o.id}
//                     className="cursor-pointer hover:bg-slate-50"
//                     onClick={() => onOpen(o)}
//                   >
//                     <td className="px-4 py-3 font-medium text-slate-900">
//                       {o.id}
//                     </td>
//                     <td className="px-4 py-3 text-slate-700">{o.customer}</td>
//                     <td className="px-4 py-3 text-slate-600">{o.items}</td>
//                     <td className="px-4 py-3 font-semibold text-slate-900">
//                       ${o.total.toFixed(2)}
//                     </td>
//                     <td className="px-4 py-3 text-slate-500">{o.createdAt}</td>
//                     <td className="px-4 py-3">
//                       <StatusBadge status={o.status} />
//                     </td>
//                     <td className="px-4 py-3 text-right">
//                       <button
//                         onClick={(e) => {
//                           e.stopPropagation();
//                           onOpen(o);
//                         }}
//                         className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50"
//                       >
//                         Open <ChevronRight size={14} />
//                       </button>
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </>
//       )}
//     </>
//   );
// }
