"use client";

import React from "react";
import { TierPlanCard, PlanSelectPayload } from "./tier-plan-card";
import type { CheckoutStatus } from "@/hooks/use-checkout";
import { DynamicPlan } from "@/lib/plans";
import { PlanTierKey, PlanTierStatus, TIER_RANKS } from "@/hooks/use-user-entitlements";

export interface TierPricingGridProps {
  plans: DynamicPlan[];
  hasPlan: (planId?: string | null) => boolean;
  getTierStatus?: (planIdOrTrack?: string | null) => PlanTierStatus;
  highestActiveTier?: PlanTierKey | null;
  processingPlanId: string | null;
  checkoutStatus?: CheckoutStatus;
  checkoutError?: string | null;
  onSelectPlan: (payload: PlanSelectPayload) => void;
  onRetryPlan?: (payload: PlanSelectPayload) => void;
}

export function TierPricingGrid({
  plans,
  hasPlan,
  getTierStatus,
  highestActiveTier,
  processingPlanId,
  checkoutStatus = "idle",
  checkoutError,
  onSelectPlan,
  onRetryPlan,
}: TierPricingGridProps) {
  // Separate main displayed tracks (Learners, Innovators, Builder Digital) and Builder Kit companion
  const learnersPlan = plans.find((p) => p.id === "learners") || plans[0];
  const innovatorsPlan = plans.find((p) => p.id === "innovators") || plans[1];
  const builderDigitalPlan = plans.find((p) => p.id === "builder_no_kit") || plans[2];
  const builderWithKitPlan = plans.find((p) => p.id === "builder_with_kit");

  const displayPlans = [
    { main: learnersPlan, kit: undefined },
    { main: innovatorsPlan, kit: undefined },
    { main: builderDigitalPlan, kit: builderWithKitPlan },
  ];

  const userTierRank = highestActiveTier ? TIER_RANKS[highestActiveTier] || 0 : 0;
  const highestActiveTierName = highestActiveTier
    ? highestActiveTier.charAt(0).toUpperCase() + highestActiveTier.slice(1)
    : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch max-w-7xl mx-auto">
      {displayPlans.map(({ main, kit }) => {
        if (!main) return null;
        const trackKey = (main.trackId || main.id) as PlanTierKey;
        const cardRank = TIER_RANKS[trackKey] || 1;

        const status = getTierStatus
          ? getTierStatus(trackKey)
          : {
              tierKey: trackKey,
              isEnrolled: hasPlan(main.trackId) || hasPlan(main.id),
              isActive: hasPlan(main.trackId) || hasPlan(main.id),
              isExpired: false,
              expiresAt: null,
              enrolledAt: null,
              durationMonths: main.durationMonths,
            };

        const isCurrentProcessing =
          processingPlanId === main.id || (kit && processingPlanId === kit.id);

        const hasLowerActiveTier = userTierRank > 0 && userTierRank < cardRank;
        const hasHigherActiveTier = userTierRank > 0 && userTierRank > cardRank;

        return (
          <TierPlanCard
            key={main.id}
            plan={main}
            builderKitPlan={kit}
            isEnrolled={status.isEnrolled}
            isExpired={status.isExpired}
            expiresAt={status.expiresAt}
            enrolledAt={status.enrolledAt}
            hasLowerActiveTier={hasLowerActiveTier}
            hasHigherActiveTier={hasHigherActiveTier}
            highestActiveTierName={highestActiveTierName}
            isProcessing={Boolean(isCurrentProcessing)}
            checkoutStatus={isCurrentProcessing ? checkoutStatus : "idle"}
            checkoutError={isCurrentProcessing ? checkoutError : null}
            onSelectPlan={onSelectPlan}
            onRetryPlan={onRetryPlan}
          />
        );
      })}
    </div>
  );
}
