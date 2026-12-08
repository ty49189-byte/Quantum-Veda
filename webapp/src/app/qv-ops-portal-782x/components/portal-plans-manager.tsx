"use client";

import React, { useState } from "react";
import { AdminPlanWithEnrollments } from "@/lib/plans";
import { PortalPlanEditModal } from "./portal-plan-edit-modal";
import { PortalPlanEnrollmentsModal } from "./portal-plan-enrollments-modal";

interface PortalPlansManagerProps {
  plans: AdminPlanWithEnrollments[];
  metrics: {
    totalEnrolled: number;
    totalEarlyBirdRemaining: number;
    totalActivePlans: number;
    totalCalculatedRevenue: number;
  };
  isLoading: boolean;
  isSaving: boolean;
  onUpdatePlan: (payload: {
    planId: string;
    pricing: {
      earlyBirdPrice: number;
      regularPrice: number;
      earlyBirdLimit: number;
      membersEnrolled: number;
      totalCapacity: number;
    };
    campaign: {
      isTimeLimited: boolean;
      flashSaleStartsAt: string | null;
      flashSaleExpiresAt: string | null;
    };
    durationMonths: number;
    durationLabel: string;
    status: "active" | "paused" | "sold_out";
  }) => Promise<void>;
  onRefresh: () => void;
  notify: (msg: string) => void;
}

