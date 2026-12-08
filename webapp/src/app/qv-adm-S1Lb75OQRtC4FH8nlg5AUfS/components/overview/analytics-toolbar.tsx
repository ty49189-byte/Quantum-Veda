"use client";

import * as React from "react";
import { Activity, RefreshCw, Wifi, CheckCircle2, AlertTriangle, AlertOctagon, Clock } from "lucide-react";
import type { LiveMetrics } from "./types";

export type LiveIndicatorStatus = "ONLINE" | "PENDING" | "FAULT";

export interface AnalyticsToolbarProps {
  status?: LiveIndicatorStatus | "online" | "pending" | "fault";
  pingMs?: number | null;
  isPinging?: boolean;
  onRefreshPing?: () => void;
  isLoading?: boolean;
  onRefreshData?: () => void;
  timestamp?: string | number | Date | null;
  metrics?: LiveMetrics | null;
  environmentName?: string;
  className?: string;
}

/**
 * Safe date formatter that prevents "Invalid Date" runtime errors.
 * Gracefully handles ISO strings, UNIX epoch timestamps, Firestore Timestamps, and invalid dates.
 */
export function formatSafeSyncTime(raw?: string | number | Date | null | unknown): string | null {
  if (raw === undefined || raw === null || raw === "") return null;

  try {
    let dateObj: Date | null = null;

    if (raw instanceof Date) {
      dateObj = raw;
    } else if (typeof raw === "number") {
      dateObj = new Date(raw);
    } else if (typeof raw === "string") {
      const parsed = new Date(raw);
      if (!isNaN(parsed.getTime())) {
        dateObj = parsed;
      }
    } else if (typeof raw === "object" && raw !== null) {
      // Handle Firestore Timestamp or serialized object
      const obj = raw as Record<string, unknown>;
      if (typeof obj.toDate === "function") {
        dateObj = (obj.toDate as () => Date)();
      } else if (typeof obj.seconds === "number") {
        dateObj = new Date(obj.seconds * 1000);
      } else if (typeof obj._seconds === "number") {
        dateObj = new Date(obj._seconds * 1000);
      }
    }

    if (!dateObj || isNaN(dateObj.getTime())) {
      return null;
    }

    return dateObj.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  } catch {
    return null;
  }
}

