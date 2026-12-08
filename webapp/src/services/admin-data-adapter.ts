/**
 * ============================================================================
 * Quantum Veda - Enterprise Admin Data Adapter Layer
 * ============================================================================
 * Architectural Intent:
 * Decouples presentation components and administrative view-models from direct
 * backend API or database implementation details.
 *
 * Implements strict domain entity normalization with branded domain primitives
 * (`UserId`, `OrderId`, `EventId`, `PlanId`, `PhoneNumber`, `CurrencyAmount`),
 * ensuring incoming polymorphic payloads from disparate sources (Firebase,
 * REST APIs, Webhooks) conform to strongly-typed business invariants.
 */

import {
  UserId,
  OrderId,
  EventId,
  PlanId,
  PhoneNumber,
  CurrencyAmount,
  asUserId,
  tryAsUserId,
  tryAsOrderId,
  tryAsPhoneNumber,
  asCurrencyAmount,
  tryAsCurrencyAmount,
} from "@/types/domain-primitives";
import { envConfig } from "@/config/env-config";

// ----------------------------------------------------------------------------
// Typed Domain Records
// ----------------------------------------------------------------------------

export interface AdminUserRecord {
  readonly id: UserId;
  readonly rawId: string;
  readonly name: string;
  readonly displayName?: string;
  readonly email: string;
  readonly phone: PhoneNumber | string;
  readonly createdAt: string;
  readonly lastLoginAt: string;
  readonly isActive: boolean;
  readonly isCurrent: boolean;
  readonly hasPaidPlan: boolean;
  readonly purchasedPlans: ReadonlyArray<PlanId | string>;
  readonly registeredEvents: ReadonlyArray<EventId | string>;
  readonly raw?: Readonly<Record<string, unknown>>;
}

export interface AdminPurchaseRecord {
  readonly id: string;
  readonly orderId: OrderId | string;
  readonly paymentId: string;
  readonly userId: UserId | string;
  readonly userName: string;
  readonly userEmail: string;
  readonly userPhone: PhoneNumber | string;
  readonly planId?: PlanId | string;
  readonly eventId?: EventId | string;
  readonly itemName: string;
  readonly itemType: "plan" | "event" | string;
  readonly amount: CurrencyAmount | number;
  readonly status: "completed" | "success" | "captured" | "paid" | "pending" | "failed" | "refunded" | string;
  readonly purchasedAt: string;
  readonly createdAt: string;
  readonly customer?: Readonly<{
    name?: string;
    email?: string;
    contact?: string;
    phone?: string;
    userId?: string;
  }>;
  readonly raw?: Readonly<Record<string, unknown>>;
}

export interface AdminMetricsSummary {
  readonly totalUsers: number;
  readonly activeUsers: number;
  readonly currentUsers: number;
  readonly paidPlanUsers: number;
  readonly totalPurchases: number;
  readonly totalRevenue: CurrencyAmount | number;
  readonly totalPlans: number;
  readonly totalEvents: number;
  readonly planBreakdown: Readonly<Record<string, number>>;
  readonly recentPurchases: ReadonlyArray<AdminPurchaseRecord>;
  readonly timestamp: string;
}

export interface AdminQueryOptions {
  limit?: number;
  offset?: number;
  search?: string;
  status?: string;
}

// ----------------------------------------------------------------------------
// Adapter Interface
// ----------------------------------------------------------------------------

export interface IAdminDataAdapter {
  fetchMetrics(): Promise<AdminMetricsSummary>;
  fetchUsers(options?: AdminQueryOptions): Promise<AdminUserRecord[]>;
  fetchPurchases(options?: AdminQueryOptions): Promise<AdminPurchaseRecord[]>;
  getUserById(userId: UserId | string): Promise<AdminUserRecord | null>;
  getPurchaseById(purchaseId: string): Promise<AdminPurchaseRecord | null>;
  normalizeUser(raw: Record<string, unknown>): AdminUserRecord;
  normalizePurchase(raw: Record<string, unknown>): AdminPurchaseRecord;
}

// ----------------------------------------------------------------------------
// Adapter Implementation
// ----------------------------------------------------------------------------

export interface ApiAdminDataAdapterOptions {
  apiBase?: string;
  adminKey?: string;
}

export class ApiAdminDataAdapter implements IAdminDataAdapter {
  private readonly apiBase: string;
  private readonly adminKey: string;

  constructor(options?: ApiAdminDataAdapterOptions) {
    this.apiBase = options?.apiBase || envConfig.public.apiUrl || "https://api.quzar.in";
    this.adminKey = options?.adminKey || "";
  }

