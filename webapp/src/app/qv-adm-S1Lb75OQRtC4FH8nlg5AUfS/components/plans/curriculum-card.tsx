"use client";

import React, { useMemo } from "react";
import {
  Users,
  Sparkles,
  Check,
  IndianRupee,
  Layers,
  Clock,
  Eye,
  ShieldCheck,
  Box,
  FileCode,
} from "lucide-react";
import type { LivePlan, LivePurchase, LiveUser } from "./plans-types";
import {
  DEFAULT_TRACK_FEATURES,
  getEnrolledStudentsForPlan,
  matchPurchasesForPlan,
  matchUsersForPlan,
} from "./plans-types";

export interface CurriculumCardProps {
  plan: LivePlan;
  purchases: LivePurchase[];
  users: LiveUser[];
  onOpenRoster: (plan: LivePlan) => void;
  onInspect: (plan: LivePlan) => void;
}

export function CurriculumCard({
  plan,
  purchases,
  users,
  onOpenRoster,
  onInspect,
}: CurriculumCardProps) {
  // Cross-referenced data resolution
  const enrolledStudents = useMemo(
    () => getEnrolledStudentsForPlan(plan, purchases, users),
    [plan, purchases, users]
  );
  const matchedPurchases = useMemo(
    () => matchPurchasesForPlan(plan, purchases),
    [plan, purchases]
  );
  const matchedUsers = useMemo(
    () => matchUsersForPlan(plan, users),
    [plan, users]
  );
  const subcollectionDocs = Array.isArray(plan.enrollments) ? plan.enrollments : [];
  const verifiedPurchases = matchedPurchases.filter(
    (p) => p.status === "completed" || p.status === "free"
  );

  const totalCapacity = plan.pricing?.totalCapacity || 50;
  const storedEnrolled = plan.pricing?.membersEnrolled ?? 0;
  const effectiveEnrolled = Math.max(
    enrolledStudents.length,
    subcollectionDocs.length,
    matchedPurchases.length,
    matchedUsers.length,
    storedEnrolled,
    plan.enrolledStudents ?? 0
  );
  const remainingSeats = Math.max(0, totalCapacity - effectiveEnrolled);
  const occupancyPct = Math.min(
    100,
    Math.round((effectiveEnrolled / totalCapacity) * 100)
  );

  const earlyBirdPrice = plan.pricing?.earlyBirdPrice ?? 0;
  const regularPrice = plan.pricing?.regularPrice ?? 0;
  const earlyBirdLimit = plan.pricing?.earlyBirdLimit ?? 10;
  const earlyBirdActive = effectiveEnrolled < earlyBirdLimit;
  const savingsAmount = Math.max(0, regularPrice - earlyBirdPrice);
  const savingsPct =
    regularPrice > 0 ? Math.round((savingsAmount / regularPrice) * 100) : 0;

  // Track specific inclusions
  const featuresList =
    plan.features && plan.features.length > 0
      ? plan.features
      : DEFAULT_TRACK_FEATURES[plan.id] || [
          "Comprehensive aerospace curriculum access",
          "Direct engineering mentorship from industry pioneers",
          "Hands-on mission simulation & technical labs",
          "Verified Mission Vikram credential upon completion",
        ];

  // Determine progress bar visual color
  const getProgressBarColor = () => {
    if (occupancyPct >= 85) return "bg-[var(--color-plasma-orange)]";
    if (occupancyPct >= 50) return "bg-amber-400";
    return "bg-emerald-400";
  };

  return (
    <div className="border border-white/10 bg-white/[0.02] flex flex-col justify-between hover:border-white/20 transition-all duration-200 relative group">
      {/* Corner accent glow on hover */}
      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[var(--color-plasma-orange)] opacity-0 group-hover:opacity-100 transition-opacity" />

      {/* Card Body */}
      <div className="p-4 space-y-4">
        {/* Header: Track Status & Duration */}
        <div className="flex items-center justify-between gap-2 border-b border-white/5 pb-2.5">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                plan.status === "active" ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            <span className="text-[10px] uppercase tracking-wider text-zinc-300 font-bold">
              {plan.status || "ACTIVE"}
            </span>
          </div>

          {/* Duration Badge */}
          <div className="flex items-center gap-1 text-[10px] text-zinc-400 border border-white/10 px-2 py-0.5 bg-black">
            <Clock className="w-2.5 h-2.5 text-zinc-400" />
            <span>{plan.durationLabel || `${plan.durationMonths || 6} Months`}</span>
          </div>
        </div>

        {/* Plan Title & Hardware Badge */}
        <div>
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9px] text-[var(--color-plasma-orange)] tracking-widest font-mono uppercase">
              TRACK: {plan.trackId || plan.id.replace(/_/g, " ")}
            </span>
            {plan.kitIncluded ? (
              <span className="text-[9px] text-amber-300 border border-amber-400/30 px-1.5 py-0.2 bg-amber-950/20 flex items-center gap-1 uppercase">
                <Box className="w-2.5 h-2.5 text-amber-300" />
                KIT INCLUDED
              </span>
            ) : (
              <span className="text-[9px] text-zinc-400 border border-white/10 px-1.5 py-0.2 bg-black uppercase">
                DIGITAL TRACK
              </span>
            )}
          </div>
          <h3 className="text-sm font-bold text-white mt-1 uppercase tracking-tight leading-snug">
            {plan.title || plan.id}
          </h3>
          {plan.description && (
            <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
              {plan.description}
            </p>
          )}
        </div>

        {/* True Pricing Block */}
        <div className="border border-white/10 p-3 bg-black space-y-1.5">
          <div className="text-[9px] text-zinc-500 uppercase tracking-widest flex items-center justify-between">
            <span>COHORT TUITION</span>
            {earlyBirdActive && (
              <span className="text-amber-400 flex items-center gap-1 font-bold">
                <Sparkles className="w-2.5 h-2.5" />
                EARLY BIRD TIER
              </span>
            )}
          </div>

          <div className="flex items-baseline gap-2">
            <div className="flex items-center text-lg font-bold text-[var(--color-plasma-orange)] tabular-nums">
              <IndianRupee className="w-4 h-4 inline" />
              <span>{earlyBirdPrice.toLocaleString("en-IN")}</span>
            </div>

            {regularPrice > earlyBirdPrice && (
              <div className="flex items-center text-xs text-zinc-500 line-through tabular-nums">
                <IndianRupee className="w-3 h-3 inline" />
                <span>{regularPrice.toLocaleString("en-IN")}</span>
              </div>
            )}

            {savingsPct > 0 && (
              <span className="text-[10px] text-emerald-400 font-bold ml-auto border border-emerald-500/20 bg-emerald-950/20 px-1.5 py-0.5">
                SAVE {savingsPct}%
              </span>
            )}
          </div>

          <div className="text-[9px] text-zinc-400 flex items-center justify-between pt-1 border-t border-white/5">
            <span>Early Bird Quota:</span>
            <span className="text-white font-mono font-bold">
              {earlyBirdLimit} seats max
            </span>
          </div>
        </div>

        {/* Live Cross-Referenced Enrollment Matrix */}
        <div className="border border-white/10 p-3 bg-white/[0.01] space-y-2">
          <div className="text-[9px] text-zinc-400 uppercase tracking-wider font-bold flex items-center justify-between">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span>Cross-Referenced Enrollments</span>
            </span>
            <span className="text-[9px] text-cyan-400 font-mono font-bold">
              {effectiveEnrolled} Enrolled
            </span>
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between items-center text-zinc-400">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3 text-cyan-400" />
                <span>Live Enrolled Students:</span>
              </span>
              <span className="font-bold text-cyan-300 font-mono tabular-nums">
                {enrolledStudents.length} students
              </span>
            </div>

            <div className="flex justify-between items-center text-zinc-400">
              <span className="flex items-center gap-1">
                <Layers className="w-3 h-3 text-[var(--color-plasma-orange)]" />
                <span>Direct Subcollection:</span>
              </span>
              <span className="font-bold text-[var(--color-plasma-orange)] font-mono tabular-nums">
                {subcollectionDocs.length} enrollments
              </span>
            </div>

            <div className="flex justify-between items-center text-zinc-400">
              <span className="flex items-center gap-1">
                <Check className="w-3 h-3 text-emerald-400" />
                <span>Verified Purchases:</span>
              </span>
              <span className="font-bold text-emerald-400 font-mono tabular-nums">
                {verifiedPurchases.length} paid
              </span>
            </div>

            <div className="flex justify-between items-center text-zinc-400">
              <span className="flex items-center gap-1">
                <FileCode className="w-3 h-3 text-zinc-500" />
                <span>Stored Counter:</span>
              </span>
              <span className="font-bold text-zinc-300 font-mono tabular-nums">
                {storedEnrolled}
              </span>
            </div>
          </div>

          {/* Student Roster Preview & Quick Action */}
          <div className="pt-2 border-t border-white/5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-400 uppercase font-bold">Student Roster Preview</span>
              <button
                type="button"
                onClick={() => onOpenRoster(plan)}
                className="text-[10px] text-cyan-400 hover:text-white font-mono uppercase font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>View All ({enrolledStudents.length}) &rarr;</span>
              </button>
            </div>

            {enrolledStudents.length > 0 ? (
              <div className="space-y-1">
                {enrolledStudents.slice(0, 2).map((c) => (
                  <div
                    key={c.userId}
                    className="flex items-center justify-between text-[10px] bg-black/40 border border-white/5 px-2 py-1 font-mono"
                  >
                    <span className="text-cyan-300 font-bold truncate max-w-[120px]" title={c.userId}>
                      {c.userId}
                    </span>
                    <span className="text-zinc-500 truncate max-w-[100px] text-[9px]">
                      {c.email !== "—" ? c.email : c.name}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[10px] text-zinc-500 italic py-0.5">
                No students registered in this track yet
              </div>
            )}
          </div>
        </div>

        {/* Capacity & Progress Meter */}
        <div className="space-y-1.5 border border-white/10 p-3 bg-black">
          <div className="flex justify-between items-center text-[10px] uppercase">
            <span className="text-zinc-400">Cohort Fill Rate</span>
            <span className="text-white font-bold tabular-nums font-mono">
              {effectiveEnrolled} / {totalCapacity} Seats ({occupancyPct}%)
            </span>
          </div>

          {/* Progress Meter Bar */}
          <div className="w-full bg-zinc-900 h-2 border border-white/10 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${getProgressBarColor()}`}
              style={{ width: `${Math.max(4, occupancyPct)}%` }}
            />
          </div>

          <div className="flex justify-between items-center text-[9px] text-zinc-400 pt-0.5">
            <span>
              {remainingSeats > 0 ? (
                <span className="text-emerald-400 font-bold">
                  {remainingSeats} seats remaining
                </span>
              ) : (
                <span className="text-rose-400 font-bold">COHORT FULL</span>
              )}
            </span>
            <span>Max {totalCapacity}</span>
          </div>
        </div>

        {/* Features Checklist */}
        <div className="space-y-1.5 border-t border-white/5 pt-3">
          <div className="text-[9px] text-zinc-400 uppercase tracking-wider font-bold mb-1">
            Curriculum Inclusions:
          </div>
          <ul className="space-y-1.5">
            {featuresList.slice(0, 4).map((feat, idx) => (
              <li
                key={idx}
                className="text-[10px] text-zinc-300 flex items-start gap-1.5 leading-snug"
              >
                <Check className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                <span>{feat}</span>
              </li>
            ))}
            {featuresList.length > 4 && (
              <li className="text-[9px] text-zinc-500 italic pl-4.5">
                +{featuresList.length - 4} additional curriculum modules
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Card Footer: Inspect Raw JSON & Student Roster Button */}
      <div className="p-3 border-t border-white/10 bg-white/[0.01] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenRoster(plan)}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-cyan-950/40 border border-cyan-500/40 text-[10px] uppercase text-cyan-300 hover:bg-cyan-500/20 hover:text-white transition-colors cursor-pointer font-mono font-bold"
        >
          <Users className="w-3 h-3" />
          <span>ROSTER ({enrolledStudents.length})</span>
        </button>

        <button
          type="button"
          onClick={() => onInspect(plan)}
          className="flex items-center gap-1.5 px-2.5 py-1 border border-white/20 text-[10px] uppercase text-zinc-300 hover:text-white hover:border-white transition-colors cursor-pointer font-mono"
        >
          <Eye className="w-3 h-3" />
          <span>INSPECT</span>
        </button>
      </div>
    </div>
  );
}

export default CurriculumCard;
