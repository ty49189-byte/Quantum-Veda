import type { V3EventItem } from "@/lib/site-data";

export interface ExtendedEventItem extends V3EventItem {
  gatedContent?: {
    meetingUrl: string;
    meetingNoteFallback?: boolean;
    meetingNote?: string;
    communityUrl: string;
    communityNoteFallback?: boolean;
    communityNote?: string;
    recordingUrl: string;
    recordingNoteFallback?: boolean;
    recordingNote?: string;
    resources: { title: string; url: string }[];
    resourcesNoteFallback?: boolean;
    resourcesNote?: string;
  };
}

export interface ResourceError {
  title?: string;
  url?: string;
}

export interface FormErrors {
  id?: string;
  title?: string;
  date?: string;
  cost?: string;
  capacity?: string;
  posterImage?: string;
  meetingUrl?: string;
  communityUrl?: string;
  recordingUrl?: string;
  resources?: { [index: number]: ResourceError };
  general?: string;
}

/**
 * 1. Validates that Event ID is strictly alphanumeric with hyphens/underscores allowed.
 * Regex: /^[a-zA-Z0-9_-]+$/
 */
export function validateEventId(id: string | null | undefined): { isValid: boolean; error?: string } {
  if (!id || !id.trim()) {
    return { isValid: false, error: "Event ID is required." };
  }
  const trimmed = id.trim();
  const idRegex = /^[a-zA-Z0-9_-]+$/;
  if (!idRegex.test(trimmed)) {
    return {
      isValid: false,
      error: "Event ID must be alphanumeric and may only include hyphens (-) and underscores (_) (e.g. 'ev-launch-2026').",
    };
  }
  if (trimmed.length > 80) {
    return {
      isValid: false,
      error: "Event ID cannot exceed 80 characters.",
    };
  }
  return { isValid: true };
}

/**
 * 2. Enforces standardized ISO/datetime format (e.g. YYYY-MM-DD or YYYY-MM-DDTHH:mm),
 * with strict parsing check so date parsing never produces NaN.
 */
export function validateEventDate(dateStr: string | null | undefined): { isValid: boolean; error?: string } {
  if (!dateStr || !dateStr.trim()) {
    return { isValid: false, error: "Event date is required." };
  }
  const trimmed = dateStr.trim();

  // Standard ISO/datetime format (YYYY-MM-DD or YYYY-MM-DDTHH:mm with optional seconds, ms, Z, or timezone offset)
  const isoPattern = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
  if (!isoPattern.test(trimmed)) {
    return {
      isValid: false,
      error: "Date must follow standardized ISO format (e.g. YYYY-MM-DD or YYYY-MM-DDTHH:mm).",
    };
  }

  // Ensure parsing produces a valid finite timestamp and not NaN
  const parsedTime = Date.parse(trimmed);
  if (isNaN(parsedTime)) {
    return {
      isValid: false,
      error: "Invalid date value: date parsing produces NaN.",
    };
  }

  // Calendar validation for month and day bounds
  const [yearPart, monthPart, dayPart] = trimmed.slice(0, 10).split("-").map((v) => parseInt(v, 10));
  if (yearPart < 1970 || yearPart > 2100) {
    return { isValid: false, error: "Year must be between 1970 and 2100." };
  }
  if (monthPart < 1 || monthPart > 12) {
    return { isValid: false, error: "Month must be between 01 and 12." };
  }
  if (dayPart < 1 || dayPart > 31) {
    return { isValid: false, error: "Day must be between 01 and 31." };
  }

  const daysInMonth = new Date(yearPart, monthPart, 0).getDate();
  if (dayPart > daysInMonth) {
    return {
      isValid: false,
      error: `Invalid day ${dayPart} for month ${monthPart} (maximum ${daysInMonth} days).`,
    };
  }

  return { isValid: true };
}

/**
 * 3. Cost/Price must be validated as a valid non-negative number (cost >= 0).
 */
export function validateEventCost(cost: unknown, isFree: boolean): { isValid: boolean; error?: string } {
  if (isFree) {
    return { isValid: true };
  }
  if (cost === "" || cost === null || cost === undefined) {
    return { isValid: false, error: "Cost is required when admission is not free." };
  }
  const num = typeof cost === "number" ? cost : Number(cost);
  if (isNaN(num) || !isFinite(num)) {
    return { isValid: false, error: "Cost must be a valid number." };
  }
  if (num < 0) {
    return { isValid: false, error: "Cost must be a valid non-negative number (cost >= 0)." };
  }
  return { isValid: true };
}

/**
 * 4. Capacity must be validated as a positive integer (> 0).
 */
export function validateEventCapacity(capacity: unknown): { isValid: boolean; error?: string } {
  if (capacity === "" || capacity === null || capacity === undefined) {
    return { isValid: false, error: "Capacity is required." };
  }
  const num = typeof capacity === "number" ? capacity : Number(capacity);
  if (isNaN(num) || !isFinite(num)) {
    return { isValid: false, error: "Capacity must be a valid numeric value." };
  }
  if (!Number.isInteger(num)) {
    return { isValid: false, error: "Capacity must be a whole positive integer." };
  }
  if (num <= 0) {
    return { isValid: false, error: "Capacity must be a positive integer (> 0)." };
  }
  return { isValid: true };
}

