"use client";

import React from "react";
import type { AdminTab } from "../types";

export interface TabCounts {
  users: number;
  plans: number;
  purchases: number;
  events: number;
}

export interface AdminHeaderProps {
  apiBase: string;
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  pingMs: number | null;
  isPinging: boolean;
  onPing: () => void;
  isLoading: boolean;
  onRefreshData: () => void;
  onSignOut: () => void;
  counts: TabCounts;
}

export function AdminHeader({
  apiBase,
  activeTab,
  onSelectTab,
  pingMs,
  isPinging,
  onPing,
  isLoading,
  onRefreshData,
  onSignOut,
  counts,
}: AdminHeaderProps) {
  const tabs: Array<{ id: AdminTab; label: string; count?: number }> = [
    { id: "overview", label: "Overview" },
    { id: "users", label: "Users", count: counts.users },
    { id: "plans", label: "Plans", count: counts.plans },
    { id: "purchases", label: "Purchases", count: counts.purchases },
    { id: "events", label: "Events", count: counts.events },
    { id: "diagnostics", label: "System Diagnostics" },
  ];

  return (
    <header className="border-b border-white/10 bg-black/90 sticky top-0 z-40 backdrop-blur-md">
      <div className="w-full px-4 sm:px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-400" />
              <h1 className="text-sm font-bold tracking-tight uppercase text-white">
                THE QUANTUM VEDA • ADMINISTRATION
              </h1>
            </div>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest">
              PLATFORM AUDIT & SYSTEM CONTROLS
            </p>
          </div>
        </div>

        {/* Top Actions */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {pingMs !== null && (
            <span className="px-2.5 py-1 border border-white/10 text-[10px] text-zinc-400 tabular-nums">
              PING: {pingMs >= 0 ? `${pingMs}ms` : "FAULT"}
            </span>
          )}

          <button
            type="button"
            onClick={onPing}
            disabled={isPinging}
            className="px-3 py-1.5 border border-white/20 text-zinc-300 text-[11px] uppercase tracking-wider hover:border-white hover:text-white transition-colors rounded-none cursor-pointer"
          >
            {isPinging ? "TESTING..." : "PING BACKEND"}
          </button>

          <button
            type="button"
            onClick={onRefreshData}
            disabled={isLoading}
            className="px-3 py-1.5 bg-white text-black font-bold text-[11px] uppercase tracking-wider hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors rounded-none cursor-pointer"
          >
            {isLoading ? "SYNCING..." : "REFRESH DATA"}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="px-3 py-1.5 border border-rose-500/30 text-rose-300 text-[11px] uppercase tracking-wider hover:bg-rose-950/40 transition-colors rounded-none cursor-pointer"
          >
            SIGN OUT
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="w-full px-4 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-white/10 bg-black">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`px-4 py-2.5 text-xs uppercase tracking-wider transition-colors cursor-pointer border-b-2 rounded-none whitespace-nowrap flex items-center gap-1.5 ${
                isActive
                  ? "border-[var(--color-plasma-orange)] text-white font-bold bg-white/[0.04]"
                  : "border-transparent text-zinc-400 hover:text-white hover:bg-white/[0.02]"
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-none font-mono min-w-[1.25rem] text-center inline-block ${
                    isActive
                      ? "bg-[var(--color-plasma-orange)]/20 text-[var(--color-plasma-orange)] border border-[var(--color-plasma-orange)]/40"
                      : "bg-white/[0.06] text-zinc-400 border border-white/10"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
}
