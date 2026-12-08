"use client";

import React from "react";
import { Shield, Terminal, Database, Server, Wifi, Clock } from "lucide-react";
import type { LiveMetrics } from "../types";

export interface AdminFooterProps {
  apiBase: string;
  pingMs?: number | null;
  metrics?: LiveMetrics | null;
  isLoading?: boolean;
}

export function AdminFooter({
  apiBase,
  pingMs,
  metrics,
  isLoading = false,
}: AdminFooterProps) {
  const syncTime = metrics?.timestamp
    ? new Date(metrics.timestamp).toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }) + " IST"
    : null;

  return (
    <footer className="border-t border-white/10 bg-black/95 text-zinc-500 font-mono text-[11px] mt-auto">
      <div className="w-full px-4 sm:px-6 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Left Section: Technical Architecture & Gateway */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-white">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
            <span className="font-bold text-xs uppercase tracking-wider text-white">
              THE QUANTUM VEDA
            </span>
            <span className="text-zinc-600">/</span>
            <span className="text-zinc-400 text-[10px] tracking-widest uppercase">
              ADMIN CONTROL SYSTEM
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-zinc-400">
            <div className="flex items-center gap-1.5">
              <Server className="w-3 h-3 text-[var(--color-plasma-orange)]" />
              <span>API Gateway:</span>
              <code className="text-zinc-300 font-mono bg-white/[0.04] px-1 py-0.5 border border-white/10">
                {apiBase}
              </code>
            </div>

            <div className="flex items-center gap-1.5">
              <Database className="w-3 h-3 text-cyan-400" />
              <span>Datastore:</span>
              <span className="text-zinc-300">Firestore Cloud Database</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Terminal className="w-3 h-3 text-zinc-400" />
              <span>Engine:</span>
              <span className="text-zinc-300">Next.js 16.3.8 • React 19</span>
            </div>
          </div>
        </div>

        {/* Right Section: Network Status, Latency & Security Badge */}
        <div className="flex flex-wrap items-center gap-3 md:self-center">
          {pingMs !== null && pingMs !== undefined && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 border border-white/10 bg-white/[0.02] text-[10px] text-zinc-400">
              <Wifi className="w-3 h-3 text-emerald-400" />
              <span>Latency:</span>
              <span className="text-white font-bold tabular-nums">
                {pingMs >= 0 ? `${pingMs}ms` : "FAULT"}
              </span>
            </div>
          )}

          {syncTime && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 border border-white/10 bg-white/[0.02] text-[10px] text-zinc-400">
              <Clock className="w-3 h-3 text-amber-400" />
              <span>Synced:</span>
              <span className="text-white tabular-nums">{syncTime}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 px-2.5 py-1 border border-purple-500/30 bg-purple-950/20 text-[10px] text-purple-300">
            <Shield className="w-3 h-3 text-purple-400" />
            <span className="tracking-wide">PBKDF2 SHA-512 SECURED</span>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 px-4 sm:px-6 py-2 flex flex-col sm:flex-row justify-between items-center text-[10px] text-zinc-600 gap-2">
        <span>
          © {new Date().getFullYear()} The Quantum Veda. All administrative actions are recorded in immutable audit logs.
        </span>
        <span className="uppercase tracking-widest text-[9px] text-zinc-500">
          CONFIDENTIAL • MISSION VIKRAM OPERATIONS
        </span>
      </div>
    </footer>
  );
}