/**
 * 5. URLs for meeting, community, poster, recording, and resources must be validated
 * (must begin with http:// or https:// if provided).
 */
export function validateEventUrl(url: string | null | undefined, fieldLabel: string = "URL"): { isValid: boolean; error?: string } {
  if (!url || !url.trim()) {
    return { isValid: true }; // optional if not provided
  }
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return {
      isValid: false,
      error: `${fieldLabel} must begin with http:// or https://`,
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        isValid: false,
        error: `${fieldLabel} must have a valid http:// or https:// protocol.`,
      };
    }
  } catch {
    return {
      isValid: false,
      error: `${fieldLabel} must be a valid well-formed URL.`,
    };
  }
  return { isValid: true };
}

/**
 * Detects whether a string is strictly a date-only format (e.g. YYYY-MM-DD).
 */
export function isDateOnlyString(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim());
}

/**
 * Checks if a date string includes an explicit timezone indicator ('Z' or '+/-HH:mm').
 */
export function hasExplicitTimezone(dateStr: string): boolean {
  return /(?:Z|[+-]\d{2}:?\d{2})$/.test(dateStr.trim());
}

/**
 * Safe date parser that returns a valid Date object or null instead of producing NaN or throwing errors.
 * - For date-only strings (YYYY-MM-DD): parses as LOCAL midnight (00:00:00) so calendar display, month grouping,
 *   and promo labels are never shifted backward/forward across timezones.
 * - For local datetime without timezone offset: decomposes components to construct a local Date,
 *   preventing Safari WebKit parsing quirks.
 * - For ISO strings with explicit timezone offsets: uses standard Date constructor.
 */
export function safeParseDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr || typeof dateStr !== "string") {
    return null;
  }
  const trimmed = dateStr.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const normalized = trimmed.includes(" ") && !trimmed.includes("T")
      ? trimmed.replace(" ", "T")
      : trimmed;

    // 1. Date-only (YYYY-MM-DD): construct in local time at 00:00:00
    if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
      const parts = normalized.split("-").map(Number);
      if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
        const [y, m, d] = parts;
        const local = new Date(y, m - 1, d, 0, 0, 0, 0);
        return isNaN(local.getTime()) ? null : local;
      }
    }

    // 2. Local datetime without explicit timezone offset (e.g. YYYY-MM-DDTHH:mm or YYYY-MM-DDTHH:mm:ss)
    const m = normalized.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/);
    if (m && !hasExplicitTimezone(normalized)) {
      const [, y, mo, d, hh, mm, ss, ms] = m;
      const local = new Date(
        Number(y),
        Number(mo) - 1,
        Number(d),
        Number(hh),
        Number(mm),
        ss ? Number(ss) : 0,
        ms ? Number(ms) : 0
      );
      return isNaN(local.getTime()) ? null : local;
    }

    // 3. Fallback for strings with explicit timezone offset or ISO format
    const parsed = new Date(normalized);
    const time = parsed.getTime();
    if (isNaN(time) || !isFinite(time)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Returns numeric start timestamp in milliseconds or null if missing or invalid.
 * - For date-only (YYYY-MM-DD): start of that day (00:00:00.000 in local user timezone).
 * - For datetime: exact parsed time.
 */
export function getEventStartTime(dateStr: string | null | undefined): number | null {
  if (!dateStr || typeof dateStr !== "string") return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  if (isDateOnlyString(trimmed)) {
    const parts = trimmed.split("-").map(Number);
    if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
      const [y, m, d] = parts;
      const startOfDay = new Date(y, m - 1, d, 0, 0, 0, 0);
      const t = startOfDay.getTime();
      return isNaN(t) ? null : t;
    }
  }

  const d = safeParseDate(trimmed);
  return d ? d.getTime() : null;
}

/**
 * Returns numeric cutoff / conclusion timestamp in milliseconds or null if missing or invalid.
 * - For date-only (YYYY-MM-DD): END of that day (23:59:59.999 in local user timezone).
 *   The event remains active and upcoming through the entire day.
 * - For datetime (with time component): exact parsed time.
 *   Once that exact time passes, the event concludes.
 */
export function getEventEndTime(dateStr: string | null | undefined): number | null {
  if (!dateStr || typeof dateStr !== "string") return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  if (isDateOnlyString(trimmed)) {
    const parts = trimmed.split("-").map(Number);
    if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
      const [y, m, d] = parts;
      const endOfDay = new Date(y, m - 1, d, 23, 59, 59, 999);
      const t = endOfDay.getTime();
      return isNaN(t) ? null : t;
    }
  }

  const d = safeParseDate(trimmed);
  return d ? d.getTime() : null;
}

/**
 * Effective event timestamp used for sorting and lifecycle checking.
 * Returns getEventEndTime so that date-only events remain active through the end of the day.
 */
export function safeGetEventTime(dateStr: string | null | undefined): number | null {
  return getEventEndTime(dateStr);
}

