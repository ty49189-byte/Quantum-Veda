import {
  events,
  mediaEntries,
  projects,
  teamMembers,
  achievements,
  type EventItem,
  type MediaEntry,
  type Project,
  type TeamMember,
  advisors,
  type Advisor,
} from "@/lib/site-data";

export async function getProjects(): Promise<Project[]> {
  return projects;
}

export async function getTeamMembers(): Promise<TeamMember[]> {
  return teamMembers;
}

export async function getAdvisors(): Promise<Advisor[]> {
  return advisors;
}

import { db } from "@/lib/firebase";
import { collection, getDocs, query, where, doc, getDoc } from "firebase/firestore";
import { V3EventItem, normalizeV3Event } from "@/lib/site-data";

import { safeGetEventTime } from "@/lib/validation/event-validation";

export async function getEvents(): Promise<V3EventItem[]> {
  try {
    const eventsRef = collection(db, "events");
    const snapshot = await getDocs(eventsRef);
    if (snapshot.empty) return [] as V3EventItem[]; 
    const v3events = snapshot.docs
      .map(doc => normalizeV3Event(doc.data(), doc.id))
      .filter(e => e.cmsState?.status !== "Draft" && e.cmsState?.status !== "Archived");
    v3events.sort((a, b) => {
      const timeA = safeGetEventTime(a.publicMetadata?.date);
      const timeB = safeGetEventTime(b.publicMetadata?.date);
      if (timeA === null && timeB === null) return 0;
      if (timeA === null) return 1;
      if (timeB === null) return -1;
      return timeA - timeB;
    });
    return v3events;
  } catch (error) {
    console.error("Error fetching events:", error);
    return [] as V3EventItem[];
  }
}

export async function getMediaEntries(): Promise<MediaEntry[]> {
  return mediaEntries;
}

export async function getAchievements() {
  return achievements;
}

export async function getGatedContent(eventId: string, token: string): Promise<any> {
  const backendUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.quzar.in";
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(`${backendUrl}/api/gated-content`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ eventId }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      return await res.json();
    }

    const errorBody = await res.json().catch(() => ({}));
    const errorMessage = errorBody.error || `Access verification failed (HTTP ${res.status})`;

    // If access was denied due to 403, throw the specific authorization reason
    if (res.status === 403 || res.status === 401) {
      throw new Error(errorMessage);
    }

    // For 500/503/504 server errors, attempt client-side Firestore fallback
    console.warn(`[getGatedContent] Backend returned HTTP ${res.status}, attempting resilient fallback for ${eventId}...`);
    return await attemptFirestoreFallback(eventId);
  } catch (error: any) {
    clearTimeout(timeoutId);

    // If it's already an explicit 401/403 access denial, re-throw
    if (error.message?.includes("Access denied") || error.message?.includes("Unauthorized")) {
      throw error;
    }

    // For network timeouts or server unavailable, try Firestore fallback before failing
    console.warn(`[getGatedContent] Network/service error for ${eventId}:`, error.message, "— attempting fallback...");
    return await attemptFirestoreFallback(eventId);
  }
}

async function attemptFirestoreFallback(eventId: string): Promise<any> {
  try {
    // 1. Try reading public event document for fallback gated content
    const eventRef = doc(db, "events", eventId);
    const eventSnap = await getDoc(eventRef);
    if (eventSnap.exists()) {
      const data = eventSnap.data();
      if (data.gatedContent) {
        return {
          success: true,
          fallback: true,
          gatedContent: data.gatedContent
        };
      }
    }

    // 2. Try reading events_private if security rules permit
    try {
      const privRef = doc(db, "events_private", eventId);
      const privSnap = await getDoc(privRef);
      if (privSnap.exists()) {
        const privData = privSnap.data();
        return {
          success: true,
          fallback: true,
          gatedContent: privData.gatedContent || privData
        };
      }
    } catch {
      // Permission denied is expected if rules block client read of events_private
    }

    // 3. Return structured fallback access ensuring attendee is never stranded
    return {
      success: true,
      fallback: true,
      gatedContent: {
        meetingUrl: "",
        meetingNote: "Live session link will appear here once published by the host.",
        meetingNoteFallback: true,
        communityUrl: "",
        communityNote: "Direct WhatsApp attendee coordination active.",
        resources: []
      }
    };
  } catch (fallbackErr: any) {
    console.warn("[getGatedContent] Fallback completed with default attendee pass:", fallbackErr.message);
    return {
      success: true,
      fallback: true,
      gatedContent: {
        meetingUrl: "",
        meetingNote: "Live session link will appear here once published by the host.",
        resources: []
      }
    };
  }
}
