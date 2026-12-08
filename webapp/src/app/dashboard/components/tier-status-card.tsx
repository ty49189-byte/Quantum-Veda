"use client";

import React from "react";
import Link from "next/link";
import { PLAN_TIER_CONFIG, PlanTierKey, UserActivePlan } from "../hooks/use-dashboard-data";
import { usePlanCountdown } from "@/hooks/use-plan-countdown";

export interface TierStatusCardProps {
  isDataSyncing: boolean;
  userActivePlans: UserActivePlan[];
}

function TierPlanItem({ planItem }: { planItem: UserActivePlan }) {
  const config = PLAN_TIER_CONFIG[planItem.tierKey];
  const countdown = usePlanCountdown({
    expiresAt: planItem.expiresAt,
    purchasedAt: planItem.purchasedAt,
    durationMonths: planItem.durationMonths,
    tierKey: planItem.tierKey,
  });

  return (
    <div
      className={`bg-black/60 border ${
        countdown.isExpired ? "border-red-500/40" : config.borderClasses
      } p-6 md:p-8 relative rounded-none transition-all`}
    >
      {/* Top Row: Tier Badge and Membership Status */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`px-3 py-1 text-xs font-bold uppercase tracking-widest border ${config.badgeClasses}`}
          >
            {config.badge}
          </span>
          {countdown.isExpired ? (
            <span className="px-2.5 py-0.5 text-[10px] uppercase tracking-widest bg-red-500/10 text-red-400 border border-red-500/30 font-bold">
              EXPIRED ACCESS
            </span>
          ) : (
            <span className="px-2.5 py-0.5 text-[10px] uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
              ACTIVE ACCESS
            </span>
          )}
        </div>
        <div className="text-[10px] text-gray-400 uppercase tracking-widest">
          {countdown.isExpired
            ? `Expired on ${countdown.formattedExpiryDate}`
            : `Expires: ${countdown.formattedExpiryDate}`}
        </div>
      </div>

      {/* Plan Title & Summary */}
      <h3 className="text-2xl md:text-3xl font-bold uppercase tracking-wide text-white mb-2">
        {config.title}
      </h3>
      <p className="text-xs md:text-sm text-gray-300 leading-relaxed mb-6 max-w-3xl">
        {config.summary}
      </p>

      {/* Expiration Countdown & Visual Progress Bar */}
      {countdown.isExpired ? (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-red-400 uppercase tracking-widest">
              <span className="w-2 h-2 bg-red-500 inline-block animate-pulse" />
              <span>Membership Access Expired</span>
            </div>
            <p className="text-xs text-zinc-300">
              Your access expired on {countdown.formattedExpiryDate}. Renew your subscription or upgrade to maintain access to webinars, research mentorship, and internship tracks.
            </p>
          </div>
          <Link
            href="/mission-vikram#pricing"
            className="px-4 py-2.5 bg-red-500 hover:bg-red-400 text-black font-bold text-xs uppercase tracking-widest transition-colors shrink-0 text-center"
          >
            Renew / Upgrade Plan →
          </Link>
        </div>
      ) : (
        <div className="mb-6 p-4 bg-white/[0.03] border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-orange-400 font-bold uppercase tracking-widest">
              <span className="w-2 h-2 bg-emerald-400 inline-block animate-pulse" />
              <span>Active Time Remaining:</span>
              <span className="text-white font-mono">{countdown.formattedCountdown}</span>
            </div>
            <div className="text-[10px] text-zinc-400 uppercase tracking-widest">
              {countdown.daysLeft} Days / {planItem.durationMonths || 3} Months Track
            </div>
          </div>
          {/* Visual Progress Bar */}
          <div className="space-y-1.5">
            <div className="w-full bg-white/10 h-2 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-emerald-400 transition-all duration-1000"
                style={{ width: `${Math.max(2, countdown.percentRemaining)}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-zinc-400 uppercase tracking-widest">
              <span>Enrolled: {countdown.formattedStartDate}</span>
              <span>{countdown.percentRemaining.toFixed(0)}% Time Left</span>
              <span>Expires: {countdown.formattedExpiryDate}</span>
            </div>
          </div>
        </div>
      )}

      {/* Two Column Grid: Perks and Direct Community Links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 border-t border-white/10">
        {/* Left: Perks List */}
        <div className="lg:col-span-7 space-y-3">
          <h4 className="text-[11px] uppercase tracking-widest text-orange-400 font-bold flex items-center gap-2">
            <span>Program Benefits</span>
          </h4>
          <ul className="space-y-2.5">
            {config.perks.map((perk, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-xs text-gray-200">
                <span className="text-orange-500 font-bold mt-0.5">&gt;</span>
                <span className="leading-snug">{perk}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Direct Community Links */}
        <div className="lg:col-span-5 space-y-3">
          <h4 className="text-[11px] uppercase tracking-widest text-emerald-400 font-bold flex items-center gap-2">
            <span>Community & Resource Links</span>
          </h4>
          <div className="space-y-2.5">
            {config.communityLinks.map((link, idx) => (
              <a
                key={idx}
                href={link.url}
                target={link.url.startsWith("http") ? "_blank" : undefined}
                rel={link.url.startsWith("http") ? "noopener noreferrer" : undefined}
                className="block p-3 bg-white/5 border border-white/15 hover:border-orange-500/60 transition-colors group/link rounded-none"
              >
                <div className="flex items-center justify-between text-xs font-bold text-white group-hover/link:text-orange-400 uppercase tracking-wider mb-1">
                  <span>{link.label}</span>
                  <span className="text-[10px] text-orange-400">Open &rarr;</span>
                </div>
                <p className="text-[11px] text-gray-400 leading-normal">
                  {link.description}
                </p>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Footer: Order verification reference & Upgrade link */}
      <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-500 uppercase tracking-widest">
        <div className="flex flex-wrap items-center gap-4">
          <span>Order: {planItem.orderId || planItem.id}</span>
          <span>Amount: ₹{planItem.financials?.amountPaid ?? 1} (Confirmed Payment)</span>
        </div>
        <Link
          href="/mission-vikram#pricing"
          className="text-orange-400 hover:text-white uppercase tracking-wider transition-colors"
        >
          {countdown.isExpired ? "Renew / Upgrade Plan →" : "Upgrade / Extend Plan →"}
        </Link>
      </div>
    </div>
  );
}

export function TierStatusCard({
  isDataSyncing,
  userActivePlans,
}: TierStatusCardProps) {
  const activeCount = userActivePlans.filter((p) => {
    if (!p.expiresAt) return true;
    return new Date(p.expiresAt).getTime() > Date.now();
  }).length;
  const expiredCount = userActivePlans.length - activeCount;

  return (
    <div className="space-y-6 font-mono">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold uppercase tracking-[0.15em] text-white">
            Active Membership / Plan
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Your Mission Vikram tier benefits, perks, and direct community links.
          </p>
        </div>
        {userActivePlans.length > 0 && (
          <div className="flex items-center gap-2 self-start md:self-auto">
            {activeCount > 0 && (
              <span className="text-[11px] text-orange-400 bg-orange-500/10 border border-orange-500/30 px-3 py-1 uppercase tracking-widest">
                {activeCount} Active {activeCount === 1 ? "Tier" : "Tiers"}
              </span>
            )}
            {expiredCount > 0 && (
              <span className="text-[11px] text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-1 uppercase tracking-widest">
                {expiredCount} Expired {expiredCount === 1 ? "Tier" : "Tiers"}
              </span>
            )}
          </div>
        )}
      </div>

      {isDataSyncing ? (
        <div className="bg-black/40 border border-white/10 p-6 md:p-8 space-y-4 rounded-none">
          <div className="flex items-center gap-2 text-xs text-[var(--color-plasma-orange)] uppercase tracking-widest">
            <span className="w-2 h-2 bg-[var(--color-plasma-orange)]" />
            <span>Loading Membership Access...</span>
          </div>
          <div className="h-16 bg-white/5 w-full rounded-none" />
        </div>
      ) : userActivePlans.length > 0 ? (
        <div className="grid grid-cols-1 gap-6">
          {userActivePlans.map((planItem) => (
            <TierPlanItem key={planItem.id} planItem={planItem} />
          ))}
        </div>
      ) : (
        <div className="bg-white/5 border border-white/10 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 rounded-none">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-gray-400 uppercase tracking-widest">
              <span className="w-2 h-2 rounded-none bg-gray-500" />
              <span>No Active Mission Vikram Membership</span>
            </div>
            <h3 className="text-lg md:text-xl font-bold uppercase tracking-wider text-white">
              Join Mission Vikram: Learners • Innovators • Builder Program
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Enroll in Mission Vikram starting at ₹299 to unlock all aerospace webinars, physical Quantum Veda kits, competitive sprints, and 6-month research internships.
            </p>
          </div>
          <Link
            href="/mission-vikram#pricing"
            className="px-6 py-3 bg-transparent border border-orange-500 text-orange-400 hover:text-white hover:bg-orange-500 text-xs uppercase tracking-widest transition-all shrink-0 rounded-none text-center"
          >
            Explore Mission Vikram
          </Link>
        </div>
      )}
    </div>
  );
}
