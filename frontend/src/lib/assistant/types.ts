// Shapes of what the backend returns (only the fields the assistant uses).

export type ApiProduct = {
  id: number;
  sku: string;
  name: string;
  unit: string | null;
  reorderLevel: number | string | null;
  active: boolean;
  category: string | null;
  price: number | string;
};

export type ApiStock = {
  productId: number;
  sku: string;
  productName: string;
  binCode: string;
  onHand: number | string;
  reserved: number | string;
  available: number | string;
};

export type ApiOrderLine = {
  productId: number;
  sku: string;
  productName: string;
  orderedQty: number | string;
};

export type ApiOrder = {
  id: number;
  orderNumber: string;
  customerName: string;
  status: string;
  orderDate: string;
  lines: ApiOrderLine[];
  pickLines?: { requestedQty: number | string; pickedQty: number | string }[];
};

export type ApiPoLine = {
  productId: number;
  sku: string;
  productName: string;
  orderedQty: number | string;
  receivedQty: number | string;
  outstandingQty: number | string;
};

export type ApiPurchaseOrder = {
  id: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  status: string;
  orderDate: string;
  expectedDate: string | null;
  lines: ApiPoLine[];
};

export type ApiSupplier = {
  id: number;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
};

export type ApiCustomer = {
  id: number;
  name: string;
  contact: string | null;
  deliveryAddress: string | null;
};

/** Where the assistant gets its data. The real one calls the backend; tests use fake data. */
export interface DataSource {
  products(): Promise<ApiProduct[]>;
  stock(): Promise<ApiStock[]>;
  orders(): Promise<ApiOrder[]>;
  purchaseOrders(): Promise<ApiPurchaseOrder[]>;
  suppliers(): Promise<ApiSupplier[]>;
  customers(): Promise<ApiCustomer[]>;
}

export type Answer = {
  /** Plain text. **double stars** mean bold. */
  text: string;
  table?: { headers: string[]; rows: string[][] };
  suggestions?: string[];
};
