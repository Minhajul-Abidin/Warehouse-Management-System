"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes } from "lucide-react";
import { login, useSession } from "@/lib/auth";

const demoAccounts = [
  { label: "Admin", email: "admin@wms.local", password: "Admin123!" },
  { label: "Manager", email: "manager@wms.local", password: "Manager123!" },
  { label: "Operator", email: "worker01@wms.local", password: "Worker123!" },
];

export default function LoginPage() {
  const router = useRouter();
  const { session, ready } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && session) router.replace("/");
  }, [ready, session, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      router.replace("/");
    } catch (err) {
      const msg = (err as Error).message;
      setError(
        msg.includes("Failed to fetch")
          ? "Cannot reach the server. Is the backend running?"
          : msg,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-blue-600 text-white">
            <Boxes size={22} />
          </span>
          <div className="leading-tight">
            <h1 className="text-lg font-bold text-slate-900">WMS</h1>
            <p className="text-xs text-slate-500">Sign in to continue</p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">
              Email
            </span>
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
              placeholder="you@wms.local"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">
              Password
            </span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-input"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
            Demo accounts
          </p>
          <div className="flex flex-wrap gap-2">
            {demoAccounts.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() => {
                  setEmail(a.email);
                  setPassword(a.password);
                  setError(null);
                }}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50"
              >
                {a.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Click one to fill in the form. Remove this box before a real
            deployment.
          </p>
        </div>
      </div>
    </div>
  );
}

// "use client";

// import { useEffect } from "react";
// import { useRouter } from "next/navigation";
// import { Boxes } from "lucide-react";
// import { useAuth } from "@/components/auth/AuthProvider";
// import { LoginForm } from "@/components/auth/LoginForm";

// export default function LoginPage() {
//   const { user, loading } = useAuth();
//   const router = useRouter();

//   // Already signed in → send home
//   useEffect(() => {
//     if (!loading && user) router.replace("/");
//   }, [user, loading, router]);

//   return (
//     <div className="grid min-h-screen place-items-center bg-linear-to-br from-slate-50 to-slate-100 p-4">
//       <div className="w-full max-w-md">
//         {/* Brand */}
//         <div className="mb-8 text-center">
//           <span className="inline-grid h-14 w-14 place-items-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
//             <Boxes size={28} />
//           </span>
//           <h1 className="mt-4 text-2xl font-bold text-slate-900">
//             Welcome back
//           </h1>
//           <p className="mt-1 text-sm text-slate-500">
//             Sign in to your WMS account
//           </p>
//         </div>

//         {/* Card */}
//         <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl md:p-8">
//           <LoginForm />
//         </div>

//         {/* Demo hint */}
//         <p className="mt-6 text-center text-xs text-slate-400">
//           Demo mode — any email + password (min 4 chars) works
//         </p>
//       </div>
//     </div>
//   );
// }
