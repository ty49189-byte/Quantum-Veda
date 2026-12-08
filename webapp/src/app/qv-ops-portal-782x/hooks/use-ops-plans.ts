"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot } from "firebase/firestore";
import {
  DynamicPlan,
  FALLBACK_PLANS,
  AdminPlanWithEnrollments,
} from "@/lib/plans";

export function useOpsPlans(isAuthenticated: boolean, adminKey: string) {
  const [plans, setPlans] = useState<AdminPlanWithEnrollments[]>(() =>
    Object.values(FALLBACK_PLANS)
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch full plans with enrollments subcollection from Admin API
  const fetchAdminPlans = useCallback(
    async (key = adminKey) => {
      if (!key) return;
      setIsLoading(true);
      setError(null);
      try {
        const backendUrl =
          process.env.NEXT_PUBLIC_API_URL || "https://api.quzar.in";
        const res = await fetch(`${backendUrl}/api/admin-plans`, {
          headers: {
            "x-admin-key": key,
          },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `HTTP ${res.status}`);
        }

        const data = await res.json();
        if (Array.isArray(data.plans) && data.plans.length > 0) {
          setPlans(data.plans);
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to load admin plans";
        console.warn("[useOpsPlans] API fetch error:", message);
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [adminKey]
  );

  // Real-time Firestore sync for real-time seat decrementing
  useEffect(() => {
    if (!isAuthenticated || !db) return;

    try {
      const plansRef = collection(db, "plans");
      const unsubscribe = onSnapshot(
        plansRef,
        (snap) => {
          if (!snap.empty) {
            setPlans((prevPlans) => {
              const updated = snap.docs.map((d) => {
                const liveData = d.data() as DynamicPlan;
                const existing = prevPlans.find((p) => p.id === d.id);
                return {
                  ...(existing || FALLBACK_PLANS[d.id] || {}),
                  ...liveData,
                  id: d.id as DynamicPlan["id"],
                  enrollments: existing?.enrollments || [],
                } as AdminPlanWithEnrollments;
              });

              // Keep all 4 canonical keys present
              const order: DynamicPlan["id"][] = [
                "learners",
                "innovators",
                "builder_no_kit",
                "builder_with_kit",
              ];
              return order.map((key) => {
                const found = updated.find((u) => u.id === key);
                return (
                  found ||
                  prevPlans.find((p) => p.id === key) ||
                  FALLBACK_PLANS[key]
                );
              });
            });
          }
        },
        (err) => {
          console.warn("[useOpsPlans] Firestore listener warning:", err);
        }
      );

      return () => unsubscribe();
    } catch (err) {
      console.warn("[useOpsPlans] Failed to initialize snapshot:", err);
    }
  }, [isAuthenticated]);

  // Initial fetch on auth
  useEffect(() => {
    if (isAuthenticated && adminKey) {
      fetchAdminPlans(adminKey);
    }
  }, [isAuthenticated, adminKey, fetchAdminPlans]);

  // Update a plan via Admin API
  const updatePlan = useCallback(
    async (payload: {
      planId: string;
      pricing?: {
        earlyBirdPrice?: number;
        regularPrice?: number;
        earlyBirdLimit?: number;
        membersEnrolled?: number;
        totalCapacity?: number;
      };
      campaign?: {
        isTimeLimited: boolean;
        flashSaleStartsAt: string | null;
        flashSaleExpiresAt: string | null;
      };
      durationMonths?: number;
      durationLabel?: string;
      status?: "active" | "paused" | "sold_out";
      description?: string;
      features?: string[];
    }) => {
      setIsSaving(true);
      setError(null);
      try {
        const backendUrl =
          process.env.NEXT_PUBLIC_API_URL || "https://api.quzar.in";
        const res = await fetch(`${backendUrl}/api/admin-plans`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "x-admin-key": adminKey,
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `HTTP ${res.status}`);
        }

        const data = await res.json();
        // Refresh local plans
        await fetchAdminPlans(adminKey);
        return data.plan;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to update plan";
        setError(message);
        throw err;
      } finally {
        setIsSaving(false);
      }
    },
    [adminKey, fetchAdminPlans]
  );

  // Computed metrics
  const metrics = useMemo(() => {
    let totalEnrolled = 0;
    let totalEarlyBirdRemaining = 0;
    let totalActivePlans = 0;
    let totalCalculatedRevenue = 0;

    plans.forEach((p) => {
      const enrolled = p.pricing?.membersEnrolled || 0;
      const limit = p.pricing?.earlyBirdLimit || 0;
      const remaining = Math.max(0, limit - enrolled);

      totalEnrolled += enrolled;
      totalEarlyBirdRemaining += remaining;
      if (p.status === "active") totalActivePlans += 1;

      // Calculate revenue from actual enrollments or enrolled * earlyBirdPrice
      if (p.enrollments && p.enrollments.length > 0) {
        p.enrollments.forEach((e) => {
          totalCalculatedRevenue += e.amount || 0;
        });
      } else {
        totalCalculatedRevenue += enrolled * (p.pricing?.earlyBirdPrice || 0);
      }
    });

    return {
      totalEnrolled,
      totalEarlyBirdRemaining,
      totalActivePlans,
      totalCalculatedRevenue,
    };
  }, [plans]);

  return {
    plans,
    isLoading,
    isSaving,
    error,
    metrics,
    fetchAdminPlans,
    updatePlan,
  };
}
