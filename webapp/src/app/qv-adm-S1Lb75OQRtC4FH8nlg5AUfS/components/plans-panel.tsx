"use client";

import React, { useState, useMemo } from "react";
import {
  Layers,
  Award,
  Users,
  Check,
  IndianRupee,
  TrendingUp,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import type {
  LivePlan,
  LivePurchase,
  LiveUser,
  PlansPanelProps,
  EnrolledStudent,
  PlanAggregateMetrics,
} from "./plans/plans-types";
import {
  DEFAULT_TRACK_FEATURES,
  formatSimpleDate,
  matchPurchasesForPlan,
  matchUsersForPlan,
  getEnrolledStudentsForPlan,
  calculatePlanAggregateMetrics,
} from "./plans/plans-types";
import { CurriculumCard } from "./plans/curriculum-card";
import { CohortMatrixTable } from "./plans/cohort-matrix-table";
import { PlanRosterModal } from "./plans/plan-roster-modal";

export type { LivePlan, LivePurchase, LiveUser, PlansPanelProps, EnrolledStudent, PlanAggregateMetrics };
export {
  DEFAULT_TRACK_FEATURES,
  formatSimpleDate,
  matchPurchasesForPlan,
  matchUsersForPlan,
  getEnrolledStudentsForPlan,
  calculatePlanAggregateMetrics,
};

export function PlansPanel({
  plans,
  purchases,
  users,
  isLoading = false,
  onInspectRecord,
  onInspectPlan,
  onRefresh,
}: PlansPanelProps) {
  const [activeRosterPlan, setActiveRosterPlan] = useState<LivePlan | null>(null);

  const aggregateMetrics = useMemo(
    () => calculatePlanAggregateMetrics(plans, purchases, users),
    [plans, purchases, users]
  );

  const handleInspect = (plan: LivePlan) => {
    if (onInspectPlan) {
      onInspectPlan(plan);
    } else if (onInspectRecord) {
      onInspectRecord(`Plan Configuration: ${plan.title || plan.id}`, plan as Record<string, unknown>);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Metrics Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-white/10 p-4 bg-white/[0.02]">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--color-plasma-orange)]" />
            <h2 className="text-xs font-bold text-white uppercase tracking-wider">
              CURRICULUM TRACKS & COHORT CAPACITY
            </h2>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">
            Live cross-referenced records linking Firestore curriculum tracks, verified transactions, and enrolled students with full User ID bindings.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-white/20 text-xs text-zinc-300 hover:text-white hover:border-white transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span>SYNC LIVE TRACKS</span>
            </button>
          )}
          <span className="text-[10px] text-emerald-400 border border-emerald-500/30 bg-emerald-950/20 px-2.5 py-1 uppercase font-bold flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {(plans || []).length} Tracks Online
          </span>
        </div>
      </div>

      {/* Aggregate KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="border border-white/10 p-3 bg-white/[0.02]">
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center gap-1">
            <Award className="w-3 h-3 text-[var(--color-plasma-orange)]" />
            <span>Curriculum Tracks</span>
          </div>
          <div className="text-xl font-bold text-white mt-1 tabular-nums">{(plans || []).length} Active</div>
          <div className="text-[9px] text-zinc-500 mt-0.5">Mission Vikram Cohorts</div>
        </div>

        <div className="border border-white/10 p-3 bg-white/[0.02]">
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center gap-1">
            <Users className="w-3 h-3 text-cyan-400" />
            <span>Enrolled Students</span>
          </div>
          <div className="text-xl font-bold text-cyan-400 mt-1 tabular-nums">{aggregateMetrics.totalEnrolled} Students</div>
          <div className="text-[9px] text-zinc-500 mt-0.5">{aggregateMetrics.totalSubcollectionEnrollments} direct subcollections</div>
        </div>

        <div className="border border-white/10 p-3 bg-white/[0.02]">
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center gap-1">
            <Check className="w-3 h-3 text-emerald-400" />
            <span>Verified Orders</span>
          </div>
          <div className="text-xl font-bold text-emerald-400 mt-1 tabular-nums">{aggregateMetrics.totalCompletedPurchases} Paid</div>
          <div className="text-[9px] text-zinc-500 mt-0.5">Processed transactions</div>
        </div>

        <div className="border border-white/10 p-3 bg-white/[0.02]">
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center gap-1">
            <IndianRupee className="w-3 h-3 text-[var(--color-plasma-orange)]" />
            <span>Plan Revenue</span>
          </div>
          <div className="text-xl font-bold text-[var(--color-plasma-orange)] mt-1 tabular-nums">
            ₹{aggregateMetrics.totalRevenueInr.toLocaleString("en-IN")}
          </div>
          <div className="text-[9px] text-zinc-500 mt-0.5">Gross verified INR</div>
        </div>

        <div className="border border-white/10 p-3 bg-white/[0.02] col-span-2 md:col-span-1">
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-amber-400" />
            <span>Total Capacity</span>
          </div>
          <div className="text-xl font-bold text-white mt-1 tabular-nums">{aggregateMetrics.overallOccupancyPct}%</div>
          <div className="text-[9px] text-zinc-500 mt-0.5">{aggregateMetrics.openSeats} / {aggregateMetrics.totalCapacity} open seats</div>
        </div>
      </div>

      {/* Main Grid: Comprehensive Track Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4">
        {(plans || []).map((plan) => (
          <CurriculumCard
            key={plan.id}
            plan={plan}
            purchases={purchases}
            users={users}
            onOpenRoster={(p) => setActiveRosterPlan(p)}
            onInspect={handleInspect}
          />
        ))}
      </div>

      {/* Empty State */}
      {(!plans || plans.length === 0) && (
        <div className="py-16 text-center border border-white/10 bg-white/[0.01] space-y-3">
          <AlertCircle className="w-8 h-8 text-zinc-500 mx-auto" />
          <div className="text-xs font-bold text-white uppercase tracking-wider">
            {isLoading ? "SYNCING PLANS FROM DATABASE..." : "NO CURRICULUM TRACKS CONFIGURED"}
          </div>
          <p className="text-[11px] text-zinc-400 max-w-md mx-auto">
            {isLoading
              ? "Connecting to https://api.quzar.in/api/admin-plans..."
              : "No plan definitions found in the Firestore 'plans' collection."}
          </p>
        </div>
      )}

      {/* Cohort Comparison Cross-Reference Table */}
      <CohortMatrixTable
        plans={plans}
        purchases={purchases}
        users={users}
        onViewRoster={(p) => setActiveRosterPlan(p)}
        onInspect={handleInspect}
      />

      {/* Interactive Student Enrollment Roster Modal */}
      <PlanRosterModal
        plan={activeRosterPlan}
        isOpen={!!activeRosterPlan}
        onClose={() => setActiveRosterPlan(null)}
        purchases={purchases}
        users={users}
      />
    </div>
  );
}
