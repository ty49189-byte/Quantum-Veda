import type { LivePlan, LivePurchase, LiveUser } from "../../page";
export type { LivePlan, LivePurchase, LiveUser };

export interface PlansPanelProps {
  plans: LivePlan[];
  purchases: LivePurchase[];
  users: LiveUser[];
  isLoading?: boolean;
  onInspectRecord?: (title: string, data: Record<string, unknown>) => void;
  onInspectPlan?: (plan: LivePlan) => void;
  onRefresh?: () => void;
}

export interface EnrolledStudent {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  enrolledAt: string;
  orderId?: string;
  paymentId?: string;
  source: "Subcollection" | "Purchase" | "Entitlement";
  sourceLabel: string;
  status: string;
}

// Fallback features for standard tracks if database array is empty
export const DEFAULT_TRACK_FEATURES: Record<string, string[]> = {
  builder_no_kit: [
    "Verified Aerospace Internship (min 4-6 months) with Mission Vikram",
    "Digital Flight Software, Payload Simulation & CubeSat Architecture",
    "Satellite communications, OBC interfacing & ground decoding",
    "Bi-weekly private engineering war-room sessions with founders",
    "Priority consideration for orbital deployment cohorts",
  ],
  builder_with_kit: [
    "Everything in Builder Digital Track included",
    "Physical Space-Grade Hardware Development Kit delivered directly",
    "CubeSat structural chassis, EPS power board, payload sensor suite",
    "VHF/UHF ground station transceiver antenna & SDR setup",
    "Physical bench testing & verified flight payload calibration",
  ],
  innovators: [
    "6-Month Deep-Dive Curriculum on Spacecraft Systems Engineering",
    "Satellite Subsystems, Power Budgets & Orbital Mechanics modeling",
    "Hands-on communications architecture & STK orbital flight path projects",
    "Masterclasses with ISRO, NASA & private aerospace veterans",
    "Verified Certificate of Advanced Astronautical Competency",
  ],
  learners: [
    "3-Month Foundational Aerospace & Space Science Master Curriculum",
    "Core orbital mechanics, satellite orbits & launch propulsion",
    "Case studies on Chandrayaan-3, Aditya-L1 & Gaganyaan missions",
    "Live interactive Q&A workshops with aerospace mentors",
    "Official Mission Vikram Student Fellowship Credential",
  ],
};

export function formatSimpleDate(val?: string | null): string {
  if (!val) return "—";
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    return d.toISOString().split("T")[0];
  } catch {
    return val;
  }
}

export function matchPurchasesForPlan(plan: LivePlan, purchases: LivePurchase[]): LivePurchase[] {
  const planIdLower = (plan.id || "").toLowerCase();
  const trackIdLower = (plan.trackId || "").toLowerCase();

  return purchases.filter((p) => {
    const pPlanId = (p.planId || (p.raw?.planId as string) || "").toLowerCase();
    const itemName = (p.itemName || "").toLowerCase();

    // Direct planId match
    if (pPlanId === planIdLower) return true;

    // Builder no kit / digital track
    if (planIdLower === "builder_no_kit") {
      if (pPlanId === "builder_no_kit") return true;
      if (itemName.includes("builder") && (itemName.includes("digital") || itemName.includes("no kit"))) return true;
      if (pPlanId === "fellowship" && !itemName.includes("hardware") && !itemName.includes("with kit")) return true;
    }

    // Builder with kit / hardware track
    if (planIdLower === "builder_with_kit") {
      if (pPlanId === "builder_with_kit") return true;
      if (itemName.includes("builder") && (itemName.includes("hardware") || itemName.includes("with kit"))) return true;
    }

    // Innovators
    if (planIdLower === "innovators" || trackIdLower === "innovators") {
      if (pPlanId === "innovators" || itemName.includes("innovator")) return true;
    }

    // Learners
    if (planIdLower === "learners" || trackIdLower === "learners") {
      if (pPlanId === "learners" || itemName.includes("learner")) return true;
    }

    // Generic builder/fellowship fallback
    if (planIdLower.includes("builder") || trackIdLower.includes("builder")) {
      if (pPlanId === "fellowship" || pPlanId.includes("builder") || itemName.includes("builder") || itemName.includes("fellowship")) {
        return true;
      }
    }

    return false;
  });
}

