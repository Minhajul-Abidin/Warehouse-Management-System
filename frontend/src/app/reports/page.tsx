import { PageHeader } from "@/components/layout/PageHeader";
import { RevenueChart } from "@/components/reports/RevenueChart";
import { CategoryChart } from "@/components/reports/CategoryChart";
import { TopProducts } from "@/components/reports/TopProducts";

export default function ReportsPage() {
  return (
    <>
      <PageHeader title="Reports" subtitle="Performance overview" />

      {/* KPI row */}
      <div className="mb-4 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <KPI label="Revenue (7d)" value="$35,850" trend="+12.4%" positive />
        <KPI label="Orders (7d)" value="150" trend="+8.2%" positive />
        <KPI label="Avg Order" value="$239" trend="+3.1%" positive />
        <KPI label="Fulfillment" value="94.2%" trend="-0.8%" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RevenueChart />
        </div>
        <TopProducts />
        <div className="lg:col-span-3">
          <CategoryChart />
        </div>
      </div>
    </>
  );
}

function KPI({
  label,
  value,
  trend,
  positive,
}: {
  label: string;
  value: string;
  trend: string;
  positive?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-xl font-bold text-slate-900 md:text-2xl">
        {value}
      </p>
      <p
        className={`mt-1 text-xs font-medium ${
          positive ? "text-emerald-600" : "text-red-600"
        }`}
      >
        {trend} vs. prior week
      </p>
    </div>
  );
}
