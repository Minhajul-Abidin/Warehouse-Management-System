"use client";

import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Save, User, Bell, Palette, Warehouse } from "lucide-react";
import { roleLabel, useSession } from "@/lib/auth";
import { PageHeader } from "@/components/layout/PageHeader";
import { useLocalStorage } from "@/lib/use-local-storage";

type Settings = {
  emailNotif: boolean;
  lowStockAlert: boolean;
  orderNotif: boolean;
  compact: boolean;
  warehouseName: string;
  location: string;
  timezone: string;
};

const defaults: Settings = {
  emailNotif: true,
  lowStockAlert: true,
  orderNotif: false,
  compact: false,
  warehouseName: "Main Warehouse",
  location: "Berlin, DE",
  timezone: "Europe/Berlin",
};

const STORAGE_KEY = "wms-settings";

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

export default function SettingsPage() {
  const [stored, setStored] = useLocalStorage<Settings>(STORAGE_KEY, defaults);
  const [draft, setDraft] = useState<Settings | null>(null);
  const [saved, setSaved] = useState(false);
  const { session } = useSession();
  const user = session?.user;

  // Display the draft (unsaved edits) if present, otherwise the stored values
  const settings: Settings = draft ?? stored;

  // Auto-clear "Saved!" indicator
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(t);
  }, [saved]);

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setDraft({ ...settings, [key]: value });
    setSaved(false);
  };

  const save = () => {
    setStored(settings);
    setDraft(null);
    setSaved(true);
  };

  const reset = () => {
    setStored(defaults);
    setDraft(null);
    setSaved(false);
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Preferences & configuration" />

      <div className="mx-auto max-w-3xl space-y-4">
        {/* Profile: who is logged in */}
        <Section
          title="Profile"
          description="The account you are signed in with"
          icon={User}
        >
          {user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-blue-600 text-lg font-semibold text-white">
                  {initials(user.name) || "?"}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">{user.name}</p>
                  <p className="truncate text-sm text-slate-500">{user.email}</p>
                </div>
              </div>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <Info label="Role" value={roleLabel(user.role)} />
                <Info label="Account status" value={user.active ? "Active" : "Disabled"} />
                <Info label="User ID" value={`#${user.id}`} />
                <Info
                  label="Session expires"
                  value={new Date(session.expiresMs).toLocaleString()}
                />
              </dl>
              <p className="text-xs text-slate-500">
                Name, email and role are managed by an administrator.
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Not signed in.</p>
          )}
        </Section>

        {/* Notifications */}
        <Section
          title="Notifications"
          description="Choose what you're notified about"
          icon={Bell}
        >
          <div className="divide-y divide-slate-100">
            <ToggleRow
              label="Email notifications"
              description="Receive important updates by email"
              checked={settings.emailNotif}
              onChange={(v) => update("emailNotif", v)}
            />
            <ToggleRow
              label="Low stock alerts"
              description="When products reach their reorder level"
              checked={settings.lowStockAlert}
              onChange={(v) => update("lowStockAlert", v)}
            />
            <ToggleRow
              label="Order updates"
              description="When order status changes"
              checked={settings.orderNotif}
              onChange={(v) => update("orderNotif", v)}
            />
          </div>
        </Section>

        {/* Appearance */}
        <Section
          title="Appearance"
          description="How the app looks and feels"
          icon={Palette}
        >
          <ToggleRow
            label="Compact mode"
            description="Tighter spacing in lists and tables"
            checked={settings.compact}
            onChange={(v) => update("compact", v)}
          />
        </Section>

        {/* Warehouse */}
        <Section
          title="Warehouse"
          description="Your facility details"
          icon={Warehouse}
        >
          <div className="space-y-4">
            <Field label="Warehouse name">
              <input
                value={settings.warehouseName}
                onChange={(e) => update("warehouseName", e.target.value)}
                className="form-input"
              />
            </Field>
            <Field label="Location">
              <input
                value={settings.location}
                onChange={(e) => update("location", e.target.value)}
                className="form-input"
              />
            </Field>
            <Field label="Timezone">
              <select
                value={settings.timezone}
                onChange={(e) => update("timezone", e.target.value)}
                className="form-input"
              >
                <option value="Europe/Berlin">Europe/Berlin</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/New_York">America/New_York</option>
                <option value="America/Los_Angeles">America/Los_Angeles</option>
                <option value="Asia/Tokyo">Asia/Tokyo</option>
              </select>
            </Field>
          </div>
        </Section>

        {/* Actions */}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            onClick={reset}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset to defaults
          </button>
          <button
            onClick={save}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Save size={16} /> {saved ? "Saved!" : "Save changes"}
          </button>
        </div>
      </div>
    </>
  );
}

/* ---------- Helper components ---------- */

function Section({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description?: string;
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-start gap-3 border-b border-slate-200 px-4 py-3 md:px-5 md:py-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
          <Icon size={18} />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 md:text-base">
            {title}
          </h2>
          {description && (
            <p className="text-xs text-slate-500">{description}</p>
          )}
        </div>
      </header>
      <div className="px-4 py-4 md:px-5 md:py-5">{children}</div>
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-slate-900">{value}</dd>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900">{label}</p>
        {description && <p className="text-xs text-slate-500">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-blue-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}