export function matchUsersForPlan(plan: LivePlan, users: LiveUser[]): LiveUser[] {
  const planIdLower = (plan.id || "").toLowerCase();
  const trackIdLower = (plan.trackId || "").toLowerCase();

  return users.filter((u) => {
    const userPlans = (u.purchasedPlans || []).map((p) => (p || "").toLowerCase());

    if (userPlans.includes(planIdLower)) return true;

    if (planIdLower === "builder_no_kit" || planIdLower === "builder_with_kit" || trackIdLower.includes("builder")) {
      if (
        userPlans.includes("builder") ||
        userPlans.includes("fellowship") ||
        userPlans.includes("builder_no_kit") ||
        userPlans.includes("builder_with_kit")
      ) {
        return true;
      }
    }

    if (planIdLower === "innovators" && userPlans.includes("innovators")) return true;
    if (planIdLower === "learners" && userPlans.includes("learners")) return true;

    return false;
  });
}

/**
 * Coalesces live enrolled students for a given curriculum track from:
 * 1. `plans/{planId}/enrollments` subcollection
 * 2. Verified completed purchases for the plan
 * 3. User profile entitlements
 * Deduplicates by unique `userId`.
 */
export function getEnrolledStudentsForPlan(
  plan: LivePlan,
  purchases: LivePurchase[],
  users: LiveUser[]
): EnrolledStudent[] {
  const studentMap = new Map<string, EnrolledStudent>();

  // 1. Extract from plans/{planId}/enrollments subcollection
  const subcollectionDocs = Array.isArray(plan.enrollments) ? plan.enrollments : [];
  subcollectionDocs.forEach((e: any) => {
    const rawUid = e.userId || (e.uid as string) || (e.id as string) || "";
    const uid = rawUid.trim();
    if (!uid || uid === "unknown") return;

    const matchedUser = users.find((u) => u.uid === uid || u.id === uid);
    const matchedP = purchases.find(
      (p) =>
        (p.userId === uid || p.customer?.userId === uid) &&
        (p.planId === plan.id || matchPurchasesForPlan(plan, [p]).length > 0)
    );

    studentMap.set(uid, {
      userId: uid,
      name:
        e.userName ||
        (e.name as string) ||
        matchedP?.userName ||
        matchedP?.customer?.name ||
        matchedUser?.name ||
        "Student",
      email:
        e.userEmail ||
        (e.email as string) ||
        matchedP?.userEmail ||
        matchedP?.customer?.email ||
        matchedUser?.email ||
        "—",
      phone:
        (e.phone as string) ||
        matchedP?.customer?.contact ||
        matchedP?.userPhone ||
        matchedUser?.phone ||
        "",
      enrolledAt:
        (e.enrolledAt as string) ||
        (e.createdAt as string) ||
        matchedP?.purchasedAt ||
        matchedUser?.createdAt ||
        "",
      orderId: (e.orderId as string) || matchedP?.orderId || matchedP?.id,
      paymentId: matchedP?.paymentId,
      source: "Subcollection",
      sourceLabel: `plans/${plan.id}/enrollments`,
      status: (e.status as string) || matchedP?.status || "enrolled",
    });
  });

  // 2. Extract from verified purchases
  const matchedPurchases = matchPurchasesForPlan(plan, purchases);
  matchedPurchases.forEach((p) => {
    const status = (p.status || "completed").toLowerCase();
    if (status === "failed" || status === "refunded") return;

    const rawUid = p.userId || p.customer?.userId || (p.raw?.userId as string) || "";
    const uid = rawUid.trim();

    if (!uid || uid === "unknown") {
      const fallbackKey = `guest_${p.orderId || p.id}`;
      if (!studentMap.has(fallbackKey)) {
        studentMap.set(fallbackKey, {
          userId: p.orderId ? `guest_${p.orderId.slice(-8)}` : "Guest Student",
          name: p.userName || p.customer?.name || "Guest Student",
          email: p.userEmail || p.customer?.email || "—",
          phone: p.customer?.contact || p.userPhone || "",
          enrolledAt: p.purchasedAt || p.createdAt || "",
          orderId: p.orderId || p.id,
          paymentId: p.paymentId,
          source: "Purchase",
          sourceLabel: "Verified Purchase Order",
          status: p.status || "completed",
        });
      }
      return;
    }

    const existing = studentMap.get(uid);
    const matchedUser = users.find((u) => u.uid === uid || u.id === uid);

    if (!existing) {
      studentMap.set(uid, {
        userId: uid,
        name: p.userName || p.customer?.name || matchedUser?.name || "Student",
        email: p.userEmail || p.customer?.email || matchedUser?.email || "—",
        phone: p.customer?.contact || p.userPhone || matchedUser?.phone || "",
        enrolledAt: p.purchasedAt || p.createdAt || "",
        orderId: p.orderId || p.id,
        paymentId: p.paymentId,
        source: "Purchase",
        sourceLabel: "Verified Purchase Order",
        status: p.status || "completed",
      });
    } else {
      if (!existing.orderId && p.orderId) existing.orderId = p.orderId;
      if (!existing.paymentId && p.paymentId) existing.paymentId = p.paymentId;
      if ((!existing.email || existing.email === "—") && (p.userEmail || p.customer?.email)) {
        existing.email = p.userEmail || p.customer?.email || "—";
      }
      if (!existing.phone && (p.customer?.contact || p.userPhone)) {
        existing.phone = p.customer?.contact || p.userPhone;
      }
    }
  });

  // 3. Extract from user profile entitlements
  const matchedUsers = matchUsersForPlan(plan, users);
  matchedUsers.forEach((u) => {
    const rawUid = u.uid || u.id || "";
    const uid = rawUid.trim();
    if (!uid || uid === "unknown") return;

    if (!studentMap.has(uid)) {
      studentMap.set(uid, {
        userId: uid,
        name: u.name || "Student",
        email: u.email || "—",
        phone: u.phone || "",
        enrolledAt: u.createdAt || "",
        source: "Entitlement",
        sourceLabel: "User Profile Entitlement",
        status: "active",
      });
    }
  });

  return Array.from(studentMap.values());
}

