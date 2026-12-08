"use client";

import { useState, useEffect, useMemo } from "react";

export interface UsePlanCountdownOptions {
  expiresAt?: string | null;
  enrolledAt?: string | null;
  purchasedAt?: string | null;
  durationMonths?: number | null;
  tierKey?: string | null;
}

export interface PlanCountdownResult {
  isExpired: boolean;
  daysLeft: number;
  hoursLeft: number;
  minutesLeft: number;
  secondsLeft: number;
  formattedCountdown: string;
  progressPercent: number; // 0 to 100 (% of duration elapsed)
  percentRemaining: number; // 100 to 0 (% of duration remaining)
  formattedExpiryDate: string; // e.g. "24 Oct 2026"
  formattedStartDate: string;
  expiryDate: Date | null;
  startDate: Date | null;
  totalDurationMs: number;
  remainingMs: number;
}

/**
 * Resolves standard plan duration in months based on tier identifier.
 * Default mapping:
 * - Learners: 3 months
 * - Innovators: 6 months
 * - Builder / Fellowship: 12 months
 */
export function getDefaultDurationMonths(tierKey?: string | null): number {
  if (!tierKey) return 3;
  const s = tierKey.toLowerCase();
  if (s.includes("builder") || s.includes("fellowship")) return 12;
  if (s.includes("innovator")) return 6;
  return 3;
}

/**
 * Pure calculation helper to evaluate plan countdown state at a given timestamp.
 */
export function calculatePlanCountdown(
  options: UsePlanCountdownOptions,
  nowTimestamp: number = Date.now()
): PlanCountdownResult {
  const { expiresAt, enrolledAt, purchasedAt, durationMonths, tierKey } = options;

  const defaultMonths = getDefaultDurationMonths(tierKey);
  const resolvedMonths =
    typeof durationMonths === "number" && durationMonths > 0
      ? durationMonths
      : defaultMonths;

  // Resolve start date
  const startRaw = enrolledAt || purchasedAt;
  let startDate: Date | null = null;
  if (startRaw) {
    const parsed = new Date(startRaw);
    if (!isNaN(parsed.getTime())) {
      startDate = parsed;
    }
  }

  // Resolve expiry date
  let expiryDate: Date | null = null;
  if (expiresAt) {
    const parsed = new Date(expiresAt);
    if (!isNaN(parsed.getTime())) {
      expiryDate = parsed;
    }
  }

  // Fallbacks if dates are missing or invalid
  if (!expiryDate) {
    const base = startDate || new Date(nowTimestamp);
    expiryDate = new Date(base.getTime());
    expiryDate.setMonth(expiryDate.getMonth() + resolvedMonths);
  }

  if (!startDate) {
    // If startDate wasn't provided, deduce backwards from expiryDate
    startDate = new Date(
      expiryDate.getTime() - resolvedMonths * 30.4375 * 24 * 60 * 60 * 1000
    );
  }

  const startTime = startDate.getTime();
  const expiryTime = expiryDate.getTime();
  const totalDurationMs = Math.max(1, expiryTime - startTime);
  const remainingMs = expiryTime - nowTimestamp;

  const isExpired = remainingMs <= 0;

  let daysLeft = 0;
  let hoursLeft = 0;
  let minutesLeft = 0;
  let secondsLeft = 0;

  if (!isExpired) {
    const totalSeconds = Math.floor(remainingMs / 1000);
    daysLeft = Math.floor(totalSeconds / 86400);
    hoursLeft = Math.floor((totalSeconds % 86400) / 3600);
    minutesLeft = Math.floor((totalSeconds % 3600) / 60);
    secondsLeft = totalSeconds % 60;
  }

  // Progress percent: 0% at start -> 100% when expired
  const elapsedMs = Math.max(0, nowTimestamp - startTime);
  const progressPercent = isExpired
    ? 100
    : Math.min(100, Math.max(0, Math.round((elapsedMs / totalDurationMs) * 100)));
  const percentRemaining = isExpired
    ? 0
    : Math.max(0, Math.min(100, 100 - progressPercent));

  // Formatted countdown ticker
  let formattedCountdown = "Expired";
  if (!isExpired) {
    if (daysLeft > 0) {
      formattedCountdown = `${daysLeft}d ${hoursLeft}h ${minutesLeft}m ${secondsLeft}s left`;
    } else if (hoursLeft > 0) {
      formattedCountdown = `${hoursLeft}h ${minutesLeft}m ${secondsLeft}s left`;
    } else if (minutesLeft > 0) {
      formattedCountdown = `${minutesLeft}m ${secondsLeft}s left`;
    } else {
      formattedCountdown = `${secondsLeft}s left`;
    }
  }

  const formattedExpiryDate = expiryDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const formattedStartDate = startDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return {
    isExpired,
    daysLeft,
    hoursLeft,
    minutesLeft,
    secondsLeft,
    formattedCountdown,
    progressPercent,
    percentRemaining,
    formattedExpiryDate,
    formattedStartDate,
    expiryDate,
    startDate,
    totalDurationMs,
    remainingMs,
  };
}

/**
 * Reusable React Hook for dynamic real-time expiration countdown and progress tracking.
 *
 * Supports both options object and positional arguments:
 * `usePlanCountdown({ expiresAt, enrolledAt, durationMonths, tierKey })`
 * or
 * `usePlanCountdown(expiresAt, enrolledAt, tierKey)`
 */
export function usePlanCountdown(
  optionsOrExpiresAt?: string | null | UsePlanCountdownOptions,
  maybeEnrolledAt?: string | null,
  maybeTierKey?: string | null
): PlanCountdownResult {
  const options: UsePlanCountdownOptions = useMemo(() => {
    if (typeof optionsOrExpiresAt === "object" && optionsOrExpiresAt !== null) {
      return optionsOrExpiresAt;
    }
    return {
      expiresAt: optionsOrExpiresAt,
      enrolledAt: maybeEnrolledAt,
      tierKey: maybeTierKey,
    };
  }, [optionsOrExpiresAt, maybeEnrolledAt, maybeTierKey]);

  // Initial render uses Date.now(); interval runs client-side every second
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    setNow(Date.now());
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return useMemo(() => {
    return calculatePlanCountdown(options, now);
  }, [options, now]);
}
