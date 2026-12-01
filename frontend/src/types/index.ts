export type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  qty: number;
  price: number;
  costPrice?: number;
  unit?: string;
  active?: boolean;
  reorderLevel: number;
  location: string;
  status: "in-stock" | "low-stock" | "out-of-stock";
};

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type OrderLine = {
  productId: string;
  name: string;
  sku: string;
  qty: number;
  price: number;
};

export type Order = {
  id: string;
  customer: string;
  status: OrderStatus;
  items: number; // total item count (kept for the list view)
  total: number;
  createdAt: string;
  lines: OrderLine[];
};

export type StockMovement = {
  id: string;
  productName: string;
  type: "in" | "out" | "adjustment";
  qty: number;
  date: string;
  user: string;
};

export type Supplier = {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  category: string;
  leadTimeDays: number;
  onTimePct: number; // 0–100
  active: boolean;
};

export type InvoiceLine = {
  name: string;
  sku: string;
  qty: number;
  price: number;
};

export type Invoice = {
  id: string;
  orderId: string;
  customer: string;
  email: string;
  issuedAt: string;
  dueAt: string;
  status: "paid" | "unpaid" | "overdue";
  lines: InvoiceLine[];
  taxRate: number;
};
