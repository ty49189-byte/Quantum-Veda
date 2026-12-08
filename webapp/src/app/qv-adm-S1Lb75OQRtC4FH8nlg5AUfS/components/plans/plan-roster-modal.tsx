"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Users,
  Search,
  Copy,
  Check,
  Download,
  X,
  User,
  Layers,
  ShieldCheck,
} from "lucide-react";
import type {
  LivePlan,
  LivePurchase,
  LiveUser,
  EnrolledStudent,
} from "./plans-types";
import {
  formatSimpleDate,
  getEnrolledStudentsForPlan,
} from "./plans-types";

export type { EnrolledStudent };
export { formatSimpleDate, getEnrolledStudentsForPlan };

export interface PlanRosterModalProps {
  plan: LivePlan | null;
  isOpen?: boolean;
  onClose: () => void;
  students?: EnrolledStudent[];
  purchases?: LivePurchase[];
  users?: LiveUser[];
}

export function PlanRosterModal({
  plan,
  isOpen,
  onClose,
  students,
  purchases = [],
  users = [],
}: PlanRosterModalProps) {
  const [rosterSearch, setRosterSearch] = useState<string>("");
  const [rosterSourceFilter, setRosterSourceFilter] = useState<string>("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Reset filters when plan changes
  useEffect(() => {
    setRosterSearch("");
    setRosterSourceFilter("all");
  }, [plan?.id]);

  // Close modal on Escape key press
  useEffect(() => {
    if (!plan && isOpen === false) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [plan, isOpen, onClose]);

  // Compute enrolled students for this plan if not explicitly supplied
  const allStudents = useMemo(() => {
    if (!plan) return [];
    if (students && Array.isArray(students)) return students;
    return getEnrolledStudentsForPlan(plan, purchases, users);
  }, [plan, students, purchases, users]);

  // Source category counts with safe string comparisons
  const sourceCounts = useMemo(() => {
    return {
      all: allStudents.length,
      subcollection: allStudents.filter(
        (c) => (c.source || "").toLowerCase() === "subcollection"
      ).length,
      purchase: allStudents.filter(
        (c) => (c.source || "").toLowerCase() === "purchase"
      ).length,
      entitlement: allStudents.filter(
        (c) => (c.source || "").toLowerCase() === "entitlement"
      ).length,
    };
  }, [allStudents]);

  // Filtered students in modal
  const filteredStudents = useMemo(() => {
    let list = allStudents;
    if (rosterSourceFilter !== "all") {
      list = list.filter(
        (c) =>
          (c.source || "").toLowerCase() === (rosterSourceFilter || "").toLowerCase()
      );
    }
    if ((rosterSearch || "").trim()) {
      const q = (rosterSearch || "").toLowerCase().trim();
      list = list.filter(
        (c) =>
          (c.userId || "").toLowerCase().includes(q) ||
          (c.name || "").toLowerCase().includes(q) ||
          (c.email || "").toLowerCase().includes(q) ||
          Boolean(c.phone && (c.phone || "").toLowerCase().includes(q)) ||
          Boolean(c.orderId && (c.orderId || "").toLowerCase().includes(q)) ||
          Boolean(c.paymentId && (c.paymentId || "").toLowerCase().includes(q)) ||
          Boolean(c.status && (c.status || "").toLowerCase().includes(q)) ||
          Boolean(c.sourceLabel && (c.sourceLabel || "").toLowerCase().includes(q))
      );
    }
    return list;
  }, [allStudents, rosterSourceFilter, rosterSearch]);

  const handleCopy = (text: string, key: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2000);
  };

  const handleExportStudentsCsv = () => {
    if (!filteredStudents.length || !plan) return;
    const headers = [
      "Track ID",
      "Track Title",
      "Student User ID",
      "Student Name",
      "Student Email",
      "Contact Phone",
      "Enrollment Source",
      "Order ID",
      "Payment ID",
      "Status",
      "Enrolled At",
    ];

    const rows = filteredStudents.map((c) => [
      `"${String(plan.id || "").replace(/"/g, '""')}"`,
      `"${String(plan.title || plan.id || "").replace(/"/g, '""')}"`,
      `"${String(c.userId || "").replace(/"/g, '""')}"`,
      `"${String(c.name || "").replace(/"/g, '""')}"`,
      `"${String(c.email || "").replace(/"/g, '""')}"`,
      `"${String(c.phone || "").replace(/"/g, '""')}"`,
      `"${String(c.sourceLabel || "").replace(/"/g, '""')}"`,
      `"${String(c.orderId || "").replace(/"/g, '""')}"`,
      `"${String(c.paymentId || "").replace(/"/g, '""')}"`,
      `"${String(c.status || "").replace(/"/g, '""')}"`,
      `"${String(c.enrolledAt || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `student-roster-${String(plan.id || "track").toLowerCase()}-${Date.now()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyAllUids = () => {
    if (!filteredStudents.length) return;
    const uids = filteredStudents
      .map((c) => (c.userId || "").trim())
      .filter(Boolean)
      .join(", ");
    handleCopy(uids, "all_uids");
  };

  // If closed or no plan provided, do not render
  if (!plan || isOpen === false) {
    return null;
  }

  const TABS = [
    { id: "all", label: `All (${sourceCounts.all})` },
    {
      id: "subcollection",
      label: `Subcollection (${sourceCounts.subcollection})`,
    },
    {
      id: "purchase",
      label: `Purchases (${sourceCounts.purchase})`,
    },
    {
      id: "entitlement",
      label: `Profiles (${sourceCounts.entitlement})`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-150 font-mono select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="bg-black border border-white/20 p-6 w-full max-w-4xl max-h-[85vh] flex flex-col relative shadow-2xl">
        {/* Plasma Orange Corner Accents */}
        <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[var(--color-plasma-orange)]" />
        <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[var(--color-plasma-orange)]" />
        <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[var(--color-plasma-orange)]" />
        <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[var(--color-plasma-orange)]" />

        {/* Modal Header */}
        <div className="flex justify-between items-start border-b border-white/10 pb-4 mb-4">
          <div>
            <div className="text-[10px] text-cyan-400 uppercase tracking-widest font-bold flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              STUDENT ENROLLMENT ROSTER • TRACK #{plan.id}
            </div>
            <h3 className="text-base font-bold text-white uppercase tracking-tight mt-0.5">
              {plan.title || plan.id}
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Live verified student list linked to Firestore subcollection{" "}
              <code className="text-cyan-300">plans/{plan.id}/enrollments</code> and verified orders.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 border border-white/20 text-zinc-400 hover:text-white hover:border-white transition-colors cursor-pointer"
            title="Close Roster"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar: Search, Filters, and Export */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
          {/* Search by User ID or Name or Email */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={rosterSearch}
              onChange={(e) => setRosterSearch(e.target.value)}
              placeholder="Filter students by User ID, name, email..."
              className="bg-black border border-white/20 pl-8 pr-7 py-1.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-cyan-400 rounded-none w-64 md:w-80 font-mono"
              autoFocus
            />
            {rosterSearch && (
              <button
                type="button"
                onClick={() => setRosterSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Source Filter Tabs & Export */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex border border-white/15 text-[10px] uppercase">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRosterSourceFilter(tab.id)}
                  className={`px-2.5 py-1 cursor-pointer transition-colors ${
                    rosterSourceFilter === tab.id
                      ? "bg-white text-black font-bold"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyAllUids}
              disabled={!filteredStudents.length}
              className="px-2.5 py-1 border border-white/20 text-[10px] uppercase hover:bg-white hover:text-black transition-colors cursor-pointer inline-flex items-center gap-1 disabled:opacity-40"
              title="Copy all User IDs as a comma-separated list"
            >
              {copiedKey === "all_uids" ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span>Copied UIDs</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy UIDs</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportStudentsCsv}
              disabled={!filteredStudents.length}
              className="px-2.5 py-1 border border-white/20 text-[10px] uppercase hover:bg-white hover:text-black transition-colors cursor-pointer inline-flex items-center gap-1 disabled:opacity-40"
              title="Export Student Roster to CSV"
            >
              <Download className="w-3 h-3" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Students Table */}
        <div className="flex-1 overflow-auto mt-2">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-zinc-400 text-[10px] uppercase bg-black sticky top-0 z-10">
                <th className="py-2.5 px-3">Student User ID</th>
                <th className="py-2.5 px-3">Student Name & Email</th>
                <th className="py-2.5 px-3">Enrollment Source</th>
                <th className="py-2.5 px-3">Order / Payment ID</th>
                <th className="py-2.5 px-3">Enrolled Date</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((c) => {
                const isCopied = copiedKey === `user_${c.userId}`;
                const isOrderCopied = Boolean(c.orderId && copiedKey === `order_${c.orderId}`);

                return (
                  <tr
                    key={c.userId}
                    className="border-b border-white/5 hover:bg-white/[0.03] transition-colors"
                  >
                    {/* Student User ID Column */}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 font-mono">
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border border-cyan-500/40 bg-cyan-950/30 text-cyan-300 font-mono text-[11px] font-bold tracking-tight"
                          title={`User ID: ${c.userId}`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                          <span className="truncate max-w-[140px]">{c.userId}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(c.userId || "", `user_${c.userId}`)}
                          title="Copy User ID"
                          className="p-1 text-zinc-500 hover:text-cyan-300 transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Student Name & Email */}
                    <td className="py-2.5 px-3">
                      <div className="space-y-0.5">
                        <div className="text-white font-bold text-xs flex items-center gap-1">
                          <User className="w-2.5 h-2.5 text-zinc-500" />
                          <span>{c.name || "Student"}</span>
                        </div>
                        <div
                          className="text-[10px] text-zinc-400 font-mono truncate max-w-[200px]"
                          title={c.email || "—"}
                        >
                          {c.email || "—"}
                        </div>
                        {c.phone && (
                          <div className="text-[9px] text-zinc-500 font-mono">
                            Tel: {c.phone}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Enrollment Source Badge */}
                    <td className="py-2.5 px-3">
                      {(c.source || "").toLowerCase() === "subcollection" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-cyan-500/40 bg-cyan-500/10 text-cyan-300">
                          <Layers className="w-2.5 h-2.5" />
                          Subcollection (plans/.../enrollments)
                        </span>
                      ) : (c.source || "").toLowerCase() === "purchase" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-emerald-500/40 bg-emerald-500/10 text-emerald-300">
                          <Check className="w-2.5 h-2.5" />
                          Verified Order
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-amber-500/40 bg-amber-500/10 text-amber-300">
                          <ShieldCheck className="w-2.5 h-2.5" />
                          Profile Entitlement
                        </span>
                      )}
                    </td>

                    {/* Order / Payment ID */}
                    <td className="py-2.5 px-3 font-mono text-[11px]">
                      {c.orderId ? (
                        <div className="flex items-center gap-1 text-zinc-300">
                          <span className="truncate max-w-[130px]">{c.orderId}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(String(c.orderId), `order_${c.orderId}`)}
                            title="Copy Order ID"
                            className="text-zinc-500 hover:text-white p-0.5 cursor-pointer"
                          >
                            {isOrderCopied ? (
                              <Check className="w-2.5 h-2.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-2.5 h-2.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>

                    {/* Enrolled Date */}
                    <td className="py-2.5 px-3 font-mono text-[11px] text-zinc-400 tabular-nums">
                      {formatSimpleDate(c.enrolledAt)}
                    </td>

                    {/* Status */}
                    <td className="py-2.5 px-3 text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-emerald-500/30 bg-emerald-950/20 text-emerald-400">
                        {c.status || "enrolled"}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-zinc-500 text-xs">
                    <Users className="w-6 h-6 text-zinc-600 mx-auto mb-2" />
                    <div className="uppercase font-bold tracking-wider text-zinc-400">
                      No students matched filter
                    </div>
                    {rosterSearch && (
                      <div className="text-[11px] text-zinc-600 mt-1">
                        Query: &ldquo;{rosterSearch}&rdquo;
                      </div>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Modal Footer */}
        <div className="mt-4 pt-3 border-t border-white/10 flex justify-between items-center text-xs">
          <span className="text-[10px] text-zinc-400">
            Showing <strong className="text-white font-mono">{filteredStudents.length}</strong> of{" "}
            <strong className="text-white font-mono">{allStudents.length}</strong> enrolled students
          </span>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white text-black font-bold text-xs uppercase hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors cursor-pointer rounded-none"
          >
            DISMISS
          </button>
        </div>
      </div>
    </div>
  );
}
export default PlanRosterModal;
