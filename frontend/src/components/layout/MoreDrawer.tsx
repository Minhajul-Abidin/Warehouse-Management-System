"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, Boxes, LogOut } from "lucide-react";
import type { NavItem } from "./nav-config";
import { moreMenuNav, sidebarNav } from "./nav-config";
import { useLocalStorage } from "@/lib/use-local-storage";
import { useAuth } from "@/components/auth/AuthProvider";

export function MoreDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, logout } = useAuth();

  const pathname = usePathname();

  const [settings] = useLocalStorage<{ name?: string; role?: string }>(
    "wms-settings",
    {},
  );
  // const name = settings.name ?? "John Doe";
  // const role = settings.role ?? "Warehouse Manager";

  const name = settings.name ?? user?.name ?? "User";
  const role = settings.role ?? user?.role ?? "Warehouse Manager";

  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 lg:hidden ${
        open ? "" : "pointer-events-none"
      }`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl transition-transform duration-200 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="More navigation"
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-white">
              <Boxes size={18} />
            </span>
            <span className="text-sm font-bold text-slate-900">WMS</span>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Main
          </p>
          <ul className="space-y-1">
            {sidebarNav.slice(0, 4).map((item) => (
              <li key={item.href}>
                <DrawerLink
                  item={item}
                  active={
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href)
                  }
                  onClick={onClose}
                />
              </li>
            ))}
          </ul>

          <p className="mt-4 px-3 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            More
          </p>
          <ul className="space-y-1">
            {moreMenuNav.map((item) => (
              <li key={item.href}>
                <DrawerLink
                  item={item}
                  active={pathname.startsWith(item.href)}
                  onClick={onClose}
                />
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-slate-200 p-3">
          <div className="flex items-center gap-3 rounded-lg p-2">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">
                {name}
              </p>
              <p className="truncate text-xs text-slate-500">{role}</p>
            </div>
            <button
              onClick={() => {
                onClose();
                logout();
              }}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

function DrawerLink({
  item,
  active,
  onClick,
}: {
  item: NavItem;
  active: boolean;
  onClick: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onClick}
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
        active
          ? "bg-blue-50 text-blue-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      <Icon size={18} strokeWidth={active ? 2.4 : 2} />
      <span>{item.label}</span>
    </Link>
  );
}
