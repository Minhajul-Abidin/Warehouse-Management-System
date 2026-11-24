"use client";

import { useEffect } from "react";
import { X, Mail, Phone, Clock, User, Tag } from "lucide-react";
import type { Supplier } from "@/types";

export function SupplierDetailSheet({
  supplier,
  onClose,
}: {
  supplier: Supplier | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!supplier) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [supplier, onClose]);

  if (!supplier) return null;

  const perf = supplier.onTimePct;
  const perfTone =
    perf >= 95
      ? "text-emerald-600 bg-emerald-50 ring-emerald-200"
      : perf >= 85
        ? "text-amber-600 bg-amber-50 ring-amber-200"
        : "text-red-600 bg-red-50 ring-red-200";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full flex-col rounded-t-2xl bg-white shadow-xl md:max-w-lg md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Supplier ${supplier.name}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-slate-900 md:text-lg">
              {supplier.name}
            </h2>
            <p className="text-xs text-slate-500">{supplier.category}</p>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6">
          {/* Status + performance */}
          <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Status
              </p>
              <p
                className={`mt-0.5 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                  supplier.active
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-slate-100 text-slate-600 ring-slate-200"
                }`}
              >
                {supplier.active ? "Active" : "Inactive"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                On-time
              </p>
              <p
                className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 text-sm font-semibold ring-1 ring-inset ${perfTone}`}
              >
                {perf}%
              </p>
            </div>
          </div>

          {/* Contact info */}
          <h3 className="mb-2 text-sm font-semibold text-slate-900">Contact</h3>
          <ul className="space-y-3 text-sm">
            <Row
              icon={<User size={16} />}
              label="Contact"
              value={supplier.contact}
            />
            <Row
              icon={<Mail size={16} />}
              label="Email"
              value={supplier.email}
            />
            <Row
              icon={<Phone size={16} />}
              label="Phone"
              value={supplier.phone}
            />
          </ul>

          {/* Details */}
          <h3 className="mb-2 mt-5 text-sm font-semibold text-slate-900">
            Details
          </h3>
          <ul className="space-y-3 text-sm">
            <Row
              icon={<Tag size={16} />}
              label="Category"
              value={supplier.category}
            />
            <Row
              icon={<Clock size={16} />}
              label="Lead time"
              value={`${supplier.leadTimeDays} days`}
            />
          </ul>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-4 py-3 md:px-6 md:py-4">
          <button
            onClick={onClose}
            className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 md:w-auto md:float-right"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <li className="flex items-center gap-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="truncate text-sm font-medium text-slate-900">{value}</p>
      </div>
    </li>
  );
}