  private getAuthHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (this.adminKey) {
      headers["x-admin-key"] = this.adminKey;
    }
    return headers;
  }

  /**
   * Normalizes arbitrary user records (Firebase doc, API payload, auth export)
   * into a guaranteed AdminUserRecord domain entity.
   */
  public normalizeUser(raw: Record<string, unknown>): AdminUserRecord {
    const candidateId =
      (typeof raw.userId === "string" && raw.userId) ||
      (typeof raw.uid === "string" && raw.uid) ||
      (typeof raw.id === "string" && raw.id) ||
      "unknown-user";

    const brandedUserId = tryAsUserId(candidateId) || asUserId(`user_${Date.now()}`);

    const name =
      (typeof raw.name === "string" && raw.name.trim()) ||
      (typeof raw.displayName === "string" && raw.displayName.trim()) ||
      "Anonymous Explorer";

    const email =
      (typeof raw.email === "string" && raw.email.trim()) ||
      "no-email@quantumveda.internal";

    const rawPhone =
      (typeof raw.phone === "string" && raw.phone.trim()) ||
      (typeof raw.phoneNumber === "string" && raw.phoneNumber.trim()) ||
      (typeof raw.contact === "string" && raw.contact.trim()) ||
      "";

    const phone = tryAsPhoneNumber(rawPhone) || rawPhone || "N/A";

    const purchasedPlans = Array.isArray(raw.purchasedPlans)
      ? raw.purchasedPlans.map(String)
      : [];

    const registeredEvents = Array.isArray(raw.registeredEvents)
      ? raw.registeredEvents.map(String)
      : [];

    return Object.freeze({
      id: brandedUserId,
      rawId: candidateId,
      name,
      displayName: typeof raw.displayName === "string" ? raw.displayName : undefined,
      email,
      phone,
      createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
      lastLoginAt: typeof raw.lastLoginAt === "string" ? raw.lastLoginAt : new Date().toISOString(),
      isActive: Boolean(raw.isActive ?? true),
      isCurrent: Boolean(raw.isCurrent ?? true),
      hasPaidPlan: Boolean(raw.hasPaidPlan || purchasedPlans.length > 0),
      purchasedPlans: Object.freeze(purchasedPlans),
      registeredEvents: Object.freeze(registeredEvents),
      raw: Object.freeze({ ...raw }),
    });
  }

  /**
   * Normalizes arbitrary purchase/order payloads into a deterministic AdminPurchaseRecord.
   */
  public normalizePurchase(raw: Record<string, unknown>): AdminPurchaseRecord {
    const id = String(raw.id || raw.orderId || `pur_${Date.now()}`);
    const rawOrderId = String(raw.orderId || raw.id || `wa_${Date.now()}`);
    const orderId = tryAsOrderId(rawOrderId) || rawOrderId;

    const rawUserId = String(
      raw.userId ||
      (raw.customer as Record<string, unknown>)?.userId ||
      (raw.raw as Record<string, unknown>)?.userId ||
      "guest"
    );
    const userId = tryAsUserId(rawUserId) || rawUserId;

    // Financial amount calculation
    let numAmount = 0;
    if (typeof raw.amount === "number") {
      numAmount = raw.amount;
    } else if (raw.financials && typeof (raw.financials as Record<string, unknown>).amountPaidInr === "number") {
      numAmount = (raw.financials as Record<string, unknown>).amountPaidInr as number;
    } else if (typeof raw.amount === "string") {
      const parsed = parseFloat(raw.amount);
      if (!Number.isNaN(parsed)) numAmount = parsed;
    }
    const amount = tryAsCurrencyAmount(numAmount) || asCurrencyAmount(0);

    const customer = raw.customer && typeof raw.customer === "object"
      ? {
          name: (raw.customer as Record<string, unknown>).name ? String((raw.customer as Record<string, unknown>).name) : undefined,
          email: (raw.customer as Record<string, unknown>).email ? String((raw.customer as Record<string, unknown>).email) : undefined,
          contact: (raw.customer as Record<string, unknown>).contact ? String((raw.customer as Record<string, unknown>).contact) : undefined,
          phone: (raw.customer as Record<string, unknown>).phone ? String((raw.customer as Record<string, unknown>).phone) : undefined,
          userId: (raw.customer as Record<string, unknown>).userId ? String((raw.customer as Record<string, unknown>).userId) : undefined,
        }
      : undefined;

    const rawPhone =
      (typeof raw.userPhone === "string" && raw.userPhone) ||
      customer?.contact ||
      customer?.phone ||
      "";
    const userPhone = tryAsPhoneNumber(rawPhone) || rawPhone || "N/A";

    return Object.freeze({
      id,
      orderId,
      paymentId: String(raw.paymentId || "direct_wa"),
      userId,
      userName: String(raw.userName || customer?.name || "Participant"),
      userEmail: String(raw.userEmail || customer?.email || ""),
      userPhone,
      planId: raw.planId ? String(raw.planId) : undefined,
      eventId: raw.eventId ? String(raw.eventId) : undefined,
      itemName: String(raw.itemName || "Quantum Veda Program"),
      itemType: String(raw.itemType || (raw.planId ? "plan" : "event")),
      amount,
      status: String(raw.status || "completed").toLowerCase(),
      purchasedAt: String(raw.purchasedAt || raw.createdAt || new Date().toISOString()),
      createdAt: String(raw.createdAt || raw.purchasedAt || new Date().toISOString()),
      customer: customer ? Object.freeze(customer) : undefined,
      raw: Object.freeze({ ...raw }),
    });
  }

  public async fetchMetrics(): Promise<AdminMetricsSummary> {
    try {
      const res = await fetch(`${this.apiBase}/api/admin-metrics`, {
        headers: this.getAuthHeaders(),
      });
      if (!res.ok) {
        throw new Error(`Admin metrics endpoint returned HTTP ${res.status}`);
      }
      const data = await res.json();
      const recentRaw = Array.isArray(data.recentPurchases) ? data.recentPurchases : [];

      const totalRev = typeof data.totalRevenue === "number" ? data.totalRevenue : 0;
      const totalRevenue = tryAsCurrencyAmount(totalRev) || asCurrencyAmount(0);

      return Object.freeze({
        totalUsers: Number(data.totalUsers ?? 0),
        activeUsers: Number(data.activeUsers ?? 0),
        currentUsers: Number(data.currentUsers ?? 0),
        paidPlanUsers: Number(data.paidPlanUsers ?? 0),
        totalPurchases: Number(data.totalPurchases ?? 0),
        totalRevenue,
        totalPlans: Number(data.totalPlans ?? 0),
        totalEvents: Number(data.totalEvents ?? 0),
        planBreakdown: Object.freeze(data.planBreakdown || {}),
        recentPurchases: Object.freeze(
          recentRaw.map((p: Record<string, unknown>) => this.normalizePurchase(p))
        ),
        timestamp: String(data.timestamp || new Date().toISOString()),
      });
    } catch (err) {
      console.warn("[ApiAdminDataAdapter] fetchMetrics fallback triggered:", err);
      return Object.freeze({
        totalUsers: 0,
        activeUsers: 0,
        currentUsers: 0,
        paidPlanUsers: 0,
        totalPurchases: 0,
        totalRevenue: asCurrencyAmount(0),
        totalPlans: 0,
        totalEvents: 0,
        planBreakdown: Object.freeze({}),
        recentPurchases: Object.freeze([]),
        timestamp: new Date().toISOString(),
      });
    }
  }

  public async fetchUsers(options?: AdminQueryOptions): Promise<AdminUserRecord[]> {
    try {
      const limit = options?.limit ?? 50;
      const res = await fetch(`${this.apiBase}/api/admin-users?limit=${limit}`, {
        headers: this.getAuthHeaders(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rawUsers = Array.isArray(data.users) ? data.users : Array.isArray(data) ? data : [];
      return rawUsers.map((u: Record<string, unknown>) => this.normalizeUser(u));
    } catch (err) {
      console.warn("[ApiAdminDataAdapter] fetchUsers error:", err);
      return [];
    }
  }

  public async fetchPurchases(options?: AdminQueryOptions): Promise<AdminPurchaseRecord[]> {
    try {
      const limit = options?.limit ?? 50;
      const res = await fetch(`${this.apiBase}/api/admin-purchases?limit=${limit}`, {
        headers: this.getAuthHeaders(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rawPurchases = Array.isArray(data.purchases)
        ? data.purchases
        : Array.isArray(data)
        ? data
        : [];
      return rawPurchases.map((p: Record<string, unknown>) => this.normalizePurchase(p));
    } catch (err) {
      console.warn("[ApiAdminDataAdapter] fetchPurchases error:", err);
      return [];
    }
  }

  public async getUserById(userId: UserId | string): Promise<AdminUserRecord | null> {
    try {
      const res = await fetch(`${this.apiBase}/api/admin-users?id=${encodeURIComponent(userId)}`, {
        headers: this.getAuthHeaders(),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const rawUser = data.user || data;
      return rawUser ? this.normalizeUser(rawUser) : null;
    } catch (err) {
      console.warn(`[ApiAdminDataAdapter] getUserById failed for ${userId}:`, err);
      return null;
    }
  }

  public async getPurchaseById(purchaseId: string): Promise<AdminPurchaseRecord | null> {
    try {
      const res = await fetch(
        `${this.apiBase}/api/admin-purchases?id=${encodeURIComponent(purchaseId)}`,
        { headers: this.getAuthHeaders() }
      );
      if (!res.ok) return null;
      const data = await res.json();
      const rawPurchase = data.purchase || data;
      return rawPurchase ? this.normalizePurchase(rawPurchase) : null;
    } catch (err) {
      console.warn(`[ApiAdminDataAdapter] getPurchaseById failed for ${purchaseId}:`, err);
      return null;
    }
  }
}

// ----------------------------------------------------------------------------
// Adapter Factory
// ----------------------------------------------------------------------------

let defaultAdapterInstance: IAdminDataAdapter | null = null;

/**
 * Returns a configured or default singleton instance of IAdminDataAdapter.
 */
export function getAdminDataAdapter(options?: ApiAdminDataAdapterOptions): IAdminDataAdapter {
  if (options) {
    return new ApiAdminDataAdapter(options);
  }
  if (!defaultAdapterInstance) {
    defaultAdapterInstance = new ApiAdminDataAdapter();
  }
  return defaultAdapterInstance;
}
