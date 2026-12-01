import { authFetch } from "@/lib/auth";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export type SegmentName = "VIP" | "Loyal" | "Occasional" | "At Risk";

export type SegmentSummary = {
  name: SegmentName;
  description: string;
  customerCount: number;
  avgRecencyDays: number;
  avgFrequency: number;
  avgMonetary: number;
  totalRevenue: number;
  revenueSharePct: number;
};

export type CustomerSegment = {
  customerId: number;
  name: string;
  city: string | null;
  country: string | null;
  lastOrderDate: string | null;
  recencyDays: number;
  frequency: number;
  monetary: number;
  segment: SegmentName;
};

export type CrmSegmentation = {
  asOf: string;
  method: string;
  clusters: number;
  segments: SegmentSummary[];
  customers: CustomerSegment[];
};

/** Customer segments from the backend (RFM + K-Means, computed from live orders). */
export async function getCrmSegments(): Promise<CrmSegmentation> {
  const res = await authFetch(`${API}/api/crm/segments`, { cache: "no-store" });
  if (!res.ok) throw new Error(`/api/crm/segments returned ${res.status}`);
  const data = (await res.json()) as CrmSegmentation;
  return {
    ...data,
    segments: data.segments.map((s) => ({
      ...s,
      avgMonetary: Number(s.avgMonetary),
      totalRevenue: Number(s.totalRevenue),
    })),
    customers: data.customers.map((c) => ({ ...c, monetary: Number(c.monetary) })),
  };
}

export const SEGMENT_STYLE: Record<SegmentName, { color: string; badge: string }> = {
  VIP: { color: "#7c3aed", badge: "bg-violet-50 text-violet-700 ring-violet-200" },
  Loyal: { color: "#2563eb", badge: "bg-blue-50 text-blue-700 ring-blue-200" },
  Occasional: { color: "#d97706", badge: "bg-amber-50 text-amber-700 ring-amber-200" },
  "At Risk": { color: "#dc2626", badge: "bg-red-50 text-red-700 ring-red-200" },
};
