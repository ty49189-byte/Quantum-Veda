import type { LiveEvent, LivePurchase, LiveUser } from "../../types";

export type { LiveEvent, LivePurchase, LiveUser };

export type LiveEventItem = LiveEvent & Record<string, unknown>;

export interface EventsPanelProps {
  events: LiveEvent[];
  purchases?: LivePurchase[];
  users?: LiveUser[];
  isLoading?: boolean;
  onInspectRecord?: (title: string, data: Record<string, unknown>) => void;
  onInspectEvent?: (event: LiveEvent) => void;
  onRefresh?: () => void;
}

export interface CoalescedEvent {
  id: string;
  title: string;
  speaker: string;
  format: string;
  location: string;
  date: string;
  formattedDate: string;
  timestamp: number;
  isUpcoming: boolean;
  cost: number;
  isFree: boolean;
  currency: string;
  capacity: number;
  storedSeatsSold: number;
  dynamicSeatsSold: number;
  openSeats: number;
  occupancyPct: number;
  status: "Published" | "Draft" | "Archived";
  meetingUrl?: string;
  posterImage?: string;
  summary?: string;
  lastModified?: string;
  raw: LiveEvent;
}

export type EventStatusFilter = "all" | "published" | "draft" | "paid" | "free";

export interface EventMetrics {
  total: number;
  publishedCount: number;
  draftCount: number;
  totalSeatsSold: number;
  totalCapacity: number;
  paidCount: number;
  freeCount: number;
}

export interface EventAttendee {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone?: string;
  source: "purchase" | "user_registration";
  orderId?: string;
  amountPaid?: number;
  status?: string;
  registeredAt?: string;
}

// Date Parsing Helper
export function parseEventTimestamp(dateStr?: string): number {
  if (!dateStr) return 0;
  try {
    const t = new Date(dateStr).getTime();
    return isNaN(t) ? 0 : t;
  } catch {
    return 0;
  }
}

// Formatted Date Helper
export function formatEventDate(dateStr?: string): string {
  if (!dateStr) return "Scheduled";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;

    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: dateStr.includes("T") ? "2-digit" : undefined,
      minute: dateStr.includes("T") ? "2-digit" : undefined,
    });
  } catch {
    return dateStr;
  }
}

