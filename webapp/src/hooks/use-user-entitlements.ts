"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot, collection, query, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export type PlanTierKey = "learners" | "innovators" | "builder" | "fellowship";

export const TIER_RANKS: Record<string, number> = {
  learners: 1,
  innovators: 2,
  builder: 3,
  fellowship: 3,
};

export interface PlanExpiryInfo {
  expiresAt: string;
  isExpired: boolean;
  daysRemaining: number;
}

export type PlanExpiryMap = Record<string, PlanExpiryInfo>;

export interface PlanTierStatus {
  tierKey: PlanTierKey;
  isEnrolled: boolean;
  isActive: boolean;
  isExpired: boolean;
  expiresAt: string | null;
  enrolledAt: string | null;
  durationMonths: number;
}

export interface ActivePlanDetail {
  planId?: string;
  trackId?: string;
  enrolledAt?: string;
  expiresAt: string;
  isExpired: boolean;
  durationMonths: number;
  daysRemaining: number;
}

export interface UserPurchase {
  id: string;
  orderId?: string;
  paymentId?: string;
  eventId?: string;
  planId?: string;
  userId: string;
  financials?: { amountPaid: number; currency: string };
  status?: string;
  purchasedAt?: string;
  expiresAt?: string;
  durationMonths?: number;
  itemType?: "plan" | "event" | string;
  itemName?: string;
}

export function normalizePlanId(id?: string | null): PlanTierKey | string {
  if (!id || typeof id !== "string") return "";
  const s = id.toLowerCase().trim().replace(/[-_]program$/, "");
  if (s.includes("fellowship") || s.includes("builder")) return "builder";
  if (s.includes("innovator")) return "innovators";
  if (s.includes("learner")) return "learners";
  return s;
}

export function getPlanDurationMonths(normPlanId: string): number {
  const norm = (normPlanId || "").toLowerCase();
  if (norm.includes("builder") || norm.includes("fellowship")) return 12;
  if (norm.includes("innovator")) return 6;
  if (norm.includes("learner")) return 3;
  return 3;
}

export function computePlanExpiration(purchasedAtStr: string, durationMonths: number): Date {
  const d = new Date(purchasedAtStr);
  d.setMonth(d.getMonth() + durationMonths);
  return d;
}

export interface UserEntitlements {
  user: User | null;
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  userProfile: Record<string, any> | null;
  purchases: UserPurchase[];
  purchasedPlans: string[];
  activePlans: string[];
  activePlanDetails: ActivePlanDetail | null;
  planExpiryMap: Record<string, PlanExpiryInfo>;
  registeredEventIds: string[];
  hasPlan: (planId?: string | null) => boolean;
  hasActivePlan: (planId?: string | null) => boolean;
  getTierStatus: (planIdOrTrack?: string | null) => PlanTierStatus;
  isEventRegistered: (eventId?: string | null) => boolean;
  isEventUnlockedByPlan: (eventId?: string | null) => boolean;
  highestPlanTier: PlanTierKey | null;
  highestActiveTier: PlanTierKey | null;
  isLoading: boolean;
}