export function PortalPlansManager({
  plans,
  metrics,
  isLoading,
  isSaving,
  onUpdatePlan,
  onRefresh,
  notify,
}: PortalPlansManagerProps) {
  const [editingPlan, setEditingPlan] = useState<AdminPlanWithEnrollments | null>(null);
  const [viewingEnrollmentsPlan, setViewingEnrollmentsPlan] =
    useState<AdminPlanWithEnrollments | null>(null);

  const handleSavePlan = async (payload: {
    planId: string;
    pricing: {
      earlyBirdPrice: number;
      regularPrice: number;
      earlyBirdLimit: number;
      membersEnrolled: number;
      totalCapacity: number;
    };
    campaign: {
      isTimeLimited: boolean;
      flashSaleStartsAt: string | null;
      flashSaleExpiresAt: string | null;
    };
    durationMonths: number;
    durationLabel: string;
    status: "active" | "paused" | "sold_out";
  }) => {
    try {
      await onUpdatePlan(payload);
      notify(`UPDATED PLAN: ${payload.planId.toUpperCase()}`);
      setEditingPlan(null);
    } catch (err: unknown) {
      const errMessage = err instanceof Error ? err.message : "Save failed";
      alert(`Error saving plan: ${errMessage}`);
    }
  };

  return (
    <div className="space-y-8 font-mono">
      {/* Metric Cards Header */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 border border-white/10 bg-black/60">
          <p className="text-[10px] uppercase tracking-widest text-gray-400">
            TOTAL ENROLLED MEMBERS
          </p>
          <div className="text-2xl sm:text-3xl font-bold text-white mt-1">
            {metrics.totalEnrolled}
          </div>
          <p className="text-[10px] text-gray-500 mt-1">
            Active cross-track students
          </p>
        </div>

        <div className="p-4 border border-white/10 bg-black/60">
          <p className="text-[10px] uppercase tracking-widest text-gray-400">
            EARLY BIRD SEATS REMAINING
          </p>
          <div className="text-2xl sm:text-3xl font-bold text-[var(--color-plasma-orange)] mt-1">
            {metrics.totalEarlyBirdRemaining}
          </div>
          <p className="text-[10px] text-gray-500 mt-1">
            Across 4 mission tiers
          </p>
        </div>

        <div className="p-4 border border-white/10 bg-black/60">
          <p className="text-[10px] uppercase tracking-widest text-gray-400">
            ACTIVE MEMBERSHIP TIERS
          </p>
          <div className="text-2xl sm:text-3xl font-bold text-white mt-1">
            {metrics.totalActivePlans} / {plans.length}
          </div>
          <p className="text-[10px] text-gray-500 mt-1">
            Publicly available for enrollment
          </p>
        </div>

        <div className="p-4 border border-white/10 bg-black/60">
          <p className="text-[10px] uppercase tracking-widest text-gray-400">
            CALCULATED TRACK REVENUE
          </p>
          <div className="text-2xl sm:text-3xl font-bold text-green-400 mt-1">
            ₹{metrics.totalCalculatedRevenue.toLocaleString("en-IN")}
          </div>
          <p className="text-[10px] text-gray-500 mt-1">
            From verified orders
          </p>
        </div>
      </div>

      {/* Action / Refresh Bar */}
      <div className="flex justify-between items-center border-b border-white/10 pb-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">
            MISSION VIKRAM TIER CONTROLS
          </h2>
          <p className="text-[11px] text-gray-500">
            Dynamic early-bird counters decrement automatically on verified transactions.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="px-4 py-2 border border-white/20 text-xs uppercase tracking-wider hover:border-white hover:text-white transition-colors"
        >
          {isLoading ? "Syncing..." : "Refresh Plans"}
        </button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {plans.map((plan) => {
          const enrolled = plan.pricing?.membersEnrolled || 0;
          const limit = plan.pricing?.earlyBirdLimit || 1;
          const remaining = Math.max(0, limit - enrolled);
          const pct = Math.min(100, Math.round((enrolled / limit) * 100));
          const isEarlyBirdActive = remaining > 0;

          return (
            <div
              key={plan.id}
              className="border border-white/10 bg-black/80 p-6 flex flex-col justify-between space-y-6 hover:border-white/30 transition-colors"
            >
              {/* Header Info */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] tracking-widest uppercase font-bold text-gray-400 border border-white/10 px-2 py-0.5">
                    {plan.trackId.toUpperCase()} • {plan.durationLabel}
                  </span>
                  <span
                    className={`text-[10px] tracking-widest uppercase font-bold px-2 py-0.5 border ${
                      plan.status === "active"
                        ? "border-green-500/40 text-green-400 bg-green-500/10"
                        : "border-amber-500/40 text-amber-400 bg-amber-500/10"
                    }`}
                  >
                    {plan.status.toUpperCase()}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold uppercase tracking-tight text-white">
                    {plan.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                    {plan.description}
                  </p>
                </div>

                {/* Pricing Indicators */}
                <div className="flex items-baseline gap-3 pt-2">
                  <div className="text-2xl font-bold text-white">
                    ₹{isEarlyBirdActive ? plan.pricing?.earlyBirdPrice : plan.pricing?.regularPrice}
                  </div>
                  {isEarlyBirdActive && (
                    <div className="text-sm line-through text-gray-500">
                      ₹{plan.pricing?.regularPrice}
                    </div>
                  )}
                  <span className="text-[10px] uppercase tracking-wider text-[var(--color-plasma-orange)]">
                    {isEarlyBirdActive
                      ? "Early Bird Tier Rate"
                      : "Regular Standard Rate"}
                  </span>
                </div>

                {/* Early Bird Slot Progress Bar */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex justify-between text-[11px] uppercase tracking-wider">
                    <span className="text-gray-400">
                      Early Bird Quota: {enrolled} / {limit} Enrolled
                    </span>
                    <span
                      className={`font-semibold ${
                        remaining <= 5
                          ? "text-[var(--color-plasma-orange)]"
                          : "text-gray-300"
                      }`}
                    >
                      {remaining} SEATS LEFT
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-[var(--color-plasma-orange)] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Campaign Flash Badge */}
                {plan.campaign?.isTimeLimited && (
                  <div className="p-2 border border-[var(--color-plasma-orange)]/40 bg-[var(--color-plasma-orange)]/5 text-[10px] uppercase tracking-wider text-[var(--color-plasma-orange)]">
                    Flash Sale Active • Expires:{" "}
                    {plan.campaign.flashSaleExpiresAt
                      ? new Date(plan.campaign.flashSaleExpiresAt).toLocaleString("en-IN")
                      : "Unset"}
                  </div>
                )}
              </div>

              {/* Actions Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setViewingEnrollmentsPlan(plan)}
                  className="px-3 py-2 border border-white/20 text-gray-300 text-xs uppercase tracking-wider hover:border-white hover:text-white transition-colors"
                >
                  View Enrollments ({plan.enrollments?.length || enrolled})
                </button>

                <button
                  type="button"
                  onClick={() => setEditingPlan(plan)}
                  className="px-4 py-2 bg-white text-black font-semibold text-xs uppercase tracking-wider hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors"
                >
                  Edit Configuration
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Modal */}
      <PortalPlanEditModal
        isOpen={Boolean(editingPlan)}
        onClose={() => setEditingPlan(null)}
        plan={editingPlan}
        onSave={handleSavePlan}
        isSaving={isSaving}
      />

      {/* Enrollments Modal */}
      <PortalPlanEnrollmentsModal
        isOpen={Boolean(viewingEnrollmentsPlan)}
        onClose={() => setViewingEnrollmentsPlan(null)}
        plan={viewingEnrollmentsPlan}
      />
    </div>
  );
}
