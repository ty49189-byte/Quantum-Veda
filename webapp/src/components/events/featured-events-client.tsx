"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { V3EventItem, normalizeV3Event } from "@/lib/site-data";
import { getEvents } from "@/lib/api";
import { ScrollReveal, HoverCard } from "@/components/ui/motion-primitives";
import { EmptyState } from "@/components/ui/empty-state";
import { useUserEntitlements } from "@/hooks/use-user-entitlements";
import { safeGetEventTime, isEventUpcoming } from "@/lib/validation/event-validation";

function filterAndSortUpcomingEvents(items: V3EventItem[], limit: number = 2): V3EventItem[] {
  const now = Date.now();
  return items
    .filter((event) => isEventUpcoming(event, now))
    .sort((a, b) => {
      const timeA = safeGetEventTime(a.publicMetadata?.date);
      const timeB = safeGetEventTime(b.publicMetadata?.date);
      if (timeA === null && timeB === null) return a.id.localeCompare(b.id);
      if (timeA === null) return 1;
      if (timeB === null) return -1;
      if (timeA === timeB) return a.id.localeCompare(b.id);
      return timeA - timeB;
    })
    .slice(0, limit);
}

export function FeaturedEventsClient({ maxEvents = 2 }: { maxEvents?: number } = {}) {
  const [events, setEvents] = useState<V3EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { isEventRegistered, isEventUnlockedByPlan } = useUserEntitlements();

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    try {
      const eventsRef = collection(db, "events");
      const q = query(eventsRef, where("cmsState.status", "==", "Published"));

      unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const liveEvents: V3EventItem[] = snapshot.docs.map((docSnap) =>
            normalizeV3Event(docSnap.data(), docSnap.id)
          );
          setEvents(filterAndSortUpcomingEvents(liveEvents, maxEvents));
          setLoading(false);
        },
        async (error) => {
          console.error("Firestore onSnapshot error in FeaturedEventsClient, falling back to getEvents():", error);
          try {
            const fallbackEvents = await getEvents();
            setEvents(filterAndSortUpcomingEvents(fallbackEvents, maxEvents));
          } catch (fallbackErr) {
            console.error("Fallback getEvents also failed:", fallbackErr);
            setEvents([]);
          } finally {
            setLoading(false);
          }
        }
      );
    } catch (err) {
      console.error("Failed to set up Firestore onSnapshot listener, falling back to getEvents():", err);
      getEvents()
        .then((fallbackEvents) => {
          setEvents(filterAndSortUpcomingEvents(fallbackEvents, maxEvents));
        })
        .catch((fallbackErr) => {
          console.error("Fallback getEvents failed:", fallbackErr);
          setEvents([]);
        })
        .finally(() => {
          setLoading(false);
        });
    }

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [maxEvents]);

  if (loading) {
    return (
      <div className="border border-white/10 p-6 bg-black text-center text-orange-500 font-mono text-xs uppercase tracking-widest flex items-center justify-center gap-2">
        <span className="inline-block w-1.5 h-1.5 bg-orange-500" />
        Loading Events...
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <ScrollReveal delay={0.3}>
        <EmptyState
          title="No Scheduled Events"
          description="There are currently no upcoming events. Public sessions and workshops will appear here as they are announced."
        />
      </ScrollReveal>
    );
  }

  return (
    <div className="grid gap-4">
      {events.map((event, idx) => {
        const isRegistered = isEventRegistered(event.id);

        return (
          <ScrollReveal delay={0.3 + idx * 0.15} key={event.id}>
            <Link
              href={isRegistered ? "/dashboard?tab=registered" : "/events"}
              className="block group focus:outline-none focus-visible:ring-1 focus-visible:ring-orange-500"
            >
              <HoverCard className={`border p-6 bg-black relative overflow-hidden transition-colors ${isRegistered ? "border-emerald-500/40 hover:border-emerald-400/80" : "border-white/10 hover:border-orange-500/50"}`}>
                <div className={`absolute top-0 left-0 w-1 h-full transform origin-top scale-y-0 group-hover:scale-y-100 transition-transform duration-300 ${isRegistered ? "bg-emerald-500" : "bg-orange-500"}`} />
                <div className={`absolute top-0 right-0 w-2 h-2 border-t border-r transition-colors pointer-events-none ${isRegistered ? "border-emerald-500" : "border-white/20 group-hover:border-orange-500"}`} />

                <div className="flex items-center justify-between gap-3 min-w-0">
                  <p className={`text-xs uppercase tracking-widest font-mono ${isRegistered ? "text-emerald-400 font-bold" : "text-orange-500"}`}>
                    {event.publicMetadata.date}
                  </p>
                  {isRegistered ? (
                    <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 border border-emerald-500/40 px-2 py-0.5 bg-emerald-500/10 font-bold shrink-0">
                      Registered
                    </span>
                  ) : isEventUnlockedByPlan(event.id) ? (
                    <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 border border-cyan-500/40 px-2 py-0.5 bg-cyan-500/10 font-bold shrink-0">
                      FREE WITH PLAN
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono uppercase tracking-widest text-gray-300 border border-white/10 px-2 py-0.5 bg-white/5 shrink-0">
                      {event.pricing.isFree ? "FREE" : `₹${event.pricing.cost}`}
                    </span>
                  )}
                </div>

                <h3 className={`mt-3 text-lg font-bold uppercase tracking-wide text-white transition-colors break-words ${isRegistered ? "group-hover:text-emerald-400" : "group-hover:text-orange-400"}`}>
                  {event.publicMetadata.title}
                </h3>

                <p className="mt-2 text-sm text-gray-400 line-clamp-2 leading-relaxed font-mono">
                  {event.publicMetadata.summary}
                </p>

                <div className={`mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest transition-colors ${isRegistered ? "text-emerald-400" : "text-gray-500 group-hover:text-orange-500"}`}>
                  <span className="truncate pr-2">{event.publicMetadata.format || "LIVE SESSION"}</span>
                  <span className="shrink-0 flex items-center gap-1 group-hover:translate-x-1 transition-transform font-mono">
                    {isRegistered ? (
                      <span className="text-emerald-400 font-bold">Access Pass &rarr;</span>
                    ) : isEventUnlockedByPlan(event.id) ? (
                      <span className="text-cyan-400 font-bold">Claim Free Seat &rarr;</span>
                    ) : (
                      <span>Register via WhatsApp &rarr;</span>
                    )}
                  </span>
                </div>
              </HoverCard>
            </Link>
          </ScrollReveal>
        );
      })}
    </div>
  );
}

