import { authFetch } from "@/lib/auth";
import type { Product, StockMovement } from "@/types";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

async function get<T>(path: string): Promise<T> {
  const res = await authFetch(`${API}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json();
}

type ApiProduct = { id: number; sku: string; name: string; reorderLevel: number | null; category: string | null; price: number | string; costPrice: number | string | null; unit: string | null; active: boolean };
type ApiStock = { productId: number; binCode: string; onHand: number; reserved: number };
type ApiMovement = {
  id: number;
  productId: number;
  sku: string;
  type: string;
  quantity: number;
  userId: number | null;
  createdAt: string;
};

export async function getProducts(): Promise<Product[]> {
  const [products, stock] = await Promise.all([
    get<ApiProduct[]>("/api/products"),
    get<ApiStock[]>("/api/stock"),
  ]);
  return products.map((p): Product => {
    const rows = stock.filter((s) => s.productId === p.id);
    const onHand = rows.reduce((sum, s) => sum + s.onHand, 0);
    const available = rows.reduce((sum, s) => sum + s.onHand - s.reserved, 0);
    const reorder = p.reorderLevel ?? 0;
    const status: Product["status"] =
      onHand <= 0 ? "out-of-stock" : reorder > 0 && available <= reorder ? "low-stock" : "in-stock";
    return {
      id: String(p.id),
      name: p.name,
      sku: p.sku,
      category: p.category ?? "Uncategorised",
      qty: onHand,
      price: Number(p.price),
      costPrice: Number(p.costPrice ?? 0),
      unit: p.unit ?? "PCS",
      active: p.active,
      reorderLevel: reorder,
      location: rows.filter((s) => s.onHand > 0).map((s) => s.binCode).join(", ") || "-",
      status,
    };
  });
}

const typeMap: Record<string, StockMovement["type"]> = {
  RECEIPT: "in",
  TRANSFER_IN: "adjustment",
  PICK: "out",
  TRANSFER_OUT: "adjustment",
  ADJUSTMENT: "adjustment",
};

export async function getMovements(): Promise<StockMovement[]> {
  const [movements, products] = await Promise.all([
    get<ApiMovement[]>("/api/stock/movements"),
    get<ApiProduct[]>("/api/products"),
  ]);
  const names = new Map(products.map((p) => [p.id, p.name]));
  const users = await getUsers().catch(() => [] as UserInfo[]);
  const userNames = new Map(users.map((u) => [u.id, u.name]));
  return movements.map((m): StockMovement => {
    const type = typeMap[m.type] ?? "adjustment";
    return {
      id: `m${m.id}`,
      productName: names.get(m.productId) ?? m.sku,
      type,
      qty: m.quantity,
      date: m.createdAt.slice(0, 10),
      user: m.userId ? (userNames.get(m.userId) ?? `User ${m.userId}`) : "-",
    };
  });
}

export type Dashboard = {
  activeProducts: number;
  totalOnHand: number;
  totalReserved: number;
  ordersByStatus: Record<string, number>;
  purchaseOrdersByStatus: Record<string, number>;
  openPickTasks: number;
  lowStock: {
    productId: number;
    sku: string;
    name: string;
    onHand: number;
    available: number;
    reorderLevel: number;
  }[];
};

export function getDashboard(): Promise<Dashboard> {
  return get<Dashboard>("/api/dashboard");
}

export type OrderSummary = {
  id: number;
  orderNumber: string;
  customerName: string;
  status: string;
  orderDate: string;
  itemCount: number;
};

type ApiOrder = {
  id: number;
  orderNumber: string;
  customerName: string;
  status: string;
  orderDate: string;
  lines: { orderedQty: number }[];
};

export async function getRecentOrders(limit = 6): Promise<OrderSummary[]> {
  const orders = await get<ApiOrder[]>("/api/orders");
  return orders
    .sort((a, b) => b.id - a.id)
    .slice(0, limit)
    .map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      status: o.status,
      orderDate: o.orderDate,
      itemCount: o.lines.reduce((sum, l) => sum + l.orderedQty, 0),
    }));
}

export type OrderDetail = {
  id: number;
  orderNumber: string;
  customerName: string;
  status: string;
  orderDate: string;
  itemCount: number;
  lines: { productId: number; sku: string; productName: string; orderedQty: number }[];
  pickLines: { id: number; sku: string; binCode: string; requestedQty: number; pickedQty: number }[];
};

export async function getOrders(): Promise<OrderDetail[]> {
  const orders = await get<Omit<OrderDetail, "itemCount">[]>("/api/orders");
  return orders
    .sort((a, b) => b.id - a.id)
    .map((o) => ({ ...o, itemCount: o.lines.reduce((sum, l) => sum + l.orderedQty, 0) }));
}

export type SupplierInfo = {
  id: number;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
};

export const getSuppliers = () => get<SupplierInfo[]>("/api/suppliers");

export type BinInfo = { id: number; code: string; zoneName: string };
export type UserInfo = { id: number; name: string; role: string };

export const getBins = () => get<BinInfo[]>("/api/bins");
export const getUsers = () => get<UserInfo[]>("/api/users");

export async function adjustStock(
  productId: number,
  binId: number,
  newOnHand: number,
  userId: number | null,
) {
  const res = await authFetch(`${API}/api/stock/adjust`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, binId, newOnHand, userId }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body;
}

export type CustomerInfo = {
  id: number;
  name: string;
  contact: string | null;
  deliveryAddress: string | null;
};

export const getCustomers = () => get<CustomerInfo[]>("/api/customers");

async function post<T>(path: string, payload?: unknown): Promise<T> {
  const res = await authFetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((body as { error?: string }).error ?? `Request failed (${res.status})`);
  }
  return body as T;
}

export const createOrder = (
  customerId: number,
  createdById: number | null,
  lines: { productId: number; quantity: number }[],
) => post<{ id: number }>("/api/orders", { customerId, createdById, lines });

export const confirmOrder = (id: number) => post<{ id: number }>(`/api/orders/${id}/confirm`);
export const cancelOrder = (id: number) => post<{ id: number }>(`/api/orders/${id}/cancel`);

export type ProductInput = {
  sku: string;
  name: string;
  category: string | null;
  price: number;
  costPrice: number;
  reorderLevel: number;
  unit: string;
  active: boolean;
};

export const createProduct = (input: ProductInput) => post<{ id: number }>("/api/products", input);

export async function updateProduct(id: number, input: ProductInput) {
  const res = await authFetch(`${API}/api/products/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `Request failed (${res.status})`);
  return body as { id: number };
}