export interface PlanAggregateMetrics {
  totalCapacity: number;
  totalEnrolled: number;
  openSeats: number;
  totalCompletedPurchases: number;
  totalSubcollectionEnrollments: number;
  totalRevenueInr: number;
  overallOccupancyPct: number;
}

export function calculatePlanAggregateMetrics(
  plans: LivePlan[] = [],
  purchases: LivePurchase[] = [],
  users: LiveUser[] = []
): PlanAggregateMetrics {
  let totalCapacity = 0;
  let totalEnrolled = 0;
  let totalCompletedPurchases = 0;
  let totalSubcollectionEnrollments = 0;
  let totalRevenueInr = 0;

  (plans || []).forEach((plan) => {
    const students = getEnrolledStudentsForPlan(plan, purchases, users);
    const matchedP = matchPurchasesForPlan(plan, purchases);
    const storedEnrolled = plan.pricing?.membersEnrolled ?? 0;
    const capacity = plan.pricing?.totalCapacity || 50;
    const subcollectionCount = Array.isArray(plan.enrollments) ? plan.enrollments.length : 0;

    totalSubcollectionEnrollments += subcollectionCount;

    const effectiveEnrolled = Math.max(
      students.length,
      subcollectionCount,
      storedEnrolled,
      plan.enrolledStudents ?? 0
    );

    totalCapacity += capacity;
    totalEnrolled += effectiveEnrolled;

    const completed = matchedP.filter(
      (p) => p.status === "completed" || p.status === "free"
    );
    totalCompletedPurchases += completed.length;

    completed.forEach((p) => {
      const amt = p.financials?.amountPaidInr ?? (p.amount ? p.amount / 100 : 0);
      totalRevenueInr += amt;
    });
  });

  const openSeats = Math.max(0, totalCapacity - totalEnrolled);
  const overallOccupancyPct =
    totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0;

  return {
    totalCapacity,
    totalEnrolled,
    openSeats,
    totalCompletedPurchases,
    totalSubcollectionEnrollments,
    totalRevenueInr,
    overallOccupancyPct,
  };
}
