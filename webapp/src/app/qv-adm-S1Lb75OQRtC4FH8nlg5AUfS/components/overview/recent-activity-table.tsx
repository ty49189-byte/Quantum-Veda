"use client";

import * as React from "react";
import { useMemo } from "react";
import {
  Activity,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  User,
  RefreshCw,
} from "lucide-react";
import {
  AdminTab,
  LivePurchase,
  LiveMetrics,
  LiveUser,
  extractPurchaseAmount,
} from "./types";

export interface RecentActivityTableProps {
  purchases?: LivePurchase[];
  metrics?: LiveMetrics | null;
  users?: LiveUser[];
  isLoading?: boolean;
  onNavigateTab?: (tab: AdminTab) => void;
  className?: string;
  maxRows?: number;
}

import {
  formatDateSafe,
  formatTimeSafe,
  formatInr,
} from "../shared/admin-utils";

export { formatDateSafe, formatTimeSafe, formatInr };

export function RecentActivityTable({
  purchases = [],
  metrics = null,
  users = [],
  isLoading = false,
  onNavigateTab,
  className = "",
  maxRows = 6,
}: RecentActivityTableProps) {
  // Build lookup map for users by id, uid, or userId
  const userMap = useMemo(() => {
    const map = new Map<string, LiveUser>();
    if (users && users.length > 0) {
      for (const u of users) {
        if (u.id) map.set(u.id, u);
        if (u.uid) map.set(u.uid, u);
        if (u.userId) map.set(u.userId, u);
      }
    }
    return map;
  }, [users]);

  // Aggregate recent purchases from either metrics.recentPurchases or purchases array
  const displayPurchases = useMemo(() => {
    const source =
      metrics?.recentPurchases && metrics.recentPurchases.length > 0
        ? metrics.recentPurchases
        : purchases;
    return source.slice(0, maxRows);
  }, [metrics?.recentPurchases, purchases, maxRows]);

  return (
    <div
      className={`border border-white/10 bg-zinc-950/70 p-4 transition-all duration-200 ${className}`}
    >
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-sm bg-emerald-500/10 border border-emerald-500/20">
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                RECENT TRANSACTION AUDIT LOG
              </h3>
              <span className="px-1.5 py-0.2 text-[9px] font-mono uppercase border border-emerald-500/30 text-emerald-400 bg-emerald-950/30">
                LIVE
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
              Settled payments, tuition deposits, and verified admissions
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab?.("purchases")}
          className="text-[11px] font-mono text-[var(--color-plasma-orange)] hover:underline uppercase flex items-center gap-1.5 cursor-pointer self-start sm:self-auto group transition-colors"
        >
          <span>VIEW FULL TRANSACTION LEDGER</span>
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Table container */}
      <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-zinc-700">
        <table className="w-full text-left text-xs border-collapse font-mono min-w-[700px]">
          <thead>
            <tr className="border-b border-white/10 text-zinc-400 text-[10px] uppercase bg-white/[0.01]">
              <th className="py-2.5 px-3">Order / Tx ID</th>
              <th className="py-2.5 px-3">Customer Info</th>
              <th className="py-2.5 px-3">Purchased Item</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 px-3 text-right">Amount</th>
              <th className="py-2.5 px-3 text-center">Status</th>
              <th className="py-2.5 px-3 text-right">Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {displayPurchases.map((p) => {
              const amt = extractPurchaseAmount(p);
              const matchedUser = p.userId ? userMap.get(p.userId) : undefined;

              const rawCust = (p.raw as Record<string, unknown> | undefined)?.customer as
                | Record<string, unknown>
                | undefined;
              const rawObj = p.raw as Record<string, unknown> | undefined;

              const cleanName = (val?: unknown): string => {
                if (typeof val !== "string") return "";
                const trimmed = val.trim();
                const lower = trimmed.toLowerCase();
                if (
                  !trimmed ||
                  lower === "anonymous disciple" ||
                  lower === "unnamed disciple" ||
                  lower === "anonymous" ||
                  lower === "anonymous user"
                ) {
                  return "";
                }
                return trimmed;
              };

              const resolvedCustomerEmail =
                p.userEmail ||
                p.customer?.email ||
                (rawCust?.email as string) ||
                (rawObj?.userEmail as string) ||
                (rawObj?.email as string) ||
                matchedUser?.email ||
                "";

              const resolvedRawName =
                cleanName(p.userName) ||
                cleanName(p.customer?.name) ||
                cleanName(rawCust?.name) ||
                cleanName(rawObj?.userName) ||
                cleanName(rawObj?.name) ||
                cleanName(matchedUser?.name) ||
                cleanName(matchedUser?.displayName);

              const effectiveUserId =
                p.userId || matchedUser?.userId || matchedUser?.uid || matchedUser?.id || "";

              const customerName =
                resolvedRawName ||
                (resolvedCustomerEmail && resolvedCustomerEmail.includes("@")
                  ? resolvedCustomerEmail.split("@")[0]
                  : "") ||
                (effectiveUserId ? `User ${effectiveUserId.slice(0, 8)}` : "Guest");

              const customerEmail =
                resolvedCustomerEmail || (effectiveUserId ? `UID: ${effectiveUserId.slice(0, 8)}` : "—");

              const orderRef = p.orderId || p.paymentId || p.id;
              const rawDate = p.purchasedAt || p.createdAt;
              const formattedDate = formatDateSafe(rawDate);
              const formattedTime = formatTimeSafe(rawDate);
              const itemType = (p.itemType || "plan").toLowerCase();

              const isCompleted =
                p.status === "completed" || p.status === "success";
              const isRefunded = p.status === "refunded";
              const isPending =
                p.status === "pending" || p.status === "created";

              return (
                <tr
                  key={p.id || orderRef}
                  className="border-b border-white/5 hover:bg-white/[0.03] transition-colors group"
                >
                  {/* Order / Tx ID */}
                  <td className="py-2.5 px-3 text-zinc-300 font-mono text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <CreditCard className="w-3 h-3 text-zinc-500 group-hover:text-[var(--color-plasma-orange)] transition-colors" />
                      <span className="font-semibold text-white tracking-tight truncate max-w-[130px]">
                        {orderRef}
                      </span>
                    </div>
                    {p.paymentId && p.paymentId !== orderRef && (
                      <div className="text-[10px] text-zinc-500 truncate max-w-[130px] pl-4.5">
                        pid: {p.paymentId}
                      </div>
                    )}
                  </td>

                  {/* Customer Info Display */}
                  <td className="py-2.5 px-3 font-mono text-[11px]">
                    <div
                      className="text-zinc-200 font-sans font-medium text-xs truncate max-w-[160px]"
                      title={customerName}
                    >
                      {customerName}
                    </div>
                    {resolvedCustomerEmail ? (
                      <div className="text-zinc-500 text-[10px] truncate max-w-[160px]">
                        <a
                          href={`mailto:${resolvedCustomerEmail}`}
                          className="hover:text-[var(--color-plasma-orange)] hover:underline transition-colors"
                          title={`Email: ${resolvedCustomerEmail}`}
                        >
                          {resolvedCustomerEmail}
                        </a>
                      </div>
                    ) : (
                      <div className="text-zinc-500 text-[10px] truncate max-w-[160px]">
                        {customerEmail}
                      </div>
                    )}
                  </td>

                  {/* Purchased Item */}
                  <td className="py-2.5 px-3 text-white font-medium">
                    <div className="truncate max-w-[180px]">
                      {p.itemName || "Standard Curriculum Enrollment"}
                    </div>
                    {p.planId && (
                      <div className="text-[10px] text-zinc-500 font-mono truncate max-w-[180px]">
                        id: {p.planId}
                      </div>
                    )}
                  </td>

                  {/* Item Type Badge */}
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-block px-1.5 py-0.5 text-[10px] uppercase font-mono tracking-wider border ${
                        itemType.includes("plan")
                          ? "border-cyan-500/40 text-cyan-400 bg-cyan-950/20"
                          : itemType.includes("event")
                          ? "border-amber-500/40 text-amber-400 bg-amber-950/20"
                          : "border-purple-500/40 text-purple-400 bg-purple-950/20"
                      }`}
                    >
                      {itemType}
                    </span>
                  </td>

                  {/* Amount */}
                  <td className="py-2.5 px-3 font-bold text-white tabular-nums text-right font-mono">
                    {formatInr(amt)}
                  </td>

                  {/* Status Badge */}
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] uppercase font-mono border ${
                        isCompleted
                          ? "border-emerald-500/40 text-emerald-400 bg-emerald-950/30 font-semibold"
                          : isRefunded
                          ? "border-rose-500/40 text-rose-400 bg-rose-950/30"
                          : isPending
                          ? "border-amber-500/40 text-amber-400 bg-amber-950/30"
                          : "border-zinc-500/40 text-zinc-400 bg-zinc-900/40"
                      }`}
                    >
                      {p.status || "UNKNOWN"}
                    </span>
                  </td>

                  {/* Timestamp */}
                  <td className="py-2.5 px-3 text-right text-zinc-400 text-[11px] font-mono whitespace-nowrap">
                    <div>{formattedDate}</div>
                    {formattedTime && (
                      <div className="text-[10px] text-zinc-500">{formattedTime}</div>
                    )}
                  </td>
                </tr>
              );
            })}

            {/* Empty or Loading State */}
            {displayPurchases.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-zinc-500 text-xs font-mono"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--color-plasma-orange)]" />
                      <span>SYNCING LIVE PURCHASES...</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="text-zinc-400 font-semibold">
                        NO PURCHASES RECORDED IN DATABASE
                      </div>
                      <div className="text-[10px] text-zinc-600">
                        Orders processed through Razorpay will automatically appear in this audit ledger.
                      </div>
                    </div>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default RecentActivityTable;
