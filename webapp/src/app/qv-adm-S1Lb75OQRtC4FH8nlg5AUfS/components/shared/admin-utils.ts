"use client";

import { useState, useCallback } from "react";

/**
 * Admin Shared Utilities & Formatters
 *
 * Centralizes currency, date, time, string searching, and clipboard
 * helpers across all Quantum Veda admin dashboard views.
 */

// ==========================================
// 1. Currency Formatting
// ==========================================

export interface FormatInrOptions {
  /** If true, formats numbers with two decimal places (e.g. ₹999.00). Defaults to false. */
  showDecimals?: boolean;
  /** If true, formats large amounts into compact notation (e.g. ₹12k, ₹1.5L). Defaults to false. */
  compact?: boolean;
}

/**
 * Formats a given number into standard Indian Rupee (INR) notation with '₹' symbol.
 * Handles negative values, null/undefined, and NaN gracefully.
 *
 * @example
 * formatInr(999) => "₹999"
 * formatInr(12499) => "₹12,499"
 * formatInr(150000) => "₹1,50,000"
 * formatInr(0) => "₹0"
 * formatInr(-500) => "-₹500"
 */
export function formatInr(
  amount?: number | null,
  options?: FormatInrOptions
): string {
  if (amount == null || typeof amount !== "number" || isNaN(amount)) {
    return "₹0";
  }

  const isNegative = amount < 0;
  const abs = Math.abs(amount);

  if (options?.compact) {
    if (abs >= 10000000) {
      const cr = (abs / 10000000).toFixed(1).replace(/\.0$/, "");
      return `${isNegative ? "-" : ""}₹${cr}Cr`;
    }
    if (abs >= 100000) {
      const l = (abs / 100000).toFixed(1).replace(/\.0$/, "");
      return `${isNegative ? "-" : ""}₹${l}L`;
    }
    if (abs >= 1000) {
      const k = (abs / 1000).toFixed(1).replace(/\.0$/, "");
      return `${isNegative ? "-" : ""}₹${k}k`;
    }
  }

  const fractionDigits = options?.showDecimals ? 2 : 0;
  const formatted = abs.toLocaleString("en-IN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });

  return isNegative ? `-₹${formatted}` : `₹${formatted}`;
}

/**
 * Short helper for chart tick formatters or compact summaries (e.g. ₹5k, ₹12k).
 */
export function formatInrCompact(amount?: number | null): string {
  return formatInr(amount, { compact: true });
}

// ==========================================
// 2. Safe Date & Time Formatting
// ==========================================

export interface DateFormatOptions {
  fallback?: string;
  format?: "iso" | "locale" | "locale-short" | "full";
  locale?: string;
}

/**
 * Helper to safely parse any date-like input.
 * Resilient against ISO strings, timestamps (numbers), Firestore Timestamp objects,
 * nullish values, and invalid dates.
 */
export function parseDateSafe(val?: unknown): Date | null {
  if (!val) return null;
  try {
    if (val instanceof Date) {
      return isNaN(val.getTime()) ? null : val;
    }
    if (typeof val === "object" && val !== null) {
      const obj = val as { toDate?: () => Date; seconds?: number; _seconds?: number };
      if (typeof obj.toDate === "function") {
        const d = obj.toDate();
        return isNaN(d.getTime()) ? null : d;
      }
      if (typeof obj.seconds === "number") {
        const d = new Date(obj.seconds * 1000);
        return isNaN(d.getTime()) ? null : d;
      }
      if (typeof obj._seconds === "number") {
        const d = new Date(obj._seconds * 1000);
        return isNaN(d.getTime()) ? null : d;
      }
    }
    const d = new Date(val as string | number);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

/**
 * Safely formats a date value into 'YYYY-MM-DD' or localized string.
 * Resilient against invalid strings, undefined, null, and non-date objects.
 *
 * @example
 * formatDateSafe("2026-11-08T10:30:00Z") => "2026-11-08"
 * formatDateSafe(null) => "—"
 * formatDateSafe("invalid") => "—"
 */
export function formatDateSafe(
  val?: unknown,
  fallbackOrOptions?: string | DateFormatOptions
): string {
  const options: DateFormatOptions =
    typeof fallbackOrOptions === "string"
      ? { fallback: fallbackOrOptions }
      : fallbackOrOptions || {};
  const fallback = options.fallback ?? "—";

  if (!val) return fallback;

  // If already an ISO date string (YYYY-MM-DD) and format is iso (or default), return directly
  if (
    typeof val === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(val.trim()) &&
    (!options.format || options.format === "iso")
  ) {
    return val.trim();
  }

  const d = parseDateSafe(val);
  if (!d) {
    return typeof val === "string" && val.trim() ? val.trim() : fallback;
  }

  if (options.format === "locale" || options.format === "locale-short") {
    try {
      return d.toLocaleDateString(options.locale || "en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return fallback;
    }
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const yr = d.getFullYear();
  const mo = pad(d.getMonth() + 1);
  const day = pad(d.getDate());

  return `${yr}-${mo}-${day}`;
}

/**
 * Safely formats a time value into 'HH:mm' (24-hour time) or fallback.
 *
 * @example
 * formatTimeSafe("2026-11-08T14:35:00Z") => "14:35" (in local timezone)
 * formatTimeSafe(null) => ""
 */
export function formatTimeSafe(
  val?: unknown,
  fallback: string = ""
): string {
  const d = parseDateSafe(val);
  if (!d) return fallback;

  const pad = (n: number) => String(n).padStart(2, "0");
  const hr = pad(d.getHours());
  const min = pad(d.getMinutes());

  return `${hr}:${min}`;
}

/**
 * Safely formats both date and time in Indian Standard Time (IST, Asia/Kolkata).
 *
 * @example
 * formatDateTimeSafe("2026-11-08T14:35:00Z")
 * => { date: "2026-11-08", time: "20:05 IST", full: "2026-11-08 20:05 IST" }
 */
export function formatDateTimeSafe(
  val?: unknown,
  fallback: string = "—"
): { date: string; time: string; full: string } {
  if (!val) return { date: fallback, time: "", full: fallback };

  const d = parseDateSafe(val);
  if (!d) {
    const rawStr = typeof val === "string" && val.trim() ? val.trim() : fallback;
    return { date: rawStr, time: "", full: rawStr };
  }

  try {
    const dtf = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = dtf.formatToParts(d);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
    const date = `${get("year")}-${get("month")}-${get("day")}`;
    const time = `${get("hour")}:${get("minute")} IST`;
    const full = `${date} ${time}`;
    return { date, time, full };
  } catch {
    const date = formatDateSafe(d, fallback);
    const time = formatTimeSafe(d, "");
    const full = time ? `${date} ${time}` : date;
    return { date, time, full };
  }
}

/**
 * Safely formats a date in localized human-readable format (e.g. "Nov 8, 2026, 2:30 PM").
 */
export function formatLocaleDateSafe(
  val?: unknown,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  },
  fallback: string = "Scheduled"
): string {
  const d = parseDateSafe(val);
  if (!d) {
    return typeof val === "string" && val.trim() ? val.trim() : fallback;
  }
  try {
    return d.toLocaleDateString("en-US", options);
  } catch {
    return fallback;
  }
}

// ==========================================
// 3. Safe String Searching & Filtering
// ==========================================

/**
 * Case-insensitive substring check that safely guards against null, undefined,
 * numbers, and non-string inputs.
 *
 * @param source The text being searched within.
 * @param query The search query string.
 * @returns true if query matches within source, or if query is empty.
 *
 * @example
 * safeIncludes("Hello World", "world") => true
 * safeIncludes(undefined, "query") => false
 * safeIncludes("anything", "") => true
 */
export function safeIncludes(
  source?: unknown,
  query?: string | null
): boolean {
  if (!query || query.trim() === "") return true;
  if (source == null) return false;

  const normalizedSource = String(source).toLowerCase();
  const normalizedQuery = query.toLowerCase().trim();

  return normalizedSource.includes(normalizedQuery);
}

// ==========================================
// 4. Centralized Clipboard Helper & Notification Hook
// ==========================================

export interface CopyToClipboardOptions {
  /** Key/Identifier to track active copied state (e.g. purchase ID or row ID) */
  key?: string;
  /** Callback fired with the key when copied, and with null after duration expires */
  onNotify?: (key: string | null) => void;
  /** Toast or notification duration in milliseconds. Defaults to 2000. */
  durationMs?: number;
}

/**
 * Copies arbitrary text to the user's clipboard.
 * Supports both options object or (text, key, onNotify) arguments.
 * Provides fallback for insecure contexts where `navigator.clipboard` is unavailable.
 * Optional notification callback for UI feedback.
 */
export async function copyToClipboard(
  text: string,
  optionsOrKey?: CopyToClipboardOptions | string,
  onNotifyFn?: (key: string | null) => void,
  durationMsParam: number = 2000
): Promise<boolean> {
  let key: string | undefined;
  let onNotify: ((key: string | null) => void) | undefined;
  let durationMs = durationMsParam;

  if (typeof optionsOrKey === "string") {
    key = optionsOrKey;
    onNotify = onNotifyFn;
  } else if (optionsOrKey && typeof optionsOrKey === "object") {
    key = optionsOrKey.key;
    onNotify = optionsOrKey.onNotify;
    if (typeof optionsOrKey.durationMs === "number") {
      durationMs = optionsOrKey.durationMs;
    }
  }

  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else if (typeof document !== "undefined") {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      textArea.style.pointerEvents = "none";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
    } else {
      return false;
    }

    if (onNotify) {
      const activeKey = key ?? text;
      onNotify(activeKey);
      setTimeout(() => {
        onNotify(null);
      }, durationMs);
    }

    return true;
  } catch (err) {
    console.warn("Failed to copy to clipboard:", err);
    return false;
  }
}

/**
 * React hook that manages clipboard copying state with automatic timer reset.
 * Perfect for buttons that show a temporary checkmark icon.
 *
 * @example
 * const { copiedKey, copy, isCopied } = useClipboardFeedback();
 * <button onClick={() => copy(item.id, item.id)}>
 *   {isCopied(item.id) ? <Check /> : <Copy />}
 * </button>
 */
export function useClipboardFeedback(defaultDurationMs: number = 2000) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = useCallback(
    async (text: string, key?: string, durationMs?: number) => {
      const targetKey = key ?? text;
      return copyToClipboard(text, {
        key: targetKey,
        onNotify: (k) => setCopiedKey(k),
        durationMs: durationMs ?? defaultDurationMs,
      });
    },
    [defaultDurationMs]
  );

  const isCopied = useCallback(
    (key: string) => copiedKey === key,
    [copiedKey]
  );

  return {
    copiedKey,
    setCopiedKey,
    copy,
    isCopied,
  };
}
