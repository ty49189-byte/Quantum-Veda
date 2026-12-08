"use client";

import * as React from "react";
import {
  Users,
  CreditCard,
  Layers,
  Calendar,
  ArrowRight,
  Shield,
} from "lucide-react";

import {
  AnalyticsToolbar,
  KpiMetricCards,
  RevenueAnalyticsChart,
  CurriculumDistributionChart,
  EventAttendanceChart,
  RecentActivityTable,
  extractPurchaseAmount,
} from "./overview";

import type {
  AdminTab,
  LiveMetrics,
  LiveUser,
  LivePurchase,
  LivePlan,
  LiveEvent,
} from "./overview";

// Re-export shared types for backward compatibility across the app
export type {
  AdminTab,
  LiveMetrics,
  LiveUser,
  LivePurchase,
  LivePlan,
  LiveEvent,
};
export { extractPurchaseAmount };

export interface OverviewAnalyticsProps {
  metrics: LiveMetrics | null;
  users: LiveUser[];
  purchases: LivePurchase[];
  plans: LivePlan[];
  events: LiveEvent[];
  onNavigateTab?: (tab: AdminTab) => void;
  pingMs?: number | null;
  isPinging?: boolean;
  onRefreshPing?: () => void;
  isLoading?: boolean;
  onRefreshData?: () => void;
  className?: string;
}

/**
 * OverviewAnalytics Coordinator Component (< 200 lines)
 *
 * Coordinates modular administrative subcomponents:
 * 1. AnalyticsToolbar: Live latency ping, Firestore sync status, manual refresh trigger
 * 2. KpiMetricCards: Executive metric cards with inline SVG sparklines
 * 3. Visualization Suite: Monthly revenue timeline, curriculum enrollment shares, and event capacity fill rates
 * 4. Quick Drill-Down: Direct jumps to users, plans, purchases, and events tables
 * 5. RecentActivityTable: Transaction audit ledger with safe date formatting & customer info
 */
export function OverviewAnalytics({
  metrics,
  users = [],
  purchases = [],
  plans = [],
  events = [],
  onNavigateTab,
  pingMs,
  isPinging = false,
  onRefreshPing,
  isLoading = false,
  onRefreshData,
  className = "",
}: OverviewAnalyticsProps) {
  // Aggregate summary counts for quick navigation cards
  const userCount = metrics?.totalUsers ?? users.length;
  const planCount = metrics?.totalPlans ?? (plans.length || 3);
  const eventCount = metrics?.totalEvents ?? events.length;

  const totalRevenue = React.useMemo(() => {
    if (metrics?.totalRevenue !== undefined && metrics.totalRevenue !== null) {
      return metrics.totalRevenue;
    }
    return purchases
      .filter((p) => p.status === "completed" || p.status === "success")
      .reduce((acc, p) => acc + extractPurchaseAmount(p), 0);
  }, [metrics?.totalRevenue, purchases]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* 1. INTERACTIVE KPI METRIC CARDS (FIRST FOR INSTANT EXECUTIVE VIEW) */}
      <KpiMetricCards
        metrics={metrics}
        users={users}
        purchases={purchases}
        plans={plans}
        events={events}
        onNavigateTab={onNavigateTab}
        includeSecondary={true}
      />

      {/* 2. RECHARTS VISUALIZATION SUITE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueAnalyticsChart
          purchases={purchases}
          totalRevenue={totalRevenue}
          onNavigatePurchases={() => onNavigateTab?.("purchases")}
        />

        <CurriculumDistributionChart
          plans={plans}
          users={users}
          planBreakdown={metrics?.planBreakdown}
          onNavigatePlans={() => onNavigateTab?.("plans")}
        />

        <div className="lg:col-span-2">
          <EventAttendanceChart events={events} />
        </div>
      </div>

      {/* 3. QUICK DRILL-DOWN NAVIGATION MODULE */}
      <div className="border border-white/10 bg-zinc-950/70 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-purple-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              DIRECT ADMINISTRATIVE DRILL-DOWN
            </h3>
          </div>
          <span className="text-[10px] text-zinc-500 font-mono">
            JUMP TO SPECIFIC LEDGER
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab?.("users")}
            className="p-3.5 border border-white/15 bg-white/[0.02] hover:bg-cyan-950/20 hover:border-cyan-500/50 transition-all text-left group cursor-pointer"
          >
            <div className="flex items-center justify-between text-zinc-400 group-hover:text-cyan-400">
              <Users className="w-4 h-4" />
              <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </div>
            <div className="text-xs font-bold font-mono text-white mt-2 uppercase tracking-wider">
              USERS DIRECTORY
            </div>
            <div className="text-[10px] text-zinc-500 font-mono mt-1">
              {userCount} registered profiles
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab?.("plans")}
            className="p-3.5 border border-white/15 bg-white/[0.02] hover:bg-orange-950/20 hover:border-[var(--color-plasma-orange)]/50 transition-all text-left group cursor-pointer"
          >
            <div className="flex items-center justify-between text-zinc-400 group-hover:text-[var(--color-plasma-orange)]">
              <Layers className="w-4 h-4" />
              <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </div>
            <div className="text-xs font-bold font-mono text-white mt-2 uppercase tracking-wider">
              ACADEMIC PLANS
            </div>
            <div className="text-[10px] text-zinc-500 font-mono mt-1">
              {planCount} curriculum tracks
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab?.("purchases")}
            className="p-3.5 border border-white/15 bg-white/[0.02] hover:bg-emerald-950/20 hover:border-emerald-500/50 transition-all text-left group cursor-pointer"
          >
            <div className="flex items-center justify-between text-zinc-400 group-hover:text-emerald-400">
              <CreditCard className="w-4 h-4" />
              <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </div>
            <div className="text-xs font-bold font-mono text-white mt-2 uppercase tracking-wider">
              PURCHASE LEDGER
            </div>
            <div className="text-[10px] text-zinc-500 font-mono mt-1">
              ₹{Math.round(totalRevenue).toLocaleString("en-IN")} gross volume
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab?.("events")}
            className="p-3.5 border border-white/15 bg-white/[0.02] hover:bg-rose-950/20 hover:border-rose-500/50 transition-all text-left group cursor-pointer"
          >
            <div className="flex items-center justify-between text-zinc-400 group-hover:text-rose-400">
              <Calendar className="w-4 h-4" />
              <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </div>
            <div className="text-xs font-bold font-mono text-white mt-2 uppercase tracking-wider">
              EVENT CALENDAR
            </div>
            <div className="text-[10px] text-zinc-500 font-mono mt-1">
              {eventCount} masterclasses
            </div>
          </button>
        </div>
      </div>

      {/* 4. RECENT PURCHASES AUDIT LOG */}
      <RecentActivityTable
        purchases={purchases}
        metrics={metrics}
        users={users}
        isLoading={isLoading}
        onNavigateTab={onNavigateTab}
      />

      {/* 5. SYSTEM HEALTH & SERVICE DIAGNOSTICS BAR */}
      <div className="pt-2">
        <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-2 font-mono flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 bg-zinc-600 rounded-full" />
          SYSTEM METRICS & SERVICE DIAGNOSTICS
        </div>
        <AnalyticsToolbar
          pingMs={pingMs}
          isPinging={isPinging}
          onRefreshPing={onRefreshPing}
          isLoading={isLoading}
          onRefreshData={onRefreshData}
          timestamp={metrics?.timestamp}
          metrics={metrics}
        />
      </div>
    </div>
  );
}

export default OverviewAnalytics;
