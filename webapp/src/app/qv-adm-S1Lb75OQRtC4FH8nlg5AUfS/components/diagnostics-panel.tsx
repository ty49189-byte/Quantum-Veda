"use client";

import React from "react";

export interface DiagnosticsPanelProps {
  apiBase: string;
  isPinging: boolean;
  onPing: () => void;
}

export function DiagnosticsPanel({
  apiBase,
  isPinging,
  onPing,
}: DiagnosticsPanelProps) {
  return (
    <div className="space-y-4 font-mono">
      <div className="border border-white/10 p-4 bg-white/[0.02] space-y-4">
        <h2 className="text-xs font-bold text-white uppercase tracking-wider">
          LIVE INFRASTRUCTURE & DATABASE HEALTH
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="border border-white/10 p-3">
            <div className="text-[10px] text-zinc-500 uppercase">BACKEND GATEWAY</div>
            <div className="text-white font-bold mt-1">{apiBase}</div>
            <div className="text-emerald-400 text-[10px] mt-1">ONLINE • Vercel Serverless</div>
          </div>

          <div className="border border-white/10 p-3">
            <div className="text-[10px] text-zinc-500 uppercase">FIRESTORE DATABASE</div>
            <div className="text-white font-bold mt-1">project: quantumveda</div>
            <div className="text-emerald-400 text-[10px] mt-1">CONNECTED • Firebase Admin SDK</div>
          </div>

          <div className="border border-white/10 p-3">
            <div className="text-[10px] text-zinc-500 uppercase">RATE LIMITING STATUS</div>
            <div className="text-white font-bold mt-1">ACTIVE (Sliding Window)</div>
            <div className="text-emerald-400 text-[10px] mt-1">5 auth/min • 60 data/min</div>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onPing}
            disabled={isPinging}
            className="px-4 py-2 bg-white text-black font-bold text-xs uppercase hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors cursor-pointer"
          >
            {isPinging ? "TESTING ROUNDTRIP..." : "EXECUTE LIVE LATENCY PING"}
          </button>
        </div>
      </div>
    </div>
  );
}
