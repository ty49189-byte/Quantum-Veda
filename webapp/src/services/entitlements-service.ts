export type PlanTier = "learners" | "innovators" | "builder" | "fellowship";

const TIER_PRIORITY: Record<PlanTier, number> = {
  learners: 1,
  innovators: 2,
  builder: 3,
  fellowship: 3,
};

/**
 * Normalizes any plan ID string or variant into a canonical PlanTier or null
 */
export function normalizePlanId(rawId: string | null | undefined): PlanTier | null {
  if (!rawId || typeof rawId !== "string") return null;
  const lower = rawId.toLowerCase().trim();

  if (lower.includes("fellowship") || lower === "fellowship" || lower.includes("builder") || lower === "builder") return "builder";
  if (lower.includes("innovator") || lower === "innovators") return "innovators";
  if (lower.includes("learner") || lower === "learners") return "learners";

  return null;
}

/**
 * Resolves the highest plan tier from a collection of purchased plan IDs
 */
export function resolveHighestPlanTier(plans: string[] = []): PlanTier | null {
  let highest: PlanTier | null = null;
  let maxPriority = 0;

  for (const raw of plans) {
    const tier = normalizePlanId(raw);
    if (tier) {
      const priority = TIER_PRIORITY[tier];
      if (priority > maxPriority) {
        maxPriority = priority;
        highest = tier;
      }
    }
  }

  return highest;
}

/**
 * Checks whether user has registered for an event
 */
export function isUserRegisteredForEvent(
  eventId: string,
  userProfileRegisteredEvents: string[] = [],
  purchases: Array<{ eventId?: string | null; status?: string }> = []
): boolean {
  if (!eventId) return false;

  // Check user profile registeredEvents array
  if (userProfileRegisteredEvents.includes(eventId)) {
    return true;
  }

  // Check purchases ledger
  return purchases.some((p) => {
    if (p.eventId !== eventId) return false;
    const s = (p.status || "").toLowerCase();
    return s === "completed" || s === "success" || s === "captured" || s === "paid" || !s;
  });
}
