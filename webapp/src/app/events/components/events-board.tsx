"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { V3EventItem as EventItem } from "@/lib/site-data";
import { useCheckout } from "@/hooks/use-checkout";
import { useUserEntitlements } from "@/hooks/use-user-entitlements";
import { GoogleSignInModal } from "@/components/auth/google-sign-in-modal";
import {
  safeParseDate,
  safeGetEventTime,
  isEventConcluded,
  isEventUpcoming,
} from "@/lib/validation/event-validation";
import { EventRailFilter } from "./event-rail-filter";
import { FeaturedEventHero } from "./featured-event-hero";
import { EventSignalCard } from "./event-signal-card";
import { EventLightboxModal } from "./event-lightbox-modal";
import { EventConcludedModal } from "./event-concluded-modal";

export { safeParseDate, safeGetEventTime, isEventConcluded, isEventUpcoming };

export interface EventsBoardProps {
  upcoming: EventItem[];
  past: EventItem[];
  all: EventItem[];
  featuredEvent: EventItem | null;
  activeStatus: string;
  isLoading?: boolean;
}

export function EventsBoard({
  upcoming,
  past,
  all,
  featuredEvent,
  activeStatus,
  isLoading = false,
}: EventsBoardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [concludedModalEvent, setConcludedModalEvent] = useState<EventItem | null>(null);
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [pendingRegistrationEvent, setPendingRegistrationEvent] = useState<EventItem | null>(null);
  const [visibleEventCount, setVisibleEventCount] = useState(6);

  const {
    user,
    userProfile,
    purchasedPlans,
    isEventRegistered,
    isEventUnlockedByPlan,
    highestPlanTier,
  } = useUserEntitlements();

  useEffect(() => {
    setVisibleEventCount(6);
  }, [activeStatus]);

  // Consolidate all events across incoming props
  const allEventsPool = useMemo(() => {
    return Array.from(
      new Map(
        [...(all || []), ...(upcoming || []), ...(past || [])]
          .filter((e): e is EventItem => Boolean(e && e.id))
          .map((item) => [item.id, item])
      ).values()
    );
  }, [all, upcoming, past]);

  const [now] = useState(() => Date.now());

  // Dynamic categorization strictly based on date comparison vs current timestamp
  const dynamicPast = useMemo(
    () => allEventsPool.filter((e) => isEventConcluded(e, now)),
    [allEventsPool, now]
  );
  const dynamicUpcoming = useMemo(
    () => allEventsPool.filter((e) => isEventUpcoming(e, now)),
    [allEventsPool, now]
  );

  const sortedUpcoming = useMemo(() => {
    return [...dynamicUpcoming].sort((a, b) => {
      const timeA = safeGetEventTime(a.publicMetadata?.date);
      const timeB = safeGetEventTime(b.publicMetadata?.date);
      if (timeA === null && timeB === null) return 0;
      if (timeA === null) return 1;
      if (timeB === null) return -1;
      return timeA - timeB;
    });
  }, [dynamicUpcoming]);

  const sortedPast = useMemo(() => {
    return [...dynamicPast].sort((a, b) => {
      const timeA = safeGetEventTime(a.publicMetadata?.date) || 0;
      const timeB = safeGetEventTime(b.publicMetadata?.date) || 0;
      return timeB - timeA;
    });
  }, [dynamicPast]);

  const effectiveFeaturedEvent = useMemo(() => {
    if (featuredEvent && isEventUpcoming(featuredEvent, now)) {
      return featuredEvent;
    }
    return sortedUpcoming.length > 0 ? sortedUpcoming[0] : null;
  }, [featuredEvent, sortedUpcoming, now]);

  const handleStatusChange = (status: string) => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
    if (status === "All") {
      params.delete("status");
    } else {
      params.set("status", status);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const {
    handleCheckout,
    isProcessing: checkoutLoading,
    status: checkoutStatus,
    error: checkoutError,
    activeItem: checkoutActiveItem,
  } = useCheckout({
    user,
    userProfile,
    purchasedPlans,
    hasActivePlan: Boolean(highestPlanTier),
    onSuccess: (payload) => {
      if (user && !payload?.isWhatsApp) {
        router.push("/dashboard?tab=registered");
      }
    },
    onError: (err) => {
      console.warn("[events-board] Checkout error captured:", err.message);
    },
  });

  const activeCheckoutEventId =
    checkoutActiveItem && "id" in checkoutActiveItem ? checkoutActiveItem.id : null;

  const handleRegisterClick = (e: React.MouseEvent, eventToRegister: EventItem) => {
    e.stopPropagation();

    if (isEventConcluded(eventToRegister, now)) {
      setConcludedModalEvent(eventToRegister);
      return;
    }

    const isFree = Boolean(eventToRegister.pricing?.isFree || eventToRegister.pricing?.cost === 0);
    const isUnlocked = isEventUnlockedByPlan(eventToRegister.id);

    // If free or unlocked by plan, user needs to be authenticated to store pass in database
    if ((isFree || isUnlocked) && !user) {
      setPendingRegistrationEvent(eventToRegister);
      setShowSignInModal(true);
      return;
    }

    handleCheckout(eventToRegister);
  };

  const displayEvents = useMemo(() => {
    if (activeStatus === "Upcoming") return sortedUpcoming;
    if (activeStatus === "Past") return sortedPast;
    return allEventsPool;
  }, [activeStatus, sortedUpcoming, sortedPast, allEventsPool]);

  const paginatedEvents = useMemo(
    () => displayEvents.slice(0, visibleEventCount),
    [displayEvents, visibleEventCount]
  );

  // Group events by Month and Year safely
  const groupedEvents = useMemo(() => {
    return paginatedEvents.reduce((acc, event) => {
      const date = safeParseDate(event.publicMetadata?.date);
      const key = date
        ? date.toLocaleDateString("en-US", { month: "long", year: "numeric" })
        : "To Be Announced";

      if (!acc[key]) acc[key] = [];
      acc[key].push(event);
      return acc;
    }, {} as Record<string, EventItem[]>);
  }, [paginatedEvents]);

  const scrollToEvent = (eventId: string) => {
    const targetId = `event-${eventId.length > 8 ? eventId.substring(0, 8) : eventId}`;
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <>
      <div className="space-y-12 font-mono">
        {/* Status Filter Rail */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-4">
          <EventRailFilter
            activeStatus={activeStatus}
            onStatusChange={handleStatusChange}
            counts={{
              all: allEventsPool.length,
              upcoming: sortedUpcoming.length,
              past: sortedPast.length,
            }}
          />
        </div>

        {/* Featured Event Hero (shown on Upcoming view) */}
        {activeStatus === "Upcoming" && effectiveFeaturedEvent && (
          <FeaturedEventHero
            featuredEvent={effectiveFeaturedEvent}
            isRegistered={isEventRegistered(effectiveFeaturedEvent.id)}
            isUnlocked={isEventUnlockedByPlan(effectiveFeaturedEvent.id)}
            checkoutLoading={
              checkoutLoading && activeCheckoutEventId === effectiveFeaturedEvent.id
            }
            checkoutStatus={
              activeCheckoutEventId === effectiveFeaturedEvent.id ? checkoutStatus : "idle"
            }
            checkoutError={
              activeCheckoutEventId === effectiveFeaturedEvent.id ? checkoutError : null
            }
            onRegisterClick={handleRegisterClick}
            onRetryClick={handleRegisterClick}
            onSelectPoster={setSelectedEvent}
            onScrollToEvent={scrollToEvent}
          />
        )}

        {/* Chronological Operations Board */}
        <div className="space-y-16">
          {isLoading ? (
            <div className="space-y-6 pt-4">
              <div className="border border-white/10 p-6 bg-black/60 flex items-center justify-center gap-3">
                <span className="w-2 h-2 bg-[var(--color-plasma-orange)]" />
                <span className="text-xs uppercase tracking-widest text-[var(--color-plasma-orange)]">
                  Loading Events...
                </span>
              </div>
              <div className="grid gap-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="border border-white/10 p-6 bg-black/40 space-y-3 rounded-none"
                  >
                    <div className="h-4 bg-white/10 w-1/3 rounded-none" />
                    <div className="h-3 bg-white/5 w-2/3 rounded-none" />
                  </div>
                ))}
              </div>
            </div>
          ) : displayEvents.length === 0 ? (
            <div className="border border-white/10 p-12 bg-black/60 text-center space-y-4 rounded-none">
              <div className="w-2.5 h-2.5 bg-orange-500/80 mx-auto" />
              <h3 className="text-lg font-bold uppercase tracking-wider text-white">
                No Events Found
              </h3>
              <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                {activeStatus === "Upcoming"
                  ? "There are currently no upcoming sessions scheduled. New workshops and sessions will appear here once announced."
                  : activeStatus === "Past"
                  ? "No past recorded sessions found in the archive."
                  : "No events matching your filter were found."}
              </p>
            </div>
          ) : (
            Object.entries(groupedEvents).map(([monthYear, monthEvents], groupIndex) => (
              <motion.section
                key={monthYear}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: Math.min(groupIndex * 0.05, 0.15), duration: 0.5 }}
                className="space-y-6"
              >
                <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-white border-b border-white/10 pb-4 sticky top-16 bg-black/80 backdrop-blur-md z-20 pt-4">
                  {monthYear}
                </h2>

                <ol className="space-y-0">
                  {monthEvents.map((event) => (
                    <EventSignalCard
                      key={event.id}
                      event={event}
                      isRegistered={isEventRegistered(event.id)}
                      isUnlocked={isEventUnlockedByPlan(event.id)}
                      isConcluded={isEventConcluded(event, now)}
                      checkoutLoading={
                        checkoutLoading && activeCheckoutEventId === event.id
                      }
                      checkoutStatus={
                        activeCheckoutEventId === event.id ? checkoutStatus : "idle"
                      }
                      checkoutError={
                        activeCheckoutEventId === event.id ? checkoutError : null
                      }
                      onRegisterClick={handleRegisterClick}
                      onRetryClick={handleRegisterClick}
                      onSelectPoster={setSelectedEvent}
                    />
                  ))}
                </ol>
              </motion.section>
            ))
          )}

          {/* Pagination Controls */}
          {displayEvents.length > visibleEventCount && (
            <div className="flex justify-center pt-8 border-t border-white/10">
              <button
                type="button"
                onClick={() => setVisibleEventCount((prev) => prev + 6)}
                className="px-8 py-3 bg-white text-black font-bold uppercase tracking-widest text-xs hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors duration-200 rounded-none cursor-pointer"
              >
                Load More Events ({displayEvents.length - visibleEventCount} remaining)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Shared Google Sign-In Modal */}
      <GoogleSignInModal
        isOpen={showSignInModal}
        onClose={() => {
          setShowSignInModal(false);
          setPendingRegistrationEvent(null);
        }}
        onSuccess={() => {
          if (pendingRegistrationEvent) {
            handleCheckout(pendingRegistrationEvent);
          } else {
            router.push("/dashboard");
          }
        }}
        title="Sign In Required"
        description="Sign in to register for events and access your dashboard."
      />

      {/* Poster Image Lightbox Modal */}
      <EventLightboxModal
        selectedEvent={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        isRegistered={Boolean(selectedEvent && isEventRegistered(selectedEvent.id))}
        isUnlocked={Boolean(selectedEvent && isEventUnlockedByPlan(selectedEvent.id))}
        isConcluded={Boolean(selectedEvent && isEventConcluded(selectedEvent, now))}
        onRegister={() => selectedEvent && handleRegisterClick({ stopPropagation: () => {} } as React.MouseEvent, selectedEvent)}
        onRetry={() => selectedEvent && handleRegisterClick({ stopPropagation: () => {} } as React.MouseEvent, selectedEvent)}
        checkoutLoading={
          checkoutLoading && Boolean(selectedEvent && activeCheckoutEventId === selectedEvent.id)
        }
        checkoutStatus={
          selectedEvent && activeCheckoutEventId === selectedEvent.id ? checkoutStatus : "idle"
        }
        checkoutError={
          selectedEvent && activeCheckoutEventId === selectedEvent.id ? checkoutError : null
        }
      />

      {/* Concluded Session Modal */}
      <EventConcludedModal
        event={concludedModalEvent}
        onClose={() => setConcludedModalEvent(null)}
      />
    </>
  );
}
