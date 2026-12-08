import type { DataProvider } from "@refinedev/core";
import type { LiveMetrics, LiveUser, LivePurchase, LivePlan, LiveEvent, ChunkPaginationMeta } from "./types";

export interface FetchAllDataResult {
  metrics: LiveMetrics | null;
  users: LiveUser[];
  purchases: LivePurchase[];
  plans: LivePlan[];
  events: LiveEvent[];
  usersMeta: ChunkPaginationMeta;
  purchasesMeta: ChunkPaginationMeta;
  plansMeta: ChunkPaginationMeta;
  eventsMeta: ChunkPaginationMeta;
}

export function normalizeRecordUserId<T = any>(item: T, resource: string): T {
  if (!item || typeof item !== "object") return item;
  const obj = item as Record<string, any>;
  let userId = obj.userId;

  if (!userId) {
    if (resource === "users") {
      userId = obj.uid || obj.id || "";
    } else if (resource === "purchases") {
      userId = obj.customer?.userId || obj.raw?.userId || (typeof obj.id === "string" && obj.id.startsWith("free_") ? obj.id.split("_")[2] : "") || "";
    } else if (resource === "plans") {
      userId = obj.userId || obj.createdBy || obj.ownerId || obj.authorId || "";
    } else if (resource === "events") {
      userId = obj.userId || obj.cmsState?.createdBy || obj.createdBy || obj.speakerId || "";
    } else {
      userId = obj.uid || obj.userId || obj.createdBy || "";
    }
  }

  let enrollments = obj.enrollments;
  if (Array.isArray(enrollments)) {
    enrollments = enrollments.map((e: any) => (!e || typeof e !== "object" ? e : { ...e, userId: e.userId || e.uid || e.id || "" }));
  }

  return { ...obj, userId: userId || "", ...(enrollments ? { enrollments } : {}) } as T;
}

