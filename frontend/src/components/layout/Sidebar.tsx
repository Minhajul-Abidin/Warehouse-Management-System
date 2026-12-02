"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes } from "lucide-react";
import { sidebarNav, navForRole } from "./nav-config";
import { useLocalStorage } from "@/lib/use-local-storage";
import { roleLabel, useSession } from "@/lib/auth";

export function Sidebar() {
  const pathname = usePathname();
  const [settings] = useLocalStorage<{ name?: string; role?: string }>(
    "wms-settings",
    {},
  );
  const { session } = useSession();
  const name = session?.user.name ?? settings.name ?? "Guest";
  const role = session ? roleLabel(session.user.role) : (settings.role ?? "");

  return (
    <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:h-full lg:flex-col">
      <div className="flex h-16 items-center border-b border-slate-200 px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-600 text-white">
            <Boxes size={20} />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold text-slate-900">WMS</p>
            <p className="text-xs text-slate-500">Warehouse</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-1">
          {navForRole(sidebarNav, session?.user.role).map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon size={18} strokeWidth={isActive ? 2.4 : 2} />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="flex items-center gap-3 rounded-lg p-2">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
            {name
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900">
              {name}
            </p>
            <p className="truncate text-xs text-slate-500">{role}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

// "use client";

// import Link from "next/link";
// import { usePathname } from "next/navigation";
// import { Boxes, LogOut } from "lucide-react";
// import { sidebarNav } from "./nav-config";
// import { useAuth } from "@/components/auth/AuthProvider";
// import { useLocalStorage } from "@/lib/use-local-storage";

// export function Sidebar() {
//   const pathname = usePathname();
//   const { user, logout } = useAuth();
//   const [settings] = useLocalStorage<{ name?: string; role?: string }>(
//     "wms-settings",
//     {},
//   );
//   const name = settings.name ?? user?.name ?? "User";
//   const role = settings.role ?? user?.role ?? "Warehouse Manager";
//   const initials = name
//     .split(" ")
//     .map((n) => n[0])
//     .slice(0, 2)
//     .join("")
//     .toUpperCase();

//   return (
//     <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:h-full lg:flex-col">
//       <div className="flex h-16 items-center border-b border-slate-200 px-6">
//         <Link href="/" className="flex items-center gap-2">
//           <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-600 text-white">
//             <Boxes size={20} />
//           </span>
//           <div className="leading-tight">
//             <p className="text-sm font-bold text-slate-900">WMS</p>
//             <p className="text-xs text-slate-500">Warehouse</p>
//           </div>
//         </Link>
//       </div>

//       <nav className="flex-1 overflow-y-auto p-3">
//         <ul className="space-y-1">
//           {sidebarNav.map((item) => {
//             const isActive =
//               item.href === "/"
//                 ? pathname === "/"
//                 : pathname.startsWith(item.href);
//             const Icon = item.icon;
//             return (
//               <li key={item.href}>
//                 <Link
//                   href={item.href}
//                   className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
//                     isActive
//                       ? "bg-blue-50 text-blue-700"
//                       : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
//                   }`}
//                 >
//                   <Icon size={18} strokeWidth={isActive ? 2.4 : 2} />
//                   <span>{item.label}</span>
//                 </Link>
//               </li>
//             );
//           })}
//         </ul>
//       </nav>

//       <div className="border-t border-slate-200 p-3">
//         <div className="flex items-center gap-3 rounded-lg p-2">
//           <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
//             {initials}
//           </div>
//           <div className="min-w-0 flex-1">
//             <p className="truncate text-sm font-medium text-slate-900">
//               {name}
//             </p>
//             <p className="truncate text-xs text-slate-500">{role}</p>
//           </div>
//           <button
//             onClick={logout}
//             className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
//             aria-label="Sign out"
//             title="Sign out"
//           >
//             <LogOut size={15} />
//           </button>
//         </div>
//       </div>
//     </aside>
//   );
// }
