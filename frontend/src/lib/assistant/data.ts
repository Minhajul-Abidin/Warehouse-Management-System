import { authFetch } from "@/lib/auth";
import type { DataSource } from "./types";

const API = "http://localhost:8080";

async function get<T>(path: string): Promise<T> {
  const res = await authFetch(`${API}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json();
}

/** Read-only: only GET requests, there is no code path here that changes anything. */
export const backendData: DataSource = {
  products: () => get("/api/products"),
  stock: () => get("/api/stock"),
  orders: () => get("/api/orders"),
  purchaseOrders: () => get("/api/purchase-orders"),
  suppliers: () => get("/api/suppliers"),
  customers: () => get("/api/customers"),
};
