"use client";

import React from "react";
import type { User } from "firebase/auth";
import { PLAN_TIER_CONFIG, PlanTierKey } from "../hooks/use-dashboard-data";

export interface DashboardHeaderProps {
  user: User | null;
  userActivePlans: Array<{ id: string; tierKey: PlanTierKey }>;
  onSignOut: () => void;
}

export function DashboardHeader({
  user,
  userActivePlans,
  onSignOut,
}: DashboardHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 font-mono">
      <div>
        <h1 className="text-3xl md:text-5xl uppercase tracking-[0.2em] font-bold text-white mb-4">
          User Dashboard
        </h1>
        <div className="h-[1px] w-full bg-white/10 relative">
          <div className="absolute top-0 left-0 w-32 h-[1px] bg-orange-500" />
        </div>
        {user && (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {user.photoURL && (
              <img
                src={user.photoURL}
                alt={user.displayName || "User"}
                className="w-10 h-10 rounded-none border border-orange-500/30 object-cover"
              />
            )}
            <div className="text-sm text-gray-400">
              Welcome, <span className="text-white font-bold">{user.displayName || user.email}</span>
            </div>
            {userActivePlans.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {userActivePlans.map((plan) => (
                  <span
                    key={plan.id}
                    className={`px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-widest border ${PLAN_TIER_CONFIG[plan.tierKey].badgeClasses}`}
                  >
                    {PLAN_TIER_CONFIG[plan.tierKey].badge}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="px-6 py-2.5 bg-transparent border border-red-500/50 text-red-500 hover:text-red-400 hover:border-red-400 hover:bg-red-500/10 transition-all duration-300 text-[11px] uppercase tracking-[0.2em] rounded-none self-start md:self-auto cursor-pointer"
      >
        Sign Out
      </button>
    </div>
  );
}
