import { Loader2 } from "lucide-react";

export function FullPageLoader() {
  return (
    <div className="grid h-screen place-items-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={28} className="animate-spin text-blue-600" />
        <p className="text-sm text-slate-500">Loading…</p>
      </div>
    </div>
  );
}
