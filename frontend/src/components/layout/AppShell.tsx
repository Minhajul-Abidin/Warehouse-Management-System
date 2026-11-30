"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { FullPageLoader } from "@/components/ui/FullPageLoader";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { BottomNav } from "./BottomNav";
import { MoreDrawer } from "./MoreDrawer";

const FULL_BLEED = ["/ai"];
const AUTH_ROUTES = ["/login"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();

  const isAuthRoute = AUTH_ROUTES.includes(pathname);
  const fullBleed = FULL_BLEED.includes(pathname);

  useEffect(() => {
    if (isAuthRoute || loading) return;
    if (!user) router.replace("/login");
  }, [user, loading, isAuthRoute, router]);

  if (isAuthRoute) return <>{children}</>;

  const ready = !loading && !!user;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

        <main
          className={
            fullBleed
              ? "flex flex-1 flex-col overflow-hidden"
              : "flex-1 overflow-y-auto px-4 pb-24 pt-4 md:px-6 md:pt-6 lg:pb-6"
          }
        >
          {fullBleed ? (
            children
          ) : (
            <div className="mx-auto w-full max-w-7xl">{children}</div>
          )}
        </main>
      </div>

      <BottomNav onMoreClick={() => setDrawerOpen(true)} />
      <MoreDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      {!ready && (
        <div className="fixed inset-0 z-100">
          <FullPageLoader />
        </div>
      )}
    </div>
  );
}
