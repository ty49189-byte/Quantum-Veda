const assert = require('assert');

// Test suite for Dynamic Lifecycle & Safe Date Engine logic
console.log('=== RUNNING DATE ENGINE UNIT TESTS ===\n');

function isDateOnlyString(dateStr) {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim());
}

function hasExplicitTimezone(dateStr) {
  return /(?:Z|[+-]\d{2}:?\d{2})$/.test(dateStr.trim());
}

function safeParseDate(dateStr) {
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

    // 2. Local datetime without explicit timezone offset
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

function getEventStartTime(dateStr) {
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

function getEventEndTime(dateStr) {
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

function safeGetEventTime(dateStr) {
  return getEventEndTime(dateStr);
}

function isEventConcluded(event, now = Date.now()) {
  const dateStr = event?.publicMetadata?.date || event?.date;
  const time = getEventEndTime(dateStr);
  return time !== null && time <= now;
}

function isEventUpcoming(event, now = Date.now()) {
  const dateStr = event?.publicMetadata?.date || event?.date;
  const time = getEventEndTime(dateStr);
  if (time !== null) {
    return time > now;
  }
  return true; // TBA remains upcoming
}

function formatPromoDateLabel(dateStr) {
  const parsed = safeParseDate(dateStr);
  if (!parsed) return null;
  const day = parsed.getDate();
  const month = parsed.toLocaleDateString("en-US", { month: "short" });
  return `${day} ${month}`;
}

// Test 1: Null / Undefined / Empty String Handling
console.log('Test 1: Null/undefined/empty string returns null, never throws or yields NaN');
assert.strictEqual(safeParseDate(null), null);
assert.strictEqual(safeParseDate(undefined), null);
assert.strictEqual(safeParseDate(""), null);
assert.strictEqual(safeParseDate("   "), null);
assert.strictEqual(safeGetEventTime(null), null);
assert.strictEqual(safeGetEventTime("invalid"), null);
assert.strictEqual(safeGetEventTime("TBA"), null);
console.log('  PASSED.\n');

// Test 2: Safari WebKit Space-Separated DateTime Normalization & Local Time Preservation
console.log('Test 2: Safari space-separated ISO string normalization');
const safariParsed = safeParseDate("2026-11-15 18:00");
assert(safariParsed instanceof Date);
assert(!isNaN(safariParsed.getTime()));
assert.strictEqual(safariParsed.getHours(), 18);
assert.strictEqual(safariParsed.getMinutes(), 0);
console.log('  PASSED.\n');

// Test 3: Standard ISO Datetime with explicit TZ Parsing
console.log('Test 3: Standard ISO Datetime with explicit TZ Parsing');
const isoParsed = safeParseDate("2026-11-15T18:00:00Z");
assert(isoParsed instanceof Date);
assert.strictEqual(isoParsed.getTime(), Date.parse("2026-11-15T18:00:00Z"));
console.log('  PASSED.\n');

// Test 4: Date-Only Event Remains Active/Upcoming Through End of Day (23:59:59.999 local)
console.log('Test 4: Date-Only Event Remains Active Through End of Day');
// Simulate today: 2026-10-15 at 07:45 AM local time
const morningOct15 = new Date(2026, 9, 15, 7, 45, 0).getTime();
// Simulate midday: 2026-10-15 at 14:00 local time
const middayOct15 = new Date(2026, 9, 15, 14, 0, 0).getTime();
// Simulate 23:59:00 local time
const lateNightOct15 = new Date(2026, 9, 15, 23, 59, 0).getTime();
// Simulate next day: 2026-10-16 at 00:00:01 local time
const morningOct16 = new Date(2026, 9, 16, 0, 0, 1).getTime();

const todayAllDayEvent = { id: 'ev-today', publicMetadata: { date: '2026-10-15' } };

// In the morning of the event: NOT concluded, IS upcoming
assert.strictEqual(isEventConcluded(todayAllDayEvent, morningOct15), false);
assert.strictEqual(isEventUpcoming(todayAllDayEvent, morningOct15), true);

// In the afternoon of the event: NOT concluded, IS upcoming
assert.strictEqual(isEventConcluded(todayAllDayEvent, middayOct15), false);
assert.strictEqual(isEventUpcoming(todayAllDayEvent, middayOct15), true);

// Late night of the event (before midnight): NOT concluded, IS upcoming
assert.strictEqual(isEventConcluded(todayAllDayEvent, lateNightOct15), false);
assert.strictEqual(isEventUpcoming(todayAllDayEvent, lateNightOct15), true);

// Next day after midnight: IS concluded, NOT upcoming
assert.strictEqual(isEventConcluded(todayAllDayEvent, morningOct16), true);
assert.strictEqual(isEventUpcoming(todayAllDayEvent, morningOct16), false);
console.log('  PASSED: Date-only events remain active through 23:59:59.999 local time.\n');

// Test 5: Event with Specific Time Concludes Immediately After Specified Time
console.log('Test 5: Event with specific time concludes immediately after specified time');
const timeEvent = { id: 'ev-timed', publicMetadata: { date: '2026-10-15T18:00' } };
const beforeTime = new Date(2026, 9, 15, 17, 59, 0).getTime();
const atTime = new Date(2026, 9, 15, 18, 0, 0).getTime();
const afterTime = new Date(2026, 9, 15, 18, 0, 1).getTime();

// Before 18:00: NOT concluded, IS upcoming
assert.strictEqual(isEventConcluded(timeEvent, beforeTime), false);
assert.strictEqual(isEventUpcoming(timeEvent, beforeTime), true);

// At 18:00: Concluded!
assert.strictEqual(isEventConcluded(timeEvent, atTime), true);
assert.strictEqual(isEventUpcoming(timeEvent, atTime), false);

// After 18:00: Concluded!
assert.strictEqual(isEventConcluded(timeEvent, afterTime), true);
assert.strictEqual(isEventUpcoming(timeEvent, afterTime), false);
console.log('  PASSED: Specific time cutoff evaluated with precision.\n');

// Test 6: Promo Date Label formatting never shifts day across timezones
console.log('Test 6: Promo Date Label formatting');
assert.strictEqual(formatPromoDateLabel('2026-10-15'), '15 Oct');
assert.strictEqual(formatPromoDateLabel('2026-11-20T14:00'), '20 Nov');
console.log('  PASSED.\n');

// Test 7: Homepage EventPopup single nearest selection
console.log('Test 7: Homepage EventPopup single nearest selection with today\'s meeting');
const events = [
  { id: 'future_nov', cmsState: { status: 'Published' }, publicMetadata: { date: '2026-11-20' } },
  { id: 'past_yesterday', cmsState: { status: 'Published' }, publicMetadata: { date: '2026-10-14' } },
  { id: 'today_webinar', cmsState: { status: 'Published' }, publicMetadata: { date: '2026-10-15' } },
  { id: 'future_dec', cmsState: { status: 'Published' }, publicMetadata: { date: '2026-12-05' } },
];

const currentNow = new Date(2026, 9, 15, 7, 45, 0).getTime();
const upcomingForPopup = events
  .filter((e) => {
    const status = e.cmsState?.status?.toLowerCase();
    if (status && status !== 'published') return false;
    return isEventUpcoming(e, currentNow);
  })
  .sort((a, b) => {
    const timeA = safeGetEventTime(a.publicMetadata?.date);
    const timeB = safeGetEventTime(b.publicMetadata?.date);
    if (timeA === null && timeB === null) return a.id.localeCompare(b.id);
    if (timeA === null) return 1;
    if (timeB === null) return -1;
    if (timeA === timeB) return a.id.localeCompare(b.id);
    return timeA - timeB;
  });

assert.strictEqual(upcomingForPopup.length, 3);
assert.strictEqual(upcomingForPopup[0].id, 'today_webinar', 'Today\'s webinar MUST be the single nearest event!');
console.log('  PASSED: Today\'s meeting correctly isolated as the nearest upcoming event for the popup.\n');

console.log('=== ALL DATE ENGINE UNIT TESTS PASSED SUCCESSFULLY! ===\n');