export function AnalyticsToolbar({
  status,
  pingMs,
  isPinging = false,
  onRefreshPing,
  isLoading = false,
  onRefreshData,
  timestamp,
  metrics,
  environmentName = "FIRESTORE PROD",
  className = "",
}: AnalyticsToolbarProps) {
  // Determine normalized status: ONLINE | PENDING | FAULT
  const resolvedStatus: LiveIndicatorStatus = React.useMemo(() => {
    if (status) {
      const upper = status.toUpperCase();
      if (upper === "ONLINE" || upper === "PENDING" || upper === "FAULT") {
        return upper as LiveIndicatorStatus;
      }
    }

    // Ping check: unreachable or negative indicates fault
    if (pingMs !== null && pingMs !== undefined && pingMs < 0) {
      return "FAULT";
    }

    // Active loading without metrics yet indicates pending
    if (isLoading && !metrics) {
      return "PENDING";
    }

    // Positive ping latency or metrics presence indicates online
    if ((pingMs !== null && pingMs !== undefined && pingMs >= 0) || metrics) {
      return "ONLINE";
    }

    return "PENDING";
  }, [status, pingMs, isLoading, metrics]);

  // Safe timestamp resolution
  const syncTimeStr = React.useMemo(() => {
    const rawTime = timestamp ?? metrics?.timestamp;
    return formatSafeSyncTime(rawTime);
  }, [timestamp, metrics?.timestamp]);

  return (
    <div
      className={`border border-white/10 bg-zinc-950/80 p-3 sm:p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 font-mono ${className}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        {/* ==================================================== */}
        {/* LIVE STATUS INDICATOR (ONLINE / PENDING / FAULT)     */}
        {/* ==================================================== */}
        {resolvedStatus === "ONLINE" && (
          <div
            className="flex items-center gap-2 px-2.5 py-1 bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs font-mono"
            role="status"
            aria-label="System status online"
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="font-bold tracking-wider uppercase">ONLINE</span>
            <span className="text-zinc-600">|</span>
            <span className="text-[10px] text-emerald-400/90 tracking-wide font-semibold">
              DATABASE CONNECTED
            </span>
            <span className="text-zinc-600">|</span>
            <span className="text-[10px] text-zinc-400">{environmentName}</span>
          </div>
        )}

        {resolvedStatus === "PENDING" && (
          <div
            className="flex items-center gap-2 px-2.5 py-1 bg-amber-950/40 border border-amber-500/40 text-amber-300 text-xs font-mono"
            role="status"
            aria-label="System status pending"
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
            </span>
            <span className="font-bold tracking-wider uppercase">PENDING</span>
            <span className="text-zinc-600">|</span>
            <span className="text-[10px] text-amber-400/90 tracking-wide font-semibold">
              INITIALIZING SERVICES
            </span>
            <span className="text-zinc-600">|</span>
            <span className="text-[10px] text-zinc-400">{environmentName}</span>
          </div>
        )}

        {resolvedStatus === "FAULT" && (
          <div
            className="flex items-center gap-2 px-2.5 py-1 bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs font-mono"
            role="status"
            aria-label="System status fault"
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            </span>
            <span className="font-bold tracking-wider uppercase">FAULT</span>
            <span className="text-zinc-600">|</span>
            <span className="text-[10px] text-rose-400 tracking-wide font-semibold">
              SERVICE UNREACHABLE
            </span>
            <span className="text-zinc-600">|</span>
            <span className="text-[10px] text-zinc-400">{environmentName}</span>
          </div>
        )}

        {/* ==================================================== */}
        {/* PING LATENCY BADGE                                   */}
        {/* ==================================================== */}
        <div className="flex items-center gap-2 px-2.5 py-1 bg-white/[0.03] border border-white/10 text-xs font-mono">
          <Wifi className="w-3.5 h-3.5 text-zinc-400" />
          <span className="text-zinc-400 uppercase text-[10px]">API PING:</span>
          <span
            className={`font-bold tabular-nums ${
              pingMs !== null && pingMs !== undefined
                ? pingMs < 0
                  ? "text-rose-400"
                  : pingMs < 150
                  ? "text-emerald-400"
                  : pingMs < 350
                  ? "text-amber-400"
                  : "text-rose-400"
                : "text-zinc-500"
            }`}
          >
            {pingMs !== null && pingMs !== undefined
              ? pingMs < 0
                ? "UNREACHABLE"
                : `${pingMs}ms`
              : isPinging
              ? "TESTING..."
              : "PENDING"}
          </span>
        </div>

        {/* ==================================================== */}
        {/* SYNCED TIMESTAMP DISPLAY (Safe Date Formatting)      */}
        {/* ==================================================== */}
        {syncTimeStr ? (
          <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-zinc-400 font-mono">
            <Clock className="w-3 h-3 text-zinc-500" />
            <span className="text-zinc-600 font-semibold">SYNCED:</span>
            <span className="text-zinc-300 font-bold tabular-nums">{syncTimeStr}</span>
          </div>
        ) : (
          <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-zinc-500 font-mono">
            <Clock className="w-3 h-3 text-zinc-600" />
            <span className="text-zinc-600 font-semibold">SYNCED:</span>
            <span>REALTIME CONDUIT</span>
          </div>
        )}
      </div>

      {/* ==================================================== */}
      {/* ACTION CONTROLS (REFRESH PING & REFRESH DATA)        */}
      {/* ==================================================== */}
      <div className="flex items-center gap-2 w-full md:w-auto justify-end">
        {onRefreshPing && (
          <button
            type="button"
            onClick={onRefreshPing}
            disabled={isPinging}
            aria-label="Refresh ping latency"
            className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider border border-white/20 text-zinc-300 hover:text-white hover:border-white transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Activity className={`w-3 h-3 ${isPinging ? "animate-spin text-[var(--color-plasma-orange)]" : ""}`} />
            <span>{isPinging ? "PINGING..." : "TEST PING"}</span>
          </button>
        )}

        {onRefreshData && (
          <button
            type="button"
            onClick={onRefreshData}
            disabled={isLoading}
            aria-label="Refresh live analytics data"
            className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider bg-[var(--color-plasma-orange)]/15 border border-[var(--color-plasma-orange)]/60 text-[var(--color-plasma-orange)] hover:bg-[var(--color-plasma-orange)] hover:text-black transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 font-bold"
          >
            <RefreshCw className={`w-3 h-3 ${isLoading ? "animate-spin" : ""}`} />
            <span>{isLoading ? "REFRESHING..." : "LIVE SYNC"}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default AnalyticsToolbar;
