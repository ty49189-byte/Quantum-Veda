import type { V3EventItem } from "@/lib/site-data";
import {
  safeParseDate,
  safeGetEventTime,
  isEventConcluded,
  isEventUpcoming,
} from "@/lib/validation/event-validation";

export type EventStatusFilter = "All" | "Upcoming" | "Past";

export interface GroupedEventsByMonth {
  key: string;
  monthName: string;
  events: V3EventItem[];
}

/**
 * Partitions and sorts events into Upcoming and Past pools
 */
export function partitionEvents(events: V3EventItem[]): {
  sortedUpcoming: V3EventItem[];
  sortedPast: V3EventItem[];
  allEventsPool: V3EventItem[];
} {
  const publishedEvents = events.filter(
    (e) => !e.cmsState?.status || e.cmsState.status === "Published"
  );

  const upcomingList = publishedEvents.filter((e) => isEventUpcoming(e));
  const pastList = publishedEvents.filter((e) => isEventConcluded(e));

  // Sort upcoming chronologically ascending (nearest first)
  const sortedUpcoming = [...upcomingList].sort((a, b) => {
    const timeA = safeGetEventTime(a.publicMetadata?.date);
    const timeB = safeGetEventTime(b.publicMetadata?.date);
    if (timeA === null) return 1;
    if (timeB === null) return -1;
    return timeA - timeB;
  });

  // Sort past chronologically descending (most recent first)
  const sortedPast = [...pastList].sort((a, b) => {
    const timeA = safeGetEventTime(a.publicMetadata?.date);
    const timeB = safeGetEventTime(b.publicMetadata?.date);
    if (timeA === null) return 1;
    if (timeB === null) return -1;
    return timeB - timeA;
  });

  const allEventsPool = [...sortedUpcoming, ...sortedPast];

  return {
    sortedUpcoming,
    sortedPast,
    allEventsPool,
  };
}

/**
 * Filters events according to the active status filter
 */
export function filterEventsByStatus(
  events: V3EventItem[],
  status: EventStatusFilter
): V3EventItem[] {
  const { sortedUpcoming, sortedPast, allEventsPool } = partitionEvents(events);
  if (status === "Upcoming") return sortedUpcoming;
  if (status === "Past") return sortedPast;
  return allEventsPool;
}

/**
 * Groups a list of events by month and year
 */
export function groupEventsByMonth(events: V3EventItem[]): GroupedEventsByMonth[] {
  const map = new Map<string, { monthName: string; events: V3EventItem[] }>();

  for (const event of events) {
    const date = safeParseDate(event.publicMetadata?.date);
    const key = date
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      : "TBA";
    const monthName = date
      ? date.toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : "To Be Announced";

    if (!map.has(key)) {
      map.set(key, { monthName, events: [] });
    }
    map.get(key)!.events.push(event);
  }

  return Array.from(map.entries()).map(([key, data]) => ({
    key,
    monthName: data.monthName,
    events: data.events,
  }));
}
