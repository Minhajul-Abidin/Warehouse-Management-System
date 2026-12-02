"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { BottomNav } from "./BottomNav";
import { MoreDrawer } from "./MoreDrawer";
import { useSession } from "@/lib/auth";
import { isPageAllowed } from "./nav-config";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { session, ready } = useSession();
  const onLoginPage = pathname === "/login";
  // Operators may not open manager-only pages (for example by typing /billing).
  const denied =
    ready && !!session && !isPageAllowed(pathname, session.user.role);

  useEffect(() => {
    if (ready && !session && !onLoginPage) router.replace("/login");
  }, [ready, session, onLoginPage, router]);

  useEffect(() => {
    if (denied) router.replace("/");
  }, [denied, router]);

  if (onLoginPage) return <>{children}</>;

  const blocked = !ready || !session || denied;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenuClick={() => setDrawerOpen(true)} />

        <main className="flex-1 overflow-y-auto px-4 pb-24 pt-4 md:px-6 md:pt-6 lg:pb-6">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>

      <BottomNav onMoreClick={() => setDrawerOpen(true)} />

      <MoreDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      {blocked && (
        <div className="fixed inset-0 z-100 grid place-items-center bg-slate-50">
          <div className="flex flex-col items-center gap-3">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            <p className="text-sm text-slate-500">Loading…</p>
          </div>
        </div>
      )}
    </div>
  );
}