// ===== Fulfilment (pick / pack / dispatch) and purchase orders =====
export const completePick = (taskId: number, userId: number | null) =>
  post<{ id: number }>(`/api/pick-tasks/${taskId}/complete`, { userId });
export const packOrder = (orderId: number, packageCount: number, userId: number | null) =>
  post<unknown>(`/api/orders/${orderId}/pack`, { packageCount, userId });
export const dispatchOrder = (orderId: number, carrier: string, trackingNumber: string, userId: number | null) =>
  post<unknown>(`/api/orders/${orderId}/dispatch`, { carrier, trackingNumber, userId });

export type PurchaseOrderInfo = {
  id: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  status: "DRAFT" | "ORDERED" | "PARTIALLY_RECEIVED" | "RECEIVED" | "CANCELLED";
  orderDate: string;
  expectedDate: string | null;
  lines: {
    id: number;
    productId: number;
    sku: string;
    productName: string;
    orderedQty: number;
    receivedQty: number;
    outstandingQty: number;
  }[];
};
export type ProductOption = { id: number; sku: string; name: string; active: boolean };

export const getPurchaseOrders = async () =>
  (await get<PurchaseOrderInfo[]>("/api/purchase-orders")).sort((a, b) => b.id - a.id);
export const getProductOptions = () => get<ProductOption[]>("/api/products");
export const createPurchaseOrder = (
  supplierId: number,
  expectedDate: string | null,
  createdById: number | null,
  lines: { productId: number; quantity: number }[],
) => post<{ id: number }>("/api/purchase-orders", { supplierId, expectedDate, createdById, lines });
export const placePurchaseOrder = (id: number) => post<unknown>(`/api/purchase-orders/${id}/order`);
export const cancelPurchaseOrder = (id: number) => post<unknown>(`/api/purchase-orders/${id}/cancel`);
export const receivePurchaseOrder = (
  id: number,
  receivedById: number | null,
  lines: { productId: number; binId: number | null; acceptedQty: number; rejectedQty: number }[],
) => post<unknown>(`/api/purchase-orders/${id}/receive`, { receivedById, lines });
