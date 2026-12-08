"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User, signOut } from "firebase/auth";
import { collection, query, where, onSnapshot, doc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { V3EventItem, normalizeV3Event } from "@/lib/site-data";
import { useCheckout } from "@/hooks/use-checkout";
import { getEvents, getGatedContent } from "@/lib/api";
import { safeGetEventTime, isEventConcluded, isEventUpcoming } from "@/lib/validation/event-validation";

export type Purchase = {
  id: string;
  orderId: string;
  paymentId?: string;
  eventId?: string | null;
  planId?: string | null;
  userId: string;
  customer?: { name?: string; email?: string; contact?: string };
  financials: { amountPaid: number; currency: string };
  status: "completed" | "failed" | "refunded" | "processing" | string;
  purchasedAt: string;
  updatedAt?: string;
  itemType?: "plan" | "event" | string;
  itemName?: string;
  failureDetails?: {
    code?: string;
    description?: string;
    reason?: string;
    failedAt?: string;
    reconciliationNotice?: string;
  };
  refundDetails?: {
    refundId?: string;
    amount?: number;
    currency?: string;
    speed?: string;
    status?: string;
    arn?: string | null;
    createdAt?: string;
    processedAt?: string | null;
    note?: string;
  };
};

export type PlanTierKey = "learners" | "innovators" | "builder" | "fellowship";

export interface PlanTierConfig {
  tierName: "Learner" | "Innovator" | "Builder" | "Fellowship";
  badge: string;
  title: string;
  summary: string;
  badgeClasses: string;
  borderClasses: string;
  glowClasses: string;
  accentClasses: string;
  perks: string[];
  communityLinks: Array<{
    label: string;
    url: string;
    description: string;
    type: "whatsapp" | "discord" | "portal" | "booking";
  }>;
}

export const PLAN_TIER_CONFIG: Record<PlanTierKey, PlanTierConfig> = {
  learners: {
    tierName: "Learner",
    badge: "Learner Tier",
    title: "Mission Vikram: Learners Program",
    summary:
      "Foundational aerospace, astrophysics, and quantum science education with bi-weekly live scientist sessions.",
    badgeClasses: "bg-cyan-500/10 text-cyan-400 border-cyan-500/40",
    borderClasses: "border-cyan-500/40",
    glowClasses: "",
    accentClasses: "text-cyan-400",
    perks: [
      "2 Live Webinars per month with aerospace scientists & researchers",
      "Regular quizzes, polls & aerospace knowledge challenges",
      "Official Mission Vikram Verified Certificate of Completion",
      "Aerospace and quantum skill development curriculum & study library",
    ],
    communityLinks: [
      {
        label: "VIP WhatsApp Community",
        url: "https://chat.whatsapp.com/invite/mission-vikram-learners",
        description: "Official Learners WhatsApp Group for announcements & discussions",
        type: "whatsapp",
      },
      {
        label: "Quantum Veda Discord",
        url: "https://discord.gg/quantumveda",
        description: "Join fellow learners on our global research and chat server",
        type: "discord",
      },
      {
        label: "Curriculum Dossier",
        url: "/mission-vikram",
        description: "Explore the complete Mission Vikram roadmap and study timeline",
        type: "portal",
      },
    ],
  },
  innovators: {
    tierName: "Innovator",
    badge: "Innovator Tier",
    title: "Mission Vikram: Innovators Program",
    summary:
      "Hands-on project track for builders creating real-world aerospace, satellite, and quantum payloads.",
    badgeClasses: "bg-orange-500/10 text-orange-400 border-orange-500/50",
    borderClasses: "border-orange-500/40",
    glowClasses: "",
    accentClasses: "text-orange-400",
    perks: [
      "All Learners Program benefits & bi-weekly webinars included",
      "Direct participation in active projects (e.g. Cubesat payload build)",
      "Official Letter of Recommendation (LOR) & Impact Certificate",
      "Monthly competitive hackathons, sprints & innovation challenges",
      "Direct engineering reviews from Quantum Veda core researchers",
    ],
    communityLinks: [
      {
        label: "VIP Innovators WhatsApp",
        url: "https://chat.whatsapp.com/invite/mission-vikram-innovators",
        description: "Exclusive group for active project builders & sprint updates",
        type: "whatsapp",
      },
      {
        label: "Payload Sprint Workspace",
        url: "https://chat.whatsapp.com/invite/mission-vikram-sprints",
        description: "Hardware & payload collaborative workspace channels",
        type: "whatsapp",
      },
      {
        label: "Discord Innovator Lounge",
        url: "https://discord.gg/quantumveda",
        description: "Dedicated Innovator role & private channels on Discord",
        type: "discord",
      },
    ],
  },
  builder: {
    tierName: "Builder",
    badge: "Builder Tier",
    title: "Mission Vikram: Builder Program",
    summary:
      "The premier immersive builder program with hardware kits, research mentorship, and 6-month internship.",
    badgeClasses: "bg-amber-500/10 text-amber-400 border-amber-500/50",
    borderClasses: "border-amber-500/40",
    glowClasses: "",
    accentClasses: "text-amber-400",
    perks: [
      "All Innovators & Learners program benefits included",
      "Physical Quantum Veda Kit (hardware electronics & goodies shipped to doorstep)",
      "6-Month Internship Opportunity (minimum 4 months research placement)",
      "Closed-door masterclasses & 1-on-1 advisor sessions with lead researchers",
      "Payload design tracks & priority access to mission hardware deployments",
    ],
    communityLinks: [
      {
        label: "VIP Builder WhatsApp Cohort",
        url: "https://chat.whatsapp.com/invite/mission-vikram-fellowship",
        description: "Direct connection with Quantum Veda research directors & fellow builders",
        type: "whatsapp",
      },
      {
        label: "1-on-1 Mentorship Booking",
        url: "https://wa.me/9118908095?text=Hello!%20I%20am%20a%20Mission%20Vikram%20Builder%20requesting%20a%20mentorship%20session.",
        description: "Schedule your technical advisory & internship review session",
        type: "booking",
      },
      {
        label: "Quantum Veda Kit Concierge",
        url: "https://wa.me/9118908095?text=Hello!%20I%20am%20a%20Mission%20Vikram%20Builder%20checking%20my%20physical%20Kit%20delivery%20status.",
        description: "Track shipment and delivery of your physical electronics kit",
        type: "portal",
      },
    ],
  },
  fellowship: {
    tierName: "Builder",
    badge: "Builder Tier",
    title: "Mission Vikram: Builder Program",
    summary:
      "The premier immersive builder program with hardware kits, research mentorship, and 6-month internship.",
    badgeClasses: "bg-amber-500/10 text-amber-400 border-amber-500/50",
    borderClasses: "border-amber-500/40",
    glowClasses: "",
    accentClasses: "text-amber-400",
    perks: [
      "All Innovators & Learners program benefits included",
      "Physical Quantum Veda Kit (hardware electronics & goodies shipped to doorstep)",
      "6-Month Internship Opportunity (minimum 4 months research placement)",
      "Closed-door masterclasses & 1-on-1 advisor sessions with lead researchers",
      "Payload design tracks & priority access to mission hardware deployments",
    ],
    communityLinks: [
      {
        label: "VIP Builder WhatsApp Cohort",
        url: "https://chat.whatsapp.com/invite/mission-vikram-fellowship",
        description: "Direct connection with Quantum Veda research directors & fellow builders",
        type: "whatsapp",
      },
      {
        label: "1-on-1 Mentorship Booking",
        url: "https://wa.me/9118908095?text=Hello!%20I%20am%20a%20Mission%20Vikram%20Builder%20requesting%20a%20mentorship%20session.",
        description: "Schedule your technical advisory & internship review session",
        type: "booking",
      },
      {
        label: "Quantum Veda Kit Concierge",
        url: "https://wa.me/9118908095?text=Hello!%20I%20am%20a%20Mission%20Vikram%20Builder%20checking%20my%20physical%20Kit%20delivery%20status.",
        description: "Track shipment and delivery of your physical electronics kit",
        type: "portal",
      },
    ],
  },
};

export function getPlanKey(planIdOrName?: unknown): PlanTierKey {
  if (!planIdOrName) return "learners";
  const str =
    typeof planIdOrName === "string"
      ? planIdOrName
      : typeof planIdOrName === "object" && planIdOrName !== null
      ? String(
          (planIdOrName as { planId?: string; id?: string; name?: string }).planId ||
            (planIdOrName as { id?: string }).id ||
            (planIdOrName as { name?: string }).name ||
            ""
        )
      : String(planIdOrName);
  const s = str.toLowerCase();
  if (s.includes("fellowship") || s.includes("builder")) return "builder";
  if (s.includes("innovator")) return "innovators";
  return "learners";
}

export type UserActivePlan = {
  id: string;
  tierKey: PlanTierKey;
  orderId?: string;
  paymentId?: string;
  purchasedAt?: string;
  expiresAt?: string;
  durationMonths?: number;
  financials?: { amountPaid: number; currency: string };
};

export type DashboardTab = "available" | "registered" | "history";

export function useDashboardData() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [upcomingEvents, setUpcomingEvents] = useState<V3EventItem[]>([]);
  const [allEventsList, setAllEventsList] = useState<V3EventItem[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [userProfile, setUserProfile] = useState<Record<string, unknown> | null>(null);
  const [purchasesLoaded, setPurchasesLoaded] = useState(false);
  const [eventsLoaded, setEventsLoaded] = useState(false);
  const isDataSyncing = loading || !purchasesLoaded || !eventsLoaded;
  const [activeTab, setActiveTab] = useState<DashboardTab>("available");

  const [gatedData, setGatedData] = useState<Record<string, Record<string, unknown>>>({});
  const [gatedLoading, setGatedLoading] = useState<Record<string, boolean>>({});
  const [gatedErrors, setGatedErrors] = useState<Record<string, string>>({});

  const [purchaseConfirmation, setPurchaseConfirmation] = useState<{
    show: boolean;
    plan?: string;
  }>({ show: false });

  const [visibleMyEventsLimit, setVisibleMyEventsLimit] = useState(6);
  const [visibleAvailableLimit, setVisibleAvailableLimit] = useState(6);

  const router = useRouter();

  // Parse URL query params
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("purchase") === "success" || params.get("enrolled") === "true") {
        setPurchaseConfirmation({
          show: true,
          plan: params.get("title") || params.get("plan") || "Mission Vikram Membership",
        });
        setActiveTab("registered");
      } else if (params.get("tab") === "registered") {
        setActiveTab("registered");
      } else if (params.get("tab") === "history") {
        setActiveTab("history");
      }
    }
  }, []);

  // Auth observer
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push("/");
        return;
      }
      setUser(currentUser);
      setLoading(false);

      // Zero-Trust: Direct client Firestore writes are disabled by security rules.
      // Profile mutations & entitlements are handled exclusively by backend Admin SDK services.
    });
    return () => unsubscribeAuth();
  }, [router]);

  // Real-time synchronization
  useEffect(() => {
    if (!user) return;

    // User profile listener
    const userDocRef = doc(db, "users", user.uid);
    const unsubscribeUserDoc = onSnapshot(
      userDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          setUserProfile(docSnap.data());
        }
      },
      (err) => {
        console.warn("User profile onSnapshot warning:", err);
      }
    );

    // Purchases listener
    const purchasesRef = collection(db, "purchases");
    const qPurchases = query(purchasesRef, where("userId", "==", user.uid));
    const unsubscribePurchases = onSnapshot(
      qPurchases,
      (snapshot) => {
        const userPurchases = snapshot.docs.map(
          (docSnap) => ({ id: docSnap.id, ...docSnap.data() } as Purchase)
        );
        userPurchases.sort(
          (a, b) => new Date(b.purchasedAt || 0).getTime() - new Date(a.purchasedAt || 0).getTime()
        );
        setPurchases(userPurchases);
        setPurchasesLoaded(true);
      },
      (error) => {
        console.error("Purchases onSnapshot error:", error);
        setPurchasesLoaded(true);
      }
    );

    // Events listener
    const eventsRef = collection(db, "events");
    const qEvents = query(eventsRef, where("cmsState.status", "==", "Published"));
    const unsubscribeEvents = onSnapshot(
      qEvents,
      (snapshot) => {
        const normalized = snapshot.docs.map((docSnap) =>
          normalizeV3Event(docSnap.data(), docSnap.id)
        );
        normalized.sort((a, b) => {
          const timeA = safeGetEventTime(a.publicMetadata?.date);
          const timeB = safeGetEventTime(b.publicMetadata?.date);
          if (timeA === null && timeB === null) return 0;
          if (timeA === null) return 1;
          if (timeB === null) return -1;
          return timeA - timeB;
        });
        setAllEventsList(normalized);
        const now = Date.now();
        const upcoming = normalized.filter((e) => isEventUpcoming(e, now));
        setUpcomingEvents(upcoming);
        setEventsLoaded(true);
      },
      () => {
        getEvents()
          .then((evs) => {
            setAllEventsList(evs);
            const now = Date.now();
            const upcoming = evs.filter((e) => isEventUpcoming(e, now));
            setUpcomingEvents(upcoming);
            setEventsLoaded(true);
          })
          .catch(() => {
            setEventsLoaded(true);
          });
      }
    );

    const safetyTimer = setTimeout(() => {
      setPurchasesLoaded(true);
      setEventsLoaded(true);
    }, 2500);

    return () => {
      clearTimeout(safetyTimer);
      unsubscribeUserDoc();
      unsubscribePurchases();
      unsubscribeEvents();
    };
  }, [user]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      router.push("/");
    } catch (error) {
      console.error("Error signing out", error);
    }
  };

  const loadGatedContent = useCallback(
    async (eventId: string, force = false) => {
      if (!user) return;
      if (gatedData[eventId] && !force) return;
      setGatedLoading((prev) => ({ ...prev, [eventId]: true }));
      setGatedErrors((prev) => ({ ...prev, [eventId]: "" }));
      try {
        const token = await user.getIdToken();
        const data = await getGatedContent(eventId, token);
        const content = data?.gatedContent || data;
        setGatedData((prev) => ({ ...prev, [eventId]: content }));
      } catch (error: unknown) {
        const err = error as Error;
        const fallbackEvent = allEventsList.find((e) => e.id === eventId) as unknown as {
          gatedContent?: Record<string, unknown>;
        };
        if (fallbackEvent?.gatedContent) {
          setGatedData((prev) => ({ ...prev, [eventId]: fallbackEvent.gatedContent! }));
          setGatedErrors((prev) => ({ ...prev, [eventId]: "" }));
        } else {
          setGatedErrors((prev) => ({
            ...prev,
            [eventId]: err?.message || "Failed to load secure access credentials",
          }));
        }
      } finally {
        setGatedLoading((prev) => ({ ...prev, [eventId]: false }));
      }
    },
    [user, gatedData, allEventsList]
  );

  // Active plans resolution
  const userActivePlans = useMemo(() => {
    const plans: UserActivePlan[] = [];
    const seenTiers = new Set<string>();

    const activeDetails =
      userProfile?.activePlanDetails && typeof userProfile.activePlanDetails === "object"
        ? (userProfile.activePlanDetails as {
            planId?: string;
            trackId?: string;
            enrolledAt?: string;
            expiresAt?: string;
            durationMonths?: number;
          })
        : null;

    // Helper to get fallback duration: 3 for learners, 6 for innovators, 12 for builder
    const getDurationMonths = (tierKey: PlanTierKey): number => {
      if (
        activeDetails &&
        (activeDetails.trackId === tierKey || getPlanKey(activeDetails.planId) === tierKey) &&
        typeof activeDetails.durationMonths === "number" &&
        activeDetails.durationMonths > 0
      ) {
        return activeDetails.durationMonths;
      }
      return tierKey === "learners" ? 3 : tierKey === "innovators" ? 6 : 12;
    };

    // Helper to resolve expiresAt from purchase or profile or calculation
    const resolveExpiresAt = (
      tierKey: PlanTierKey,
      purchasedAt: string,
      durationMonths: number,
      explicitExpiresAt?: string
    ): string => {
      if (explicitExpiresAt) return explicitExpiresAt;
      if (
        activeDetails &&
        (activeDetails.trackId === tierKey || getPlanKey(activeDetails.planId) === tierKey) &&
        typeof activeDetails.expiresAt === "string" &&
        activeDetails.expiresAt
      ) {
        return activeDetails.expiresAt;
      }
      const expDate = new Date(purchasedAt);
      expDate.setMonth(expDate.getMonth() + durationMonths);
      return expDate.toISOString();
    };

    purchases.forEach((p) => {
      const isPlan =
        p.itemType === "plan" ||
        Boolean(p.planId) ||
        (p.itemName && p.itemName.toLowerCase().includes("mission vikram"));
      const status = (p.status || "").toLowerCase();
      const isPaid =
        status === "completed" ||
        status === "success" ||
        status === "captured" ||
        status === "paid" ||
        p.paymentId === "free" ||
        !p.status;
      if (isPlan && isPaid) {
        const tierKey = getPlanKey(p.planId || p.itemName);
        if (!seenTiers.has(tierKey)) {
          seenTiers.add(tierKey);
          const durationMonths =
            (p as unknown as { durationMonths?: number }).durationMonths ||
            getDurationMonths(tierKey);
          const purchasedAt = p.purchasedAt || new Date().toISOString();
          const expiresAt = resolveExpiresAt(
            tierKey,
            purchasedAt,
            durationMonths,
            (p as unknown as { expiresAt?: string }).expiresAt
          );

          plans.push({
            id: p.id,
            tierKey,
            orderId: p.orderId || p.id,
            paymentId: p.paymentId,
            purchasedAt,
            expiresAt,
            durationMonths,
            financials: p.financials,
          });
        }
      }
    });

    if (activeDetails) {
      const tierKey = getPlanKey(activeDetails.trackId || activeDetails.planId);
      if (!seenTiers.has(tierKey)) {
        seenTiers.add(tierKey);
        const durationMonths = getDurationMonths(tierKey);
        const purchasedAt =
          activeDetails.enrolledAt ||
          (typeof userProfile?.updatedAt === "string" && userProfile.updatedAt) ||
          new Date().toISOString();
        const expiresAt = resolveExpiresAt(
          tierKey,
          purchasedAt,
          durationMonths,
          activeDetails.expiresAt
        );

        plans.push({
          id: `plan_profile_${tierKey}`,
          tierKey,
          orderId: `MV-${tierKey.toUpperCase()}`,
          paymentId: "rzp_verified",
          purchasedAt,
          expiresAt,
          durationMonths,
          financials: { amountPaid: 1, currency: "INR" },
        });
      }
    }

    if (userProfile?.purchasedPlans && Array.isArray(userProfile.purchasedPlans)) {
      userProfile.purchasedPlans.forEach((planId: unknown) => {
        const tierKey = getPlanKey(planId);
        if (!seenTiers.has(tierKey)) {
          seenTiers.add(tierKey);
          const durationMonths = getDurationMonths(tierKey);
          const purchasedAt =
            (typeof userProfile.updatedAt === "string" && userProfile.updatedAt) ||
            (typeof userProfile.createdAt === "string" && userProfile.createdAt) ||
            new Date().toISOString();
          const expiresAt = resolveExpiresAt(tierKey, purchasedAt, durationMonths);

          plans.push({
            id: `plan_user_${tierKey}`,
            tierKey,
            orderId: `MV-${tierKey.toUpperCase()}`,
            paymentId: "rzp_verified",
            purchasedAt,
            expiresAt,
            durationMonths,
            financials: { amountPaid: 1, currency: "INR" },
          });
        }
      });
    }

    if (purchaseConfirmation.show && purchaseConfirmation.plan) {
      const optTierKey = getPlanKey(purchaseConfirmation.plan);
      if (!seenTiers.has(optTierKey)) {
        seenTiers.add(optTierKey);
        const durationMonths = getDurationMonths(optTierKey);
        const purchasedAt = new Date().toISOString();
        const expiresAt = resolveExpiresAt(optTierKey, purchasedAt, durationMonths);

        plans.push({
          id: `plan_optimistic_${optTierKey}`,
          tierKey: optTierKey,
          orderId: `MV-${optTierKey.toUpperCase()}-ACTIVE`,
          paymentId: "rzp_verified",
          purchasedAt,
          expiresAt,
          durationMonths,
          financials: { amountPaid: 1, currency: "INR" },
        });
      }
    }

    return plans;
  }, [purchases, userProfile, purchaseConfirmation]);

  const hasActivePlan = userActivePlans.some((p) => {
    if (!p.expiresAt) return true;
    return new Date(p.expiresAt).getTime() > Date.now();
  });

  const {
    handleCheckout,
    isProcessing: checkoutLoading,
    status: checkoutStatus,
    error: checkoutError,
    activeItem: checkoutActiveItem,
  } = useCheckout({
    user,
    userProfile,
    purchasedPlans: userActivePlans.map((p) => p.tierKey),
    hasActivePlan,
    onSuccess: () => {
      setActiveTab("registered");
    },
    onError: (err) => {
      console.warn("[dashboard] Checkout error captured:", err.message);
    },
  });

  const activeCheckoutEventId =
    checkoutActiveItem && "id" in checkoutActiveItem ? checkoutActiveItem.id : null;

  const handlePurchase = async (event: V3EventItem) => {
    if (!user || checkoutLoading) return;
    handleCheckout(event);
  };

  const directRegisteredEventIds = useMemo(() => {
    const eventPurchases = purchases.filter((p) => {
      const s = (p.status || "").toLowerCase();
      const isFailedOrRefunded = s === "failed" || s === "refunded";
      return !isFailedOrRefunded && p.itemType !== "plan" && p.eventId;
    });
    const profileRegisteredEvents = Array.isArray(userProfile?.registeredEvents)
      ? (userProfile.registeredEvents as string[])
      : [];

    return new Set<string>([
      ...eventPurchases.map((p) => p.eventId as string),
      ...profileRegisteredEvents,
    ]);
  }, [purchases, userProfile]);

  const purchasedEventIds = useMemo(() => {
    // Only contains events the user has actually registered for
    return Array.from(directRegisteredEventIds);
  }, [directRegisteredEventIds]);

  const availableEvents = useMemo(() => {
    const list = upcomingEvents.filter((e) => !purchasedEventIds.includes(e.id));
    return [...list].sort((a, b) => {
      const timeA = safeGetEventTime(a.publicMetadata?.date);
      const timeB = safeGetEventTime(b.publicMetadata?.date);
      if (timeA === null && timeB === null) return 0;
      if (timeA === null) return 1;
      if (timeB === null) return -1;
      return timeA - timeB;
    });
  }, [upcomingEvents, purchasedEventIds]);

  const myEvents = useMemo(() => {
    const mapped = purchasedEventIds.map((eventId) => {
      const existing = allEventsList.find((e) => e.id === eventId);
      if (existing) return existing;
      const purchase = purchases.find((p) => p.eventId === eventId);
      return {
        id: eventId,
        publicMetadata: {
          title: purchase?.itemName || "Registered Event Session",
          date: purchase?.purchasedAt
            ? new Date(purchase.purchasedAt).toLocaleDateString()
            : "Active Registration",
          summary: hasActivePlan
            ? "Included with your Mission Vikram membership — full access unlocked."
            : "You have secured registered access for this session.",
        },
        pricing: {
          cost: purchase?.financials?.amountPaid || 0,
          currency: purchase?.financials?.currency || "INR",
          isFree: purchase?.financials?.amountPaid === 0,
        },
      } as V3EventItem;
    });

    const now = Date.now();
    const upcomingList = mapped.filter((e) => !isEventConcluded(e, now));
    const pastList = mapped.filter((e) => isEventConcluded(e, now));

    upcomingList.sort((a, b) => {
      const timeA = safeGetEventTime(a.publicMetadata?.date);
      const timeB = safeGetEventTime(b.publicMetadata?.date);
      if (timeA === null && timeB === null) return 0;
      if (timeA === null) return 1;
      if (timeB === null) return -1;
      return timeA - timeB;
    });

    pastList.sort((a, b) => {
      const timeA = safeGetEventTime(a.publicMetadata?.date) || 0;
      const timeB = safeGetEventTime(b.publicMetadata?.date) || 0;
      return timeB - timeA;
    });

    return [...upcomingList, ...pastList];
  }, [purchasedEventIds, allEventsList, purchases, hasActivePlan]);

  const paginatedMyEvents = useMemo(() => {
    return myEvents.slice(0, visibleMyEventsLimit);
  }, [myEvents, visibleMyEventsLimit]);

  const paginatedAvailableEvents = useMemo(() => {
    return availableEvents.slice(0, visibleAvailableLimit);
  }, [availableEvents, visibleAvailableLimit]);

  // Preload gated content
  useEffect(() => {
    if (!user || myEvents.length === 0) return;
    myEvents.forEach((event) => {
      if (!gatedData[event.id] && !gatedLoading[event.id] && !gatedErrors[event.id]) {
        loadGatedContent(event.id);
      }
    });
  }, [user, myEvents, gatedData, gatedLoading, gatedErrors, loadGatedContent]);

  return {
    user,
    loading,
    isDataSyncing,
    activeTab,
    setActiveTab,
    purchases,
    userActivePlans,
    hasActivePlan,
    availableEvents,
    paginatedAvailableEvents,
    myEvents,
    paginatedMyEvents,
    purchasedEventIds,
    directRegisteredEventIds,
    gatedData,
    gatedLoading,
    gatedErrors,
    loadGatedContent,
    checkoutLoading,
    checkoutStatus,
    checkoutError,
    activeCheckoutEventId,
    handlePurchase,
    handleSignOut,
    purchaseConfirmation,
    setPurchaseConfirmation,
    visibleAvailableLimit,
    setVisibleAvailableLimit,
    visibleMyEventsLimit,
    setVisibleMyEventsLimit,
  };
}
