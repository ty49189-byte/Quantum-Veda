"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { db } from "@/lib/firebase";
import { collection, onSnapshot } from "firebase/firestore";
import {
  ExtendedEventItem,
  isEventConcluded,
  isEventUpcoming,
} from "@/lib/validation/event-validation";

export const DEFAULT_EVENT: ExtendedEventItem = {
  id: "",
  cmsState: {
    status: "Published",
    createdBy: "admin@quantumveda",
    lastModified: new Date().toISOString(),
  },
  pricing: {
    currency: "INR",
    cost: 0,
    isFree: true,
    capacity: 100,
    seatsSold: 0,
    showCapacity: true,
    showSoldOut: true,
  },
  publicMetadata: {
    title: "",
    summary: "",
    date: "",
    format: "Virtual / Google Meet",
    speaker: "",
    location: "Online",
    posterImage: "",
  },
  gatedContent: {
    meetingUrl: "",
    meetingNoteFallback: true,
    meetingNote:
      "Meeting link will be added here well before the event starts. You will have early access.",
    communityUrl: "",
    communityNoteFallback: false,
    communityNote: "Community access will be provided prior to the event.",
    recordingUrl: "",
    recordingNoteFallback: false,
    recordingNote: "Recording will be processed and available after the session concludes.",
    resources: [],
    resourcesNoteFallback: false,
    resourcesNote: "Session slides and materials will be provided during the event.",
  },
};

export function normalizeEventItem(data: unknown): ExtendedEventItem {
  if (!data || typeof data !== "object") return { ...DEFAULT_EVENT };
  const d = data as Record<string, unknown>;
  const rawGated = (d.gatedContent as Record<string, unknown>) || d;
  const cmsState = (d.cmsState as Record<string, unknown>) || {};
  const pricing = (d.pricing as Record<string, unknown>) || {};
  const publicMeta = (d.publicMetadata as Record<string, unknown>) || {};

  return {
    id: (d.id as string) || "",
    cmsState: {
      status:
        (cmsState.status as "Published" | "Draft" | "Archived") ||
        ((d.status as string)?.toLowerCase() === "draft"
          ? "Draft"
          : (d.status as string)?.toLowerCase() === "archived"
          ? "Archived"
          : "Published"),
      createdBy: (cmsState.createdBy as string) || "admin@quantumveda",
      lastModified: (cmsState.lastModified as string) || new Date().toISOString(),
    },
    pricing: {
      currency: (pricing.currency as string) || "INR",
      cost:
        typeof pricing.cost === "number"
          ? Math.max(0, pricing.cost)
          : Math.max(0, Number(pricing.cost)) || 0,
      isFree:
        pricing.isFree !== undefined
          ? Boolean(pricing.isFree)
          : Number(pricing.cost) === 0,
      capacity:
        typeof pricing.capacity === "number" && pricing.capacity > 0
          ? Math.floor(pricing.capacity)
          : Number(pricing.capacity) > 0
          ? Math.floor(Number(pricing.capacity))
          : 100,
      seatsSold: typeof pricing.seatsSold === "number" ? pricing.seatsSold : 0,
      showCapacity: pricing.showCapacity !== undefined ? Boolean(pricing.showCapacity) : true,
      showSoldOut: pricing.showSoldOut !== undefined ? Boolean(pricing.showSoldOut) : true,
    },
    publicMetadata: {
      title: (publicMeta.title as string) || (d.title as string) || "Untitled Event",
      summary: (publicMeta.summary as string) || (d.summary as string) || "",
      date: (publicMeta.date as string) || (d.date as string) || "",
      format:
        (publicMeta.format as string) || (d.format as string) || "Virtual / Google Meet",
      speaker: (publicMeta.speaker as string) || (d.speaker as string) || "",
      location: (publicMeta.location as string) || (d.location as string) || "Online",
      posterImage:
        (publicMeta.posterImage as string) ||
        (d.posterImage as string) ||
        (d.image as string) ||
        "",
    },
    gatedContent: {
      meetingUrl: (rawGated.meetingUrl as string) || "",
      meetingNoteFallback:
        rawGated.meetingNoteFallback !== undefined
          ? Boolean(rawGated.meetingNoteFallback)
          : true,
      meetingNote:
        (rawGated.meetingNote as string) || DEFAULT_EVENT.gatedContent!.meetingNote,
      communityUrl: (rawGated.communityUrl as string) || "",
      communityNoteFallback:
        rawGated.communityNoteFallback !== undefined
          ? Boolean(rawGated.communityNoteFallback)
          : false,
      communityNote:
        (rawGated.communityNote as string) || DEFAULT_EVENT.gatedContent!.communityNote,
      recordingUrl: (rawGated.recordingUrl as string) || "",
      recordingNoteFallback:
        rawGated.recordingNoteFallback !== undefined
          ? Boolean(rawGated.recordingNoteFallback)
          : false,
      recordingNote:
        (rawGated.recordingNote as string) || DEFAULT_EVENT.gatedContent!.recordingNote,
      resources: Array.isArray(rawGated.resources) ? rawGated.resources : [],
      resourcesNoteFallback:
        rawGated.resourcesNoteFallback !== undefined
          ? Boolean(rawGated.resourcesNoteFallback)
          : false,
      resourcesNote:
        (rawGated.resourcesNote as string) || DEFAULT_EVENT.gatedContent!.resourcesNote,
    },
  };
}