/**
 * Formats an event date into a concise promotional date string (e.g., "15 Oct", "20 Nov").
 * Returns null if the date is invalid or missing.
 */
export function formatPromoDateLabel(dateStr?: string | null | undefined): string | null {
  const parsed = safeParseDate(dateStr);
  if (!parsed) return null;
  const day = parsed.getDate();
  const month = parsed.toLocaleDateString("en-US", { month: "short" });
  return `${day} ${month}`;
}

export type EventLike = {
  date?: string;
  publicMetadata?: {
    date?: string;
  };
};

/**
 * Dynamically checks if an event is concluded strictly based on date comparison:
 * - If time is specified: concluded when now >= eventTime
 * - If date-only: concluded only when now > end of day (23:59:59.999 local)
 */
export function isEventConcluded(event: EventLike | null | undefined, now: number = Date.now()): boolean {
  const dateStr = event?.publicMetadata?.date || event?.date;
  const time = getEventEndTime(dateStr);
  return time !== null && time <= now;
}

/**
 * Dynamically checks if an event is upcoming strictly based on date comparison:
 * - If time is specified: upcoming while now < eventTime
 * - If date-only: upcoming while now <= end of day (23:59:59.999 local)
 * If no date is set (TBA), it is considered upcoming.
 */
export function isEventUpcoming(event: EventLike | null | undefined, now: number = Date.now()): boolean {
  const dateStr = event?.publicMetadata?.date || event?.date;
  const time = getEventEndTime(dateStr);
  if (time !== null) {
    return time > now;
  }
  return true;
}

/**
 * Formats date into a user-readable preview without producing NaN or errors.
 */
export function safeFormatDatePreview(dateStr: string | null | undefined): string | null {
  const d = safeParseDate(dateStr);
  if (!d) return null;
  try {
    return d.toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return null;
  }
}

/**
 * Converts an ISO string into datetime-local input format (YYYY-MM-DDTHH:mm).
 */
export function toDateTimeLocalValue(isoStr: string | null | undefined): string {
  if (!isoStr || typeof isoStr !== "string") return "";
  const trimmed = isoStr.trim();
  // If it's already YYYY-MM-DDTHH:mm, return directly
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const d = safeParseDate(trimmed);
  if (!d) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = d.getFullYear();
  const MM = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mm = pad(d.getMinutes());
  return `${yyyy}-${MM}-${dd}T${hh}:${mm}`;
}

/**
 * 6. Validates the entire event object and returns a structured errors object.
 */
export function validateEventForm(event: ExtendedEventItem): { isValid: boolean; errors: FormErrors } {
  const errors: FormErrors = {};

  // 1. Event ID
  const idVal = validateEventId(event.id);
  if (!idVal.isValid) errors.id = idVal.error;

  // Title
  if (!event.publicMetadata?.title?.trim()) {
    errors.title = "Event Title is required.";
  }

  // 2. Date
  const dateVal = validateEventDate(event.publicMetadata?.date);
  if (!dateVal.isValid) errors.date = dateVal.error;

  // 3. Cost
  const costVal = validateEventCost(event.pricing?.cost, event.pricing?.isFree);
  if (!costVal.isValid) errors.cost = costVal.error;

  // 4. Capacity
  const capVal = validateEventCapacity(event.pricing?.capacity);
  if (!capVal.isValid) errors.capacity = capVal.error;

  // 5. URLs
  const posterVal = validateEventUrl(event.publicMetadata?.posterImage, "Poster image URL");
  if (!posterVal.isValid) errors.posterImage = posterVal.error;

  const meetingVal = validateEventUrl(event.gatedContent?.meetingUrl, "Meeting URL");
  if (!meetingVal.isValid) errors.meetingUrl = meetingVal.error;

  const commVal = validateEventUrl(event.gatedContent?.communityUrl, "Community URL");
  if (!commVal.isValid) errors.communityUrl = commVal.error;

  const recVal = validateEventUrl(event.gatedContent?.recordingUrl, "Recording URL");
  if (!recVal.isValid) errors.recordingUrl = recVal.error;

  // Resources URLs and titles
  const resList = event.gatedContent?.resources || [];
  const resErrors: { [index: number]: ResourceError } = {};
  let hasResError = false;

  resList.forEach((r, idx) => {
    const rErrors: ResourceError = {};
    const hasUrl = Boolean(r.url && r.url.trim());
    const hasTitle = Boolean(r.title && r.title.trim());

    if (hasUrl) {
      const rUrlVal = validateEventUrl(r.url, `Resource #${idx + 1} URL`);
      if (!rUrlVal.isValid) {
        rErrors.url = rUrlVal.error;
        hasResError = true;
      }
      if (!hasTitle) {
        rErrors.title = `Resource #${idx + 1} title is required when URL is provided.`;
        hasResError = true;
      }
    } else if (hasTitle) {
      rErrors.url = `Resource #${idx + 1} URL is required when title is provided.`;
      hasResError = true;
    }

    if (rErrors.title || rErrors.url) {
      resErrors[idx] = rErrors;
    }
  });

  if (hasResError) {
    errors.resources = resErrors;
  }

  const isValid = Object.keys(errors).length === 0;
  return { isValid, errors };
}