// Coalesce Event Records with Dynamic Purchases & User Entitlements
export function coalesceEvents(
  events: LiveEvent[],
  purchases: LivePurchase[] = [],
  users: LiveUser[] = [],
  nowTime: number = Date.now()
): CoalescedEvent[] {
  return events.map((evRaw) => {
    const ev = evRaw as LiveEventItem;
    const evObj = (ev || {}) as Record<string, unknown>;
    // Unpack potential publicDoc wrapper
    const doc = (evObj.publicDoc || ev || {}) as Record<string, unknown>;
    const privDoc = (evObj.privateDoc || {}) as Record<string, unknown>;

    const meta = (doc.publicMetadata || {}) as Record<string, unknown>;
    const pricing = (doc.pricing || {}) as Record<string, unknown>;

    const id = String(ev.id || doc.id || "unnamed-event").trim();
    const title =
      (meta.title as string) ||
      (doc.title as string) ||
      ev.title ||
      "Untitled Masterclass";

    const speaker =
      (meta.speaker as string) ||
      (doc.speaker as string) ||
      (evObj.speaker as string) ||
      "To Be Announced";

    const format =
      (meta.format as string) ||
      (doc.format as string) ||
      (evObj.format as string) ||
      ev.category ||
      "Live Webinar";

    const location =
      (meta.location as string) ||
      (doc.location as string) ||
      (evObj.location as string) ||
      "Online";

    const dateStr =
      (meta.date as string) ||
      (doc.date as string) ||
      ev.date ||
      "";

    const timestamp = parseEventTimestamp(dateStr);
    const formattedDate = formatEventDate(dateStr);
    const isUpcoming = timestamp > 0 ? timestamp > nowTime : false;

    const rawCost =
      (pricing.cost as number | undefined) ??
      (doc.cost as number | undefined) ??
      (evObj.cost as number | undefined) ??
      0;
    const cost = typeof rawCost === "number" ? rawCost : Number(rawCost) || 0;
    const isFree =
      pricing.isFree !== undefined
        ? Boolean(pricing.isFree)
        : cost === 0;

    const currency = (pricing.currency as string) || "INR";

    const capacity =
      typeof pricing.capacity === "number"
        ? pricing.capacity
        : typeof doc.capacity === "number"
        ? (doc.capacity as number)
        : typeof ev.capacity === "number"
        ? ev.capacity
        : 100;

    // Stored seats sold
    const storedSeatsSold =
      typeof pricing.seatsSold === "number"
        ? pricing.seatsSold
        : typeof doc.seatsSold === "number"
        ? (doc.seatsSold as number)
        : typeof evObj.seatsSold === "number"
        ? (evObj.seatsSold as number)
        : typeof ev.registrationCount === "number"
        ? ev.registrationCount
        : 0;

    // Cross-reference completed purchases for this event
    const evIdLower = (id || "").toLowerCase();
    const titleLower = (title || "").toLowerCase();

    const matchedPurchases = purchases.filter((p) => {
      const pEvId = (p.eventId || (p.raw?.eventId as string) || "").toLowerCase();
      const orderId = (p.orderId || p.id || "").toLowerCase();
      const itemName = (p.itemName || "").toLowerCase();

      if (evIdLower && pEvId === evIdLower) return true;
      if (evIdLower && orderId.includes(evIdLower)) return true;
      if (titleLower && itemName.includes(titleLower)) return true;
      if (evIdLower && itemName.includes(evIdLower)) return true;
      return false;
    });

    // Cross-reference registered users for this event
    const matchedUsers = users.filter((u) => {
      const regEvents = (u.registeredEvents || []).map((e) => (e || "").toLowerCase());
      return evIdLower ? regEvents.includes(evIdLower) : false;
    });

    // Dynamic seats sold: max of verified orders, enrolled user documents, or stored counter
    const dynamicSeatsSold = Math.max(
      matchedPurchases.length,
      matchedUsers.length,
      storedSeatsSold
    );

    const openSeats = Math.max(0, capacity - dynamicSeatsSold);
    const occupancyPct =
      capacity > 0 ? Math.min(100, Math.round((dynamicSeatsSold / capacity) * 100)) : 0;

    // Status coalescing
    const cmsStateObj = (doc.cmsState || evObj.cmsState || {}) as Record<string, unknown>;
    const rawStatus = String(
      cmsStateObj.status || (ev.isPublished === false ? "Draft" : "Published")
    ).toLowerCase();

    let status: "Published" | "Draft" | "Archived" = "Published";
    if (rawStatus === "draft") {
      status = "Draft";
    } else if (rawStatus === "archived") {
      status = "Archived";
    } else {
      status = "Published";
    }

    // Meeting link from gated content or private doc
    const gatedEv = (evObj.gatedContent || {}) as Record<string, unknown>;
    const gatedDoc = (doc.gatedContent || {}) as Record<string, unknown>;
    const gatedPriv = (privDoc.gatedContent || {}) as Record<string, unknown>;

    const meetingUrl =
      (typeof gatedEv.meetingUrl === "string" ? gatedEv.meetingUrl : undefined) ||
      (typeof gatedDoc.meetingUrl === "string" ? gatedDoc.meetingUrl : undefined) ||
      (typeof privDoc.meetingUrl === "string" ? (privDoc.meetingUrl as string) : undefined) ||
      (typeof gatedPriv.meetingUrl === "string" ? (gatedPriv.meetingUrl as string) : undefined) ||
      undefined;

    const posterImage =
      (meta.posterImage as string) ||
      (doc.posterImage as string) ||
      (doc.image as string) ||
      (evObj.posterImage as string) ||
      (evObj.image as string);

    const summary =
      (meta.summary as string) ||
      (doc.summary as string) ||
      (evObj.summary as string);

    const lastModified =
      (cmsStateObj.lastModified as string) ||
      ((evObj.cmsState as Record<string, unknown> | undefined)?.lastModified as string);

    return {
      id,
      title,
      speaker,
      format,
      location,
      date: dateStr,
      formattedDate,
      timestamp,
      isUpcoming,
      cost,
      isFree,
      currency,
      capacity,
      storedSeatsSold,
      dynamicSeatsSold,
      openSeats,
      occupancyPct,
      status,
      meetingUrl,
      posterImage,
      summary,
      lastModified,
      raw: ev,
    };
  });
}