export function createAdminDataProvider(adminKey: string, apiBase: string = "https://api.quzar.in"): DataProvider {
  return {
    getList: async ({ resource }) => {
      try {
        const endpoint = resource === "overview" ? `${apiBase}/api/admin-metrics` : `${apiBase}/api/admin-${resource}?limit=50`;
        const res = await fetch(endpoint, { headers: { "x-admin-key": adminKey } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const raw = data[resource] || data.events || data.plans || data.purchases || data.users || [];
        const items = Array.isArray(raw) ? raw.map((item) => normalizeRecordUserId(item, resource)) : [];
        return { data: items, total: typeof data.total === "number" ? data.total : items.length };
      } catch (err) {
        console.warn(`[admin-data-provider] getList error for ${resource}:`, err);
        return { data: [], total: 0 };
      }
    },

    getOne: async ({ resource, id }) => {
      try {
        const res = await fetch(`${apiBase}/api/admin-${resource}?id=${id}`, { headers: { "x-admin-key": adminKey } });
        const data = await res.json();
        return { data: normalizeRecordUserId(data[resource] || data, resource) };
      } catch (err) {
        console.warn(`[admin-data-provider] getOne error for ${resource}:`, err);
        return { data: {} as any };
      }
    },

    create: async ({ resource, variables }) => {
      try {
        const res = await fetch(`${apiBase}/api/admin-${resource}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
          body: JSON.stringify(variables),
        });
        const data = await res.json();
        return { data: normalizeRecordUserId(data[resource] || data, resource) };
      } catch (err) {
        console.warn(`[admin-data-provider] create error for ${resource}:`, err);
        return { data: {} as any };
      }
    },

    update: async ({ resource, id, variables }) => {
      try {
        const res = await fetch(`${apiBase}/api/admin-${resource}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
          body: JSON.stringify({ id, ...variables }),
        });
        const data = await res.json();
        return { data: normalizeRecordUserId(data[resource] || data, resource) };
      } catch (err) {
        console.warn(`[admin-data-provider] update error for ${resource}:`, err);
        return { data: {} as any };
      }
    },

    deleteOne: async ({ resource, id }) => {
      try {
        const res = await fetch(`${apiBase}/api/admin-${resource}?id=${id}`, {
          method: "DELETE",
          headers: { "x-admin-key": adminKey },
        });
        const data = await res.json();
        return { data: normalizeRecordUserId(data[resource] || data, resource) };
      } catch (err) {
        console.warn(`[admin-data-provider] deleteOne error for ${resource}:`, err);
        return { data: {} as any };
      }
    },

    getApiUrl: () => apiBase,
  };
}

export async function fetchChunkAdminData<T = any>(
  resource: "users" | "purchases" | "events" | "plans",
  key: string,
  options: { limit?: number; cursor?: string | null; apiBase?: string } = {}
): Promise<{ items: T[]; totalCount: number; hasMore: boolean; nextCursor: string | null }> {
  const apiBase = options.apiBase || "https://api.quzar.in";
  const limit = options.limit || 25;
  const cursorParam = options.cursor ? `&startAfter=${encodeURIComponent(options.cursor)}` : "";
  const endpoint = `${apiBase}/api/admin-${resource}?limit=${limit}${cursorParam}`;
  const res = await fetch(endpoint, { headers: { "x-admin-key": key, "Content-Type": "application/json" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const raw = data[resource] || data.events || data.plans || data.purchases || data.users || [];
  const items = Array.isArray(raw) ? raw.map((item) => normalizeRecordUserId(item, resource)) : [];
  return {
    items: items as T[],
    totalCount: typeof data.totalCount === "number" ? data.totalCount : (data.total ?? items.length),
    hasMore: Boolean(data.hasMore),
    nextCursor: data.nextCursor || null,
  };
}

export async function fetchAllAdminData(
  key: string,
  apiBase: string = "https://api.quzar.in",
  initialChunkLimit: number = 25
): Promise<FetchAllDataResult> {
  const headers = { "x-admin-key": key, "Content-Type": "application/json" };
  const safeFetch = async (url: string) => {
    try {
      const res = await fetch(url, { headers });
      if (!res.ok) return null;
      return await res.json();
    } catch (err) {
      console.warn(`[admin-data-provider] Fetch failed for ${url}:`, err);
      return null;
    }
  };

  const [metrics, uDataRaw, pDataRaw] = await Promise.all([
    safeFetch(`${apiBase}/api/admin-metrics`),
    safeFetch(`${apiBase}/api/admin-users?limit=${initialChunkLimit}`),
    safeFetch(`${apiBase}/api/admin-purchases?limit=${initialChunkLimit}`),
  ]);

  if (!metrics && !uDataRaw && !pDataRaw) {
    throw new Error("Unable to connect to administration backend (https://api.quzar.in)");
  }

  const uData = uDataRaw || {};
  const pData = pDataRaw || {};

  const users: LiveUser[] = (uData.users || []).map((u: any) => normalizeRecordUserId(u, "users"));
  const purchases: LivePurchase[] = (pData.purchases || []).map((p: any) => normalizeRecordUserId(p, "purchases"));

  let plans: LivePlan[] = [];
  let plData: any = {};
  try {
    const pl = await fetch(`${apiBase}/api/admin-plans?limit=${initialChunkLimit}`, { headers });
    if (pl.ok) {
      plData = await pl.json();
      plans = (plData.plans || []).map((x: any) => normalizeRecordUserId(x, "plans"));
    }
  } catch {}

  let events: LiveEvent[] = [];
  let evData: any = {};
  try {
    let ev = await fetch(`${apiBase}/api/admin-events?limit=${initialChunkLimit}`, { headers });
    if (!ev.ok) ev = await fetch(`${apiBase}/api/events`);
    if (ev.ok) {
      evData = await ev.json();
      events = (evData.events || []).map((x: any) => normalizeRecordUserId(x, "events"));
    }
  } catch {}

  return {
    metrics,
    users,
    purchases,
    plans,
    events,
    usersMeta: {
      hasMore: Boolean(uData.hasMore),
      nextCursor: uData.nextCursor || null,
      totalCount: uData.totalCount ?? uData.total ?? users.length,
      isLoadingMore: false,
    },
    purchasesMeta: {
      hasMore: Boolean(pData.hasMore),
      nextCursor: pData.nextCursor || null,
      totalCount: pData.totalCount ?? pData.total ?? purchases.length,
      isLoadingMore: false,
    },
    plansMeta: {
      hasMore: Boolean(plData.hasMore),
      nextCursor: plData.nextCursor || null,
      totalCount: plData.totalCount ?? plData.total ?? plans.length,
      isLoadingMore: false,
    },
    eventsMeta: {
      hasMore: Boolean(evData.hasMore),
      nextCursor: evData.nextCursor || null,
      totalCount: evData.totalCount ?? evData.total ?? events.length,
      isLoadingMore: false,
    },
  };
}