export function useUserEntitlements(): UserEntitlements {
  const [user, setUser] = useState<User | null>(null);
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  const [userProfile, setUserProfile] = useState<Record<string, any> | null>(null);
  const [purchases, setPurchases] = useState<UserPurchase[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [purchasesLoading, setPurchasesLoading] = useState(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (!currentUser) {
        setUserProfile(null);
        setPurchases([]);
        setProfileLoading(false);
        setPurchasesLoading(false);
      } else {
        setProfileLoading(true);
        setPurchasesLoading(true);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) return;

    // 1. Subscribe to User Profile Document in real time
    const userDocRef = doc(db, "users", user.uid);
    const unsubscribeUserDoc = onSnapshot(
      userDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          setUserProfile(docSnap.data());
        } else {
          setUserProfile(null);
        }
        setProfileLoading(false);
      },
      (err) => {
        console.warn("User profile onSnapshot warning:", err);
        setProfileLoading(false);
      }
    );

    // 2. Subscribe to Purchases Collection in real time
    const purchasesRef = collection(db, "purchases");
    const qPurchases = query(purchasesRef, where("userId", "==", user.uid));
    const unsubscribePurchases = onSnapshot(
      qPurchases,
      (snapshot) => {
        const list = snapshot.docs.map(
          (docSnap) => ({ id: docSnap.id, ...docSnap.data() } as UserPurchase)
        );
        list.sort(
          (a, b) => new Date(b.purchasedAt || 0).getTime() - new Date(a.purchasedAt || 0).getTime()
        );
        setPurchases(list);
        setPurchasesLoading(false);
      },
      (error) => {
        console.error("Purchases onSnapshot error:", error);
        setPurchasesLoading(false);
      }
    );

    return () => {
      unsubscribeUserDoc();
      unsubscribePurchases();
    };
  }, [user]);

  // Aggregate all ever-purchased plans from profile doc and purchases collection (historical)
  const purchasedPlans = useMemo(() => {
    const set = new Set<string>();

    // From userProfile.purchasedPlans array
    if (userProfile?.purchasedPlans && Array.isArray(userProfile.purchasedPlans)) {
      userProfile.purchasedPlans.forEach((p: string) => {
        const norm = normalizePlanId(p);
        if (norm) set.add(norm);
      });
    }

    // From purchases ledger
    purchases.forEach((p) => {
      const status = (p.status || "").toLowerCase();
      const isPaid = status === "completed" || status === "success" || status === "captured" || status === "paid" || !status;
      const isPlan = p.itemType === "plan" || !!p.planId || (p.itemName && p.itemName.toLowerCase().includes("mission vikram"));
      if (isPlan && isPaid) {
        const norm = normalizePlanId(p.planId || p.itemName);
        if (norm) set.add(norm);
      }
    });

    return Array.from(set);
  }, [userProfile, purchases]);

  // Expiration calculation & expiry map for all known plans
  const planExpiryMap = useMemo<Record<string, PlanExpiryInfo>>(() => {
    const rawMap: Record<string, { expiresAtDate: Date; durationMonths: number }> = {};
    const now = new Date();

    const recordPlan = (
      planIdentifier: string,
      purchasedAt?: string,
      expiresAt?: string,
      duration?: number
    ) => {
      const norm = normalizePlanId(planIdentifier);
      if (!norm) return;

      const durationMonths =
        typeof duration === "number" && duration > 0
          ? duration
          : getPlanDurationMonths(norm);

      let expiryDate: Date | null = null;
      if (expiresAt) {
        const parsed = new Date(expiresAt);
        if (!isNaN(parsed.getTime())) {
          expiryDate = parsed;
        }
      }

      if (!expiryDate && purchasedAt) {
        const start = new Date(purchasedAt);
        if (!isNaN(start.getTime())) {
          expiryDate = computePlanExpiration(purchasedAt, durationMonths);
        }
      }

      if (expiryDate) {
        const normKey = norm.toLowerCase().trim();
        const existingNorm = rawMap[normKey];
        if (!existingNorm || expiryDate.getTime() > existingNorm.expiresAtDate.getTime()) {
          rawMap[normKey] = { expiresAtDate: expiryDate, durationMonths };
        }

        const rawKey = planIdentifier.toLowerCase().trim();
        if (rawKey && rawKey !== normKey) {
          const existingRaw = rawMap[rawKey];
          if (!existingRaw || expiryDate.getTime() > existingRaw.expiresAtDate.getTime()) {
            rawMap[rawKey] = { expiresAtDate: expiryDate, durationMonths };
          }
        }
      }
    };

    // 1. From userProfile.activePlanDetails
    if (userProfile?.activePlanDetails) {
      const ap = userProfile.activePlanDetails;
      const pid = ap.planId || ap.trackId;
      if (pid) {
        recordPlan(pid, ap.enrolledAt, ap.expiresAt, ap.durationMonths);
      }
    }

    // 2. From purchases collection
    purchases.forEach((p) => {
      const status = (p.status || "").toLowerCase();
      const isPaid = status === "completed" || status === "success" || status === "captured" || status === "paid" || !status;
      const isPlan = p.itemType === "plan" || !!p.planId || (p.itemName && p.itemName.toLowerCase().includes("mission vikram"));

      if (isPaid && isPlan) {
        const pid = p.planId || p.itemName || "";
        recordPlan(pid, p.purchasedAt, p.expiresAt, p.durationMonths);
      }
    });

    // 3. Fallback for userProfile.purchasedPlans array
    if (userProfile?.purchasedPlans && Array.isArray(userProfile.purchasedPlans)) {
      userProfile.purchasedPlans.forEach((p: string) => {
        const norm = normalizePlanId(p);
        if (norm && !rawMap[norm]) {
          const fallbackDate = userProfile.createdAt || userProfile.updatedAt;
          if (fallbackDate) {
            recordPlan(p, fallbackDate, undefined, getPlanDurationMonths(norm));
          }
        }
      });
    }

    const resultMap: Record<string, PlanExpiryInfo> = {};
    const nowMs = now.getTime();

    for (const [key, val] of Object.entries(rawMap)) {
      const expMs = val.expiresAtDate.getTime();
      const isExpired = expMs <= nowMs;
      const diffMs = expMs - nowMs;
      const daysRemaining = isExpired ? 0 : Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

      resultMap[key] = {
        expiresAt: val.expiresAtDate.toISOString(),
        isExpired,
        daysRemaining,
      };
    }

    return resultMap;
  }, [userProfile, purchases]);

  // Active (unexpired) plans list
  const activePlans = useMemo<string[]>(() => {
    const set = new Set<string>();
    for (const [key, info] of Object.entries(planExpiryMap)) {
      if (!info.isExpired) {
        set.add(key);
        const norm = normalizePlanId(key);
        if (norm) set.add(norm);
      }
    }
    return Array.from(set);
  }, [planExpiryMap]);

  // Derived active plan details with expiration state
  const activePlanDetails = useMemo<ActivePlanDetail | null>(() => {
    // 1. Explicit activePlanDetails from profile doc if available
    if (userProfile?.activePlanDetails) {
      const ap = userProfile.activePlanDetails;
      const pid = ap.planId || ap.trackId;
      const norm = normalizePlanId(pid);
      const info = (pid && planExpiryMap[pid]) || (norm && planExpiryMap[norm]);
      if (info) {
        return {
          planId: ap.planId || norm,
          trackId: ap.trackId || norm,
          enrolledAt: ap.enrolledAt,
          expiresAt: info.expiresAt,
          isExpired: info.isExpired,
          durationMonths: ap.durationMonths || getPlanDurationMonths(norm),
          daysRemaining: info.daysRemaining,
        };
      }
    }

    // 2. Highest active tier from activePlans / planExpiryMap
    const tiers: PlanTierKey[] = ["builder", "innovators", "learners"];
    for (const tier of tiers) {
      const info = planExpiryMap[tier];
      if (info && !info.isExpired) {
        return {
          planId: tier,
          trackId: tier,
          expiresAt: info.expiresAt,
          isExpired: false,
          durationMonths: getPlanDurationMonths(tier),
          daysRemaining: info.daysRemaining,
        };
      }
    }

    // 3. Fallback to latest expired plan if all expired
    for (const tier of tiers) {
      const info = planExpiryMap[tier];
      if (info) {
        return {
          planId: tier,
          trackId: tier,
          expiresAt: info.expiresAt,
          isExpired: true,
          durationMonths: getPlanDurationMonths(tier),
          daysRemaining: 0,
        };
      }
    }

    return null;
  }, [userProfile, planExpiryMap]);

  // Aggregate registered event IDs from profile doc and purchases ledger
  const registeredEventIds = useMemo(() => {
    const set = new Set<string>();

    if (userProfile?.registeredEvents && Array.isArray(userProfile.registeredEvents)) {
      userProfile.registeredEvents.forEach((id: string) => {
        if (id && typeof id === "string") set.add(id);
      });
    }

    purchases.forEach((p) => {
      const status = (p.status || "").toLowerCase();
      const isPaid = status === "completed" || status === "success" || status === "captured" || status === "paid" || p.paymentId === "free" || !status;
      if (p.eventId && isPaid) {
        set.add(p.eventId);
      }
    });

    return Array.from(set);
  }, [userProfile, purchases]);

  // An expired plan does NOT grant active perks
  const hasPlan = useCallback(
    (planId?: string | null): boolean => {
      if (!planId) return false;
      const norm = normalizePlanId(planId);
      if (norm === "builder") {
        return activePlans.includes("builder") || activePlans.includes("fellowship");
      }
      return activePlans.includes(norm);
    },
    [activePlans]
  );

  // Status provider for UI plan cards and mission viewport
  const getTierStatus = useCallback(
    (planIdOrTrack?: string | null): PlanTierStatus => {
      const norm = (normalizePlanId(planIdOrTrack) || "learners") as PlanTierKey;
      const normKey = norm.toLowerCase();
      const rawKey = (planIdOrTrack || "").toLowerCase().trim();

      const info = (rawKey && planExpiryMap[rawKey]) || planExpiryMap[normKey];
      const isEnrolled = purchasedPlans.includes(normKey) || (rawKey ? purchasedPlans.includes(rawKey) : false);
      const isActive = activePlans.includes(normKey) || (rawKey ? activePlans.includes(rawKey) : false);
      const isExpired = info ? info.isExpired : (isEnrolled && !isActive);

      return {
        tierKey: norm,
        isEnrolled,
        isActive,
        isExpired,
        expiresAt: info ? info.expiresAt : null,
        enrolledAt: userProfile?.activePlanDetails?.enrolledAt || null,
        durationMonths: getPlanDurationMonths(norm),
      };
    },
    [planExpiryMap, purchasedPlans, activePlans, userProfile]
  );

  // Strict event registration check: returns true ONLY if user actually registered for this event
  const isEventRegistered = useCallback(
    (eventId?: string | null): boolean => {
      if (!eventId) return false;
      return registeredEventIds.includes(eventId);
    },
    [registeredEventIds]
  );

  // Active (unexpired) Mission Vikram plan holders unlock the ability to claim/register any event for FREE
  const isEventUnlockedByPlan = useCallback(
    (eventId?: string | null): boolean => {
      if (!eventId) return false;
      return activePlans.length > 0;
    },
    [activePlans]
  );

  const highestPlanTier = useMemo((): PlanTierKey | null => {
    if (activePlans.includes("builder") || activePlans.includes("fellowship")) return "builder";
    if (activePlans.includes("innovators")) return "innovators";
    if (activePlans.includes("learners")) return "learners";
    return null;
  }, [activePlans]);

  const isLoading = authLoading || (!!user && (profileLoading || purchasesLoading));

  return {
    user,
    userProfile,
    purchases,
    purchasedPlans,
    activePlans,
    activePlanDetails,
    planExpiryMap,
    registeredEventIds,
    hasPlan,
    hasActivePlan: hasPlan,
    getTierStatus,
    isEventRegistered,
    isEventUnlockedByPlan,
    highestPlanTier,
    highestActiveTier: highestPlanTier,
    isLoading,
  };
}
