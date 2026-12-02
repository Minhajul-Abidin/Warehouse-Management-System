"use client";

import { Menu, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { logout, roleLabel, useSession } from "@/lib/auth";

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const router = useRouter();
  const { session } = useSession();
  const user = session?.user;
  const initials = user
    ? user.name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

  return (
    <header className="z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 md:h-16 md:px-6">
      {/* Hamburger — mobile only */}

      <button
        type="button"
        onClick={onMenuClick}
        className="grid touch-target place-items-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={22} />
      </button>

      {/* Brand — mobile only */}
      <div className="flex items-center gap-2 lg:hidden">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-sm text-white">
          📦
        </span>
        <span className="text-sm font-bold text-slate-900">WMS</span>
      </div>

      <div className="hidden flex-1 lg:block" />
      <div className="flex-1 lg:hidden" />

      {/* Search — tablet+ */}
      {/* <div className="relative hidden md:block">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          placeholder="Search products, orders…"
          className="h-9 w-56 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 xl:w-72"
        />
      </div> */}

      {/* Notifications */}
      {/* <button
        type="button"
        className="relative grid touch-target place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
        aria-label="Notifications"
      >
        <Bell size={20} />
      </button> */}

      {/* Signed-in user */}
      {user && (
        <div className="hidden items-center gap-2 lg:flex">
          <span
            className="grid h-9 w-9 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700"
            title={`${user.name} (${roleLabel(user.role)})`}
          >
            {initials}
          </span>
        </div>
      )}

      {/* Log out */}
      <button
        type="button"
        onClick={() => {
          logout();
          router.replace("/login");
        }}
        className="grid touch-target place-items-center rounded-lg text-slate-600 hover:bg-slate-100"
        aria-label="Log out"
        title="Log out"
      >
        <LogOut size={20} />
      </button>
    </header>
  );
}