// Compute Aggregate High-Level Metrics
export function computeEventMetrics(events: CoalescedEvent[]): EventMetrics {
  let publishedCount = 0;
  let draftCount = 0;
  let totalSeatsSold = 0;
  let totalCapacity = 0;
  let paidCount = 0;
  let freeCount = 0;

  events.forEach((ev) => {
    if (ev.status === "Published") publishedCount++;
    if (ev.status === "Draft") draftCount++;
    if (ev.isFree) freeCount++;
    else paidCount++;

    totalSeatsSold += ev.dynamicSeatsSold;
    totalCapacity += ev.capacity;
  });

  return {
    total: events.length,
    publishedCount,
    draftCount,
    totalSeatsSold,
    totalCapacity,
    paidCount,
    freeCount,
  };
}

// Extract Attendees from Purchases & Enrolled User Profiles
export function extractEventAttendees(
  event: CoalescedEvent,
  purchases: LivePurchase[] = [],
  users: LiveUser[] = []
): EventAttendee[] {
  const evIdLower = (event.id || "").toLowerCase();
  const titleLower = (event.title || "").toLowerCase();
  const attendeesMap = new Map<string, EventAttendee>();

  // 1. From Purchases
  purchases.forEach((p) => {
    const pEvId = (p.eventId || (p.raw?.eventId as string) || "").toLowerCase();
    const orderId = (p.orderId || p.id || "").toLowerCase();
    const itemName = (p.itemName || "").toLowerCase();

    const isMatch =
      (evIdLower && pEvId === evIdLower) ||
      (evIdLower && orderId.includes(evIdLower)) ||
      (titleLower && itemName.includes(titleLower)) ||
      (evIdLower && itemName.includes(evIdLower));

    if (isMatch) {
      const uId = p.userId || p.orderId || p.id;
      const key = (p.userEmail || p.userId || orderId).toLowerCase();
      const amountPaid =
        p.financials?.amountPaidInr ??
        (p.amount ? (p.amount > 1000 ? p.amount / 100 : p.amount) : 0);

      attendeesMap.set(key, {
        id: p.id || orderId,
        userId: uId,
        name: p.userName || (p.customer?.name as string) || "Purchased Attendee",
        email: p.userEmail || (p.customer?.email as string) || "N/A",
        phone: p.userPhone || (p.customer?.contact as string) || undefined,
        source: "purchase",
        orderId: p.orderId || p.id,
        amountPaid,
        status: p.status || "completed",
        registeredAt: p.purchasedAt || p.createdAt,
      });
    }
  });

  // 2. From Registered Users
  users.forEach((u) => {
    const regEvents = (u.registeredEvents || []).map((e) => (e || "").toLowerCase());
    if (evIdLower && regEvents.includes(evIdLower)) {
      const key = (u.email || u.uid || u.id).toLowerCase();
      if (!attendeesMap.has(key)) {
        attendeesMap.set(key, {
          id: u.id || u.uid,
          userId: u.uid || u.id,
          name: u.name || "Enrolled User",
          email: u.email || "N/A",
          phone: u.phone || undefined,
          source: "user_registration",
          status: u.isActive ? "active" : "registered",
          registeredAt: u.createdAt,
        });
      }
    }
  });

  return Array.from(attendeesMap.values());
}

// Safe multi-field global filter protecting against undefined event string fields
export function safeEventGlobalFilter(
  row: { original: CoalescedEvent },
  _columnId: string,
  filterValue: unknown
): boolean {
  if (!filterValue) return true;
  const q = String(filterValue).toLowerCase().trim();
  if (!q) return true;
  const ev = row.original;
  return (
    (ev.title || "").toLowerCase().includes(q) ||
    (ev.speaker || "").toLowerCase().includes(q) ||
    (ev.format || "").toLowerCase().includes(q) ||
    (ev.id || "").toLowerCase().includes(q) ||
    (ev.summary || "").toLowerCase().includes(q) ||
    (ev.formattedDate || "").toLowerCase().includes(q) ||
    (ev.location || "").toLowerCase().includes(q)
  );
}