export type PortalTab = "ALL" | "UPCOMING" | "CONCLUDED" | "DRAFTS";

export function useOpsEvents(isAuthenticated: boolean, adminKey: string) {
  const [events, setEvents] = useState<ExtendedEventItem[]>([]);
  const [activeTab, setActiveTab] = useState<PortalTab>("ALL");
  const [searchFilter, setSearchFilter] = useState("");
  const [now] = useState(() => Date.now());

  // Fetch full events including gatedContent from admin endpoint
  const fetchAdminEvents = useCallback(async (key: string) => {
    if (!key) return;
    try {
      const backendUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.quzar.in";
      const res = await fetch(`${backendUrl}/api/admin-events`, {
        headers: { "x-admin-key": key },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.events && Array.isArray(data.events)) {
          setEvents(data.events.map((ev: unknown) => normalizeEventItem(ev)));
        }
      }
    } catch (err) {
      console.warn("Could not fetch admin events from backend API:", err);
    }
  }, []);

  // Fetch on mount or authentication change
  useEffect(() => {
    if (isAuthenticated && adminKey) {
      fetchAdminEvents(adminKey);
    }
  }, [isAuthenticated, adminKey, fetchAdminEvents]);

  // Real-time synchronization of all events via Firestore onSnapshot
  useEffect(() => {
    if (!isAuthenticated) return;

    try {
      const eventsRef = collection(db, "events");
      const unsubscribe = onSnapshot(
        eventsRef,
        (snapshot) => {
          setEvents((prev) => {
            const gatedMap = new Map(prev.map((e) => [e.id, e.gatedContent]));
            return snapshot.docs.map((docSnap) => {
              const data = docSnap.data();
              return normalizeEventItem({
                id: docSnap.id,
                ...data,
                gatedContent:
                  gatedMap.get(docSnap.id) ||
                  (data as Record<string, unknown>)?.gatedContent ||
                  DEFAULT_EVENT.gatedContent,
              });
            });
          });
        },
        (error) => {
          console.error("Firestore onSnapshot error:", error);
        }
      );
      return () => unsubscribe();
    } catch (err) {
      console.error("Failed to attach snapshot listener:", err);
    }
  }, [isAuthenticated]);

  // Filter events dynamically
  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const rawEv = ev as unknown as Record<string, string>;
      const title = (ev.publicMetadata?.title || rawEv?.title || "").toLowerCase();
      const id = (ev.id || "").toLowerCase();
      const speaker = (ev.publicMetadata?.speaker || rawEv?.speaker || "").toLowerCase();
      const query = searchFilter.toLowerCase();
      const matchesSearch = title.includes(query) || id.includes(query) || speaker.includes(query);
      if (!matchesSearch) return false;

      if (activeTab === "ALL") return true;
      if (activeTab === "DRAFTS") return ev.cmsState?.status === "Draft";
      if (activeTab === "CONCLUDED") return isEventConcluded(ev, now);
      if (activeTab === "UPCOMING") return isEventUpcoming(ev, now) && ev.cmsState?.status !== "Draft";
      return true;
    });
  }, [events, searchFilter, activeTab, now]);

  const allCount = events.length;
  const upcomingCount = useMemo(
    () => events.filter((e) => isEventUpcoming(e, now) && e.cmsState?.status !== "Draft").length,
    [events, now]
  );
  const concludedCount = useMemo(
    () => events.filter((e) => isEventConcluded(e, now)).length,
    [events, now]
  );
  const draftsCount = useMemo(
    () => events.filter((e) => e.cmsState?.status === "Draft").length,
    [events]
  );

  const saveEvent = useCallback(
    async (payload: ExtendedEventItem) => {
      const backendUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.quzar.in";
      const res = await fetch(`${backendUrl}/api/admin-events?action=save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({ event: payload }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server responded with ${res.status}`);
      }

      // Optimistically update local state
      setEvents((prev) => {
        const idx = prev.findIndex((ev) => ev.id === payload.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = payload;
          return next;
        }
        return [payload, ...prev];
      });
    },
    [adminKey]
  );

  const deleteEvent = useCallback(
    async (eventId: string) => {
      const backendUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.quzar.in";
      const res = await fetch(`${backendUrl}/api/admin-events?action=delete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": adminKey,
        },
        body: JSON.stringify({ eventId }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server responded with ${res.status}`);
      }

      setEvents((prev) => prev.filter((e) => e.id !== eventId));
    },
    [adminKey]
  );

  return {
    events,
    filteredEvents,
    activeTab,
    setActiveTab,
    searchFilter,
    setSearchFilter,
    counts: {
      all: allCount,
      upcoming: upcomingCount,
      concluded: concludedCount,
      drafts: draftsCount,
    },
    fetchAdminEvents,
    saveEvent,
    deleteEvent,
    setEvents,
  };
}
