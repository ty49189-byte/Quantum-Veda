"use client";

import React from "react";
import { Award, Users, Eye } from "lucide-react";
import type { LivePlan, LivePurchase, LiveUser } from "./plans-types";
import { getEnrolledStudentsForPlan, matchPurchasesForPlan } from "./plans-types";

export interface CohortMatrixTableProps {
  plans: LivePlan[];
  purchases: LivePurchase[];
  users: LiveUser[];
  onViewRoster: (plan: LivePlan) => void;
  onInspect?: (plan: LivePlan) => void;
}

export function CohortMatrixTable({
  plans,
  purchases,
  users,
  onViewRoster,
  onInspect,
}: CohortMatrixTableProps) {
  if (!plans || plans.length === 0) {
    return null;
  }

  return (
    <div className="border border-white/10 bg-white/[0.02]">
      {/* Table Section Header */}
      <div className="p-3 border-b border-white/10 flex items-center justify-between">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Award className="w-3.5 h-3.5 text-[var(--color-plasma-orange)]" />
          <span>COHORT COMPARISON & CROSS-REFERENCE MATRIX</span>
        </h3>
        <span className="text-[10px] text-zinc-400 uppercase font-mono">
          All {plans.length} Curriculum Tracks
        </span>
      </div>

      {/* Responsive Matrix Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse font-mono">
          <thead>
            <tr className="border-b border-white/10 text-zinc-400 text-[10px] uppercase bg-black">
              <th className="py-3 px-4">Track ID & Title</th>
              <th className="py-3 px-4">Duration</th>
              <th className="py-3 px-4">Hardware</th>
              <th className="py-3 px-4">Tuition (Early / Reg)</th>
              <th className="py-3 px-4">Subcollection (plans/.../enrollments)</th>
              <th className="py-3 px-4">Verified Paid</th>
              <th className="py-3 px-4">Enrolled Students</th>
              <th className="py-3 px-4">Capacity & Open</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {plans.map((p) => {
              const enrolledStudents = getEnrolledStudentsForPlan(p, purchases, users);
              const matchedP = matchPurchasesForPlan(p, purchases);
              const subDocs = Array.isArray(p.enrollments) ? p.enrollments : [];
              const completedP = matchedP.filter(
                (item) => item.status === "completed" || item.status === "free"
              );
              const cap = p.pricing?.totalCapacity || 50;
              const stored = p.pricing?.membersEnrolled ?? 0;
              const effective = Math.max(
                enrolledStudents.length,
                subDocs.length,
                stored,
                p.enrolledStudents ?? 0
              );
              const open = Math.max(0, cap - effective);

              const earlyPrice = p.pricing?.earlyBirdPrice ?? 0;
              const regPrice = p.pricing?.regularPrice ?? 0;

              return (
                <tr
                  key={p.id}
                  className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                >
                  {/* Track ID & Title */}
                  <td className="py-3 px-4">
                    <div className="font-bold text-white uppercase">{p.title || p.id}</div>
                    <div className="text-[10px] text-zinc-500 font-mono">
                      {p.trackId || p.id}
                    </div>
                  </td>

                  {/* Duration */}
                  <td className="py-3 px-4 text-zinc-300">
                    {p.durationLabel || `${p.durationMonths || 6} mo`}
                  </td>

                  {/* Hardware */}
                  <td className="py-3 px-4">
                    {p.kitIncluded ? (
                      <span className="px-2 py-0.5 border border-amber-400/40 text-amber-300 text-[10px] uppercase font-bold">
                        Kit Included
                      </span>
                    ) : (
                      <span className="text-[10px] text-zinc-400 uppercase">
                        Digital Track
                      </span>
                    )}
                  </td>

                  {/* Tuition */}
                  <td className="py-3 px-4 font-mono">
                    <span className="text-[var(--color-plasma-orange)] font-bold">
                      ₹{earlyPrice.toLocaleString("en-IN")}
                    </span>
                    <span className="text-zinc-500 mx-1">/</span>
                    <span className="text-zinc-400">
                      ₹{regPrice.toLocaleString("en-IN")}
                    </span>
                  </td>

                  {/* Subcollection Count */}
                  <td className="py-3 px-4 text-[var(--color-plasma-orange)] font-mono font-bold tabular-nums">
                    {subDocs.length} docs
                  </td>

                  {/* Verified Paid */}
                  <td className="py-3 px-4 text-emerald-400 font-mono font-bold tabular-nums">
                    {completedP.length} orders
                  </td>

                  {/* Enrolled Students */}
                  <td className="py-3 px-4 text-cyan-400 font-mono font-bold tabular-nums">
                    {enrolledStudents.length} students
                  </td>

                  {/* Capacity & Open Seats */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-white tabular-nums">
                        {effective}/{cap}
                      </span>
                      <span className="text-[10px] text-emerald-400 font-mono">
                        ({open} open)
                      </span>
                    </div>
                  </td>

                  {/* Roster & Inspect Trigger Buttons */}
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewRoster(p)}
                        className="px-2.5 py-1 border border-cyan-500/40 text-[10px] uppercase text-cyan-300 hover:bg-cyan-500/20 hover:text-white transition-colors cursor-pointer font-bold inline-flex items-center gap-1"
                        title="View Student Enrollment Roster"
                      >
                        <Users className="w-3 h-3" />
                        <span>ROSTER ({enrolledStudents.length})</span>
                      </button>

                      {onInspect && (
                        <button
                          type="button"
                          onClick={() => onInspect(p)}
                          className="px-2 py-1 border border-white/20 text-[10px] uppercase text-zinc-300 hover:text-white hover:border-white transition-colors cursor-pointer font-mono inline-flex items-center gap-1"
                          title="Inspect Raw Plan Definition"
                        >
                          <Eye className="w-3 h-3" />
                          <span>INSPECT</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
