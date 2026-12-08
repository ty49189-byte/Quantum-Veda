"use client";

import React, { useState } from "react";
import { PurchaseButton } from "@/components/ui/purchase-button";
import { getPlanPurchaseStatus } from "@/lib/purchase-status";
import type { CheckoutStatus } from "@/hooks/use-checkout";
import { DynamicPlan } from "@/lib/plans";
import { usePlanCountdown } from "@/hooks/use-plan-countdown";

export interface PlanSelectPayload {
  planId: string;
  title: string;
  cost: number;
  durationMonths: number;
}

export interface TierPlanCardProps {
  plan: DynamicPlan;
  builderKitPlan?: DynamicPlan; // Optional companion plan when this card is Builder tier
  isEnrolled: boolean;
  isExpired?: boolean;
  expiresAt?: string | null;
  enrolledAt?: string | null;
  hasLowerActiveTier?: boolean;
  hasHigherActiveTier?: boolean;
  highestActiveTierName?: string | null;
  isProcessing: boolean;
  checkoutStatus?: CheckoutStatus;
  checkoutError?: string | null;
  onSelectPlan: (payload: PlanSelectPayload) => void;
  onRetryPlan?: (payload: PlanSelectPayload) => void;
}

export function TierPlanCard({
  plan,
  builderKitPlan,
  isEnrolled,
  isExpired = false,
  expiresAt,
  enrolledAt,
  hasLowerActiveTier = false,
  hasHigherActiveTier = false,
  highestActiveTierName,
  isProcessing,
  checkoutStatus = "idle",
  checkoutError,
  onSelectPlan,
  onRetryPlan,
}: TierPlanCardProps) {
  const isBuilder = plan.trackId === "builder";
  const [kitMode, setKitMode] = useState<"no_kit" | "with_kit">("no_kit");

  // Determine active plan data depending on kit mode if builder
  const activePlan = isBuilder && kitMode === "with_kit" && builderKitPlan ? builderKitPlan : plan;

  const { pricing, campaign } = activePlan;
  const enrolled = pricing.membersEnrolled || 0;
  const earlyBirdLimit = pricing.earlyBirdLimit || 10;
  const slotsRemaining = Math.max(0, earlyBirdLimit - enrolled);

  // Check campaign expiry
  const now = new Date();
  const isCampaignExpired =
    campaign.isTimeLimited &&
    campaign.flashSaleExpiresAt &&
    new Date(campaign.flashSaleExpiresAt) < now;

  const isEarlyBirdActive = slotsRemaining > 0 && !isCampaignExpired;
  const effectiveCost = isEarlyBirdActive ? pricing.earlyBirdPrice : pricing.regularPrice;

  // Real-time plan countdown
  const countdown = usePlanCountdown({
    expiresAt,
    enrolledAt,
    tierKey: activePlan.trackId,
    durationMonths: activePlan.durationMonths,
  });

  const isTierExpired = isEnrolled && (isExpired || countdown.isExpired);
  const isTierActive = isEnrolled && !isTierExpired;
  const isCoveredByHigherTier = !isEnrolled && hasHigherActiveTier;

  // Button label determination with strict bracket syntax and WhatsApp indication
  let actionLabel = `[ ENROLL VIA WHATSAPP • ₹${effectiveCost} ]`;
  if (isTierExpired) {
    actionLabel = `[ RENEW VIA WHATSAPP • ₹${effectiveCost} ]`;
  } else if (hasLowerActiveTier) {
    actionLabel = `[ UPGRADE VIA WHATSAPP • ₹${effectiveCost} ]`;
  }

  const handleAction = () => {
    onSelectPlan({
      planId: activePlan.id,
      title: activePlan.title,
      cost: effectiveCost,
      durationMonths: activePlan.durationMonths,
    });
  };

  const handleRetry = () => {
    if (onRetryPlan) {
      onRetryPlan({
        planId: activePlan.id,
        title: activePlan.title,
        cost: effectiveCost,
        durationMonths: activePlan.durationMonths,
      });
    } else {
      handleAction();
    }
  };

  return (
    <div
      className={`border rounded-none p-6 md:p-8 flex flex-col justify-between relative transition-all duration-300 font-mono ${
        activePlan.featured
          ? "border-orange-500 bg-orange-950/10 md:-translate-y-2 shadow-[0_0_30px_rgba(249,115,22,0.15)]"
          : "border-white/10 bg-white/5 hover:border-white/30"
      }`}
    >
      {activePlan.featured && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-orange-500 text-black text-[9px] uppercase tracking-widest font-bold px-3 py-1">
          MOST POPULAR
        </div>
      )}

      <div>
        {/* Header row */}
        <div className="flex justify-between items-baseline mb-3 gap-2">
          <h3 className="text-xl font-bold uppercase tracking-wide text-white">
            {activePlan.title}
          </h3>
          {isTierActive && (
            <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/40 font-bold flex items-center gap-1.5 shrink-0">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-none inline-block animate-pulse" />
              <span>
                ENROLLED • {countdown.daysLeft > 0 ? `${countdown.daysLeft} DAYS LEFT` : `${countdown.hoursLeft}H LEFT`}
              </span>
            </span>
          )}
          {isTierExpired && (
            <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 bg-red-500/10 text-red-400 border border-red-500/40 font-bold shrink-0">
              EXPIRED
            </span>
          )}
          {isCoveredByHigherTier && (
            <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/40 font-bold shrink-0">
              INCLUDED IN {highestActiveTierName?.toUpperCase() || "MEMBERSHIP"}
            </span>
          )}
        </div>

        {/* Duration badge */}
        <div className="mb-4 inline-flex items-center gap-2 px-2.5 py-1 bg-white/[0.04] border border-white/10 text-[9px] uppercase tracking-widest text-orange-400 font-bold">
          <span>{activePlan.durationLabel} ACCESS</span>
        </div>

        <p className="text-xs text-gray-400 mb-6 leading-relaxed min-h-[36px]">
          {activePlan.description}
        </p>

        {/* Builder Hardware Kit Mode Switcher */}
        {isBuilder && builderKitPlan && (
          <div className="mb-6 p-1 bg-black/60 border border-white/10 grid grid-cols-2 gap-1 text-[9px] uppercase tracking-widest">
            <button
              type="button"
              onClick={() => setKitMode("no_kit")}
              className={`py-2 px-1 text-center transition-all cursor-pointer ${
                kitMode === "no_kit"
                  ? "bg-orange-500 text-black font-bold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              DIGITAL (₹{plan.pricing.earlyBirdPrice})
            </button>
            <button
              type="button"
              onClick={() => setKitMode("with_kit")}
              className={`py-2 px-1 text-center transition-all cursor-pointer ${
                kitMode === "with_kit"
                  ? "bg-orange-500 text-black font-bold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              WITH KIT (₹{builderKitPlan.pricing.earlyBirdPrice})
            </button>
          </div>
        )}

        {/* Dynamic Early-Bird Counter Banner */}
        {isEarlyBirdActive ? (
          <div className="mb-6 p-3 bg-orange-500/10 border border-orange-500/30 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-widest font-bold">
              <span className="text-orange-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-orange-500 rotate-45 inline-block" />
                EARLY-BIRD SPECIAL
              </span>
              <span className="text-white">
                {slotsRemaining} / {earlyBirdLimit} SEATS LEFT
              </span>
            </div>
            {/* Visual progress bar */}
            <div className="w-full bg-white/10 h-1 overflow-hidden">
              <div
                className="bg-orange-500 h-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.round((enrolled / earlyBirdLimit) * 100))}%`,
                }}
              />
            </div>
          </div>
        ) : (
          <div className="mb-6 p-2.5 bg-white/5 border border-white/10 text-center text-[9px] uppercase tracking-widest text-zinc-400">
            EARLY-BIRD LIMIT FILLED • STANDARD REGISTRATION
          </div>
        )}

        {/* Pricing Block */}
        <div className="flex flex-col mb-6 pb-6 border-b border-white/10">
          <div className="flex items-baseline gap-2.5">
            <span className="text-3xl md:text-4xl font-bold text-white tracking-tight">
              INR {effectiveCost}
            </span>
            {isEarlyBirdActive && (
              <span className="text-sm text-zinc-500 line-through">
                INR {pricing.regularPrice}
              </span>
            )}
          </div>
          <span className="text-[10px] text-gray-400 uppercase tracking-widest mt-1">
            Valid for {activePlan.durationLabel}
          </span>
        </div>

        {/* Feature List */}
        <div className="space-y-3 mb-8">
          <div className="text-[10px] uppercase tracking-widest text-orange-400 font-bold mb-3">
            WHAT&apos;S INCLUDED:
          </div>
          <ul className="space-y-2.5">
            {activePlan.features.map((feature, fIdx) => (
              <li key={fIdx} className="flex items-start gap-2.5 text-xs text-gray-300">
                <span className="text-orange-500 font-bold mt-0.5">&gt;</span>
                <span className="leading-snug">{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <PurchaseButton
        status={getPlanPurchaseStatus(
          activePlan.trackId,
          isTierActive || isCoveredByHigherTier,
          checkoutStatus,
          isProcessing || checkoutStatus === "failed"
        )}
        variant={activePlan.featured ? "primary" : "outline"}
        size="lg"
        fullWidth
        label={actionLabel}
        processingLabel="[ CONNECTING TO WHATSAPP... ]"
        registeredLabel="[ MANAGE IN DASHBOARD → ]"
        registeredHref="/dashboard?tab=registered"
        errorMessage={checkoutError}
        onAction={handleAction}
        onRetry={handleRetry}
      />
    </div>
  );
}
