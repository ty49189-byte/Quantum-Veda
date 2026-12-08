"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { EventsBoard } from "./events-board";
import { V3EventItem, normalizeV3Event } from "@/lib/site-data";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot } from "firebase/firestore";

export function EventsBoardClient({ allEvents }: { allEvents: V3EventItem[] }) {
  const [events, setEvents] = useState<V3EventItem[]>(allEvents.map((e) => normalizeV3Event(e, e.id)));
  const [isLoading, setIsLoading] = useState(allEvents.length === 0);
  const searchParams = useSearchParams();
  const statusFilter = searchParams.get("status") || "Upcoming";

  useEffect(() => {
    try {
      const eventsRef = collection(db, "events");
      const unsubscribe = onSnapshot(
        eventsRef,
        (snapshot) => {
          const liveEvents: V3EventItem[] = snapshot.docs
            .map((docSnap) => normalizeV3Event(docSnap.data(), docSnap.id))
            .filter((e) => e.cmsState?.status !== "Draft" && e.cmsState?.status !== "Archived");
          setEvents(liveEvents);
          setIsLoading(false);
        },
        (error) => {
          console.error("Firestore onSnapshot error:", error);
          setIsLoading(false);
        }
      );
      return () => unsubscribe();
    } catch (err) {
      console.error("Failed to set up Firestore onSnapshot listener:", err);
      setIsLoading(false);
    }
  }, []);

  const now = new Date().getTime();
  const upcomingEvents = events.filter((e) => {
    const dateStr = e.publicMetadata?.date;
    if (!dateStr) return true;
    const time = new Date(dateStr).getTime();
    return isNaN(time) || time > now;
  });
  const pastEvents = events.filter((e) => {
    const dateStr = e.publicMetadata?.date;
    if (!dateStr) return false;
    const time = new Date(dateStr).getTime();
    return !isNaN(time) && time <= now;
  });

  // Sort Upcoming ascending (soonest first), Past descending (most recent first)
  const sortedUpcoming = [...upcomingEvents].sort((a, b) => {
    const timeA = new Date(a.publicMetadata?.date || 0).getTime();
    const timeB = new Date(b.publicMetadata?.date || 0).getTime();
    if (isNaN(timeA) && isNaN(timeB)) return 0;
    if (isNaN(timeA)) return 1;
    if (isNaN(timeB)) return -1;
    return timeA - timeB;
  });
  const sortedPast = [...pastEvents].sort((a, b) => {
    const timeA = new Date(a.publicMetadata?.date || 0).getTime();
    const timeB = new Date(b.publicMetadata?.date || 0).getTime();
    return timeB - timeA;
  });

  const featuredEvent = sortedUpcoming.length > 0 ? sortedUpcoming[0] : null;

  return (
    <EventsBoard
      upcoming={sortedUpcoming}
      past={sortedPast}
      all={events}
      featuredEvent={featuredEvent}
      activeStatus={statusFilter}
      isLoading={isLoading}
    />
  );
}
