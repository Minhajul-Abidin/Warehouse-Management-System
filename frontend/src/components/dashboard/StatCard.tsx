import type { LucideIcon } from "lucide-react";

type Tone = "blue" | "emerald" | "amber" | "red";

const toneMap: Record<Tone, { bg: string; icon: string; ring: string }> = {
  blue: { bg: "bg-blue-50", icon: "text-blue-600", ring: "ring-blue-100" },
  emerald: {
    bg: "bg-emerald-50",
    icon: "text-emerald-600",
    ring: "ring-emerald-100",
  },
  amber: { bg: "bg-amber-50", icon: "text-amber-600", ring: "ring-amber-100" },
  red: { bg: "bg-red-50", icon: "text-red-600", ring: "ring-red-100" },
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "blue",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: Tone;
}) {
  const t = toneMap[tone];
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ring-1 ${t.bg} ${t.ring}`}
        >
          <Icon size={20} className={t.icon} />
        </span>
      </div>
    </div>
  );
}
