/**
 * ============================================================================
 * Quantum Veda - Enterprise Checkout Strategy & Orchestration Bus
 * ============================================================================
 * Architectural Intent:
 * Refactors payment/registration routing into a Strategy + Factory architecture
 * coordinated by an event-driven PaymentOrchestrationBus.
 *
 * Implements:
 * 1. `ICheckoutStrategy` - Extensible abstraction contract for payment rails.
 * 2. `WhatsAppCheckoutStrategy` - Default, active production concierge channel.
 * 3. `RazorpayCheckoutStrategy` - Dormant strategy with runtime environment validation
 *    and pluggable hooks for automated/manual re-enablement.
 * 4. `PaymentOrchestrationBus` - Decoupled publish/subscribe bus for analytics, audit logs,
 *    and multi-system event notification.
 * 5. Full backwards compatibility with existing UI components (`useCheckout`, `executeCheckout`,
 *    `initiateCheckout`, `CheckoutPayload`, `CheckoutRequest`).
 */

import type { V3EventItem } from "@/lib/site-data";
import { auth, db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import type { User } from "firebase/auth";
import {
  OrderId,
  UserId,
  PhoneNumber,
  CheckoutResult,
  CheckoutResultFactory,
  asOrderId,
  tryAsOrderId,
} from "@/types/domain-primitives";
import { envConfig } from "@/config/env-config";

// ----------------------------------------------------------------------------
// Legacy Constants & Types (100% Backward Compatible)
// ----------------------------------------------------------------------------

export const WHATSAPP_PHONE_NUMBER = "919118908095";
export const WHATSAPP_BASE_URL = `https://wa.me/${WHATSAPP_PHONE_NUMBER}`;

export interface PlanCheckoutItem {
  planId: string;
  title: string;
  cost: number;
}

export type CheckoutItem = V3EventItem | PlanCheckoutItem;

export interface RazorpayResponse {
  razorpay_payment_id?: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
}

export interface RazorpayOptions {
  key?: string;
  amount?: number;
  currency?: string;
  name?: string;
  description?: string;
  order_id?: string;
  notes?: Record<string, string>;
  prefill?: Record<string, string>;
  theme?: { color: string };
  modal?: {
    confirm_close?: boolean;
    escape?: boolean;
    backdropclose?: boolean;
    ondismiss?: () => void;
  };
  retry?: { enabled: boolean; max_count: number };
  handler?: (response: RazorpayResponse) => void | Promise<void>;
}

export interface CheckoutSuccessPayload {
  orderId?: string;
  isWhatsApp?: boolean;
  metadata?: Record<string, unknown>;
}

export interface CheckoutContext {
  user?: User | null;
  userProfile?: Record<string, unknown> | null;
  purchasedPlans?: string[];
  hasActivePlan?: boolean;
  onSuccess?: (payload?: CheckoutSuccessPayload) => void;
  onError?: (error: Error) => void;
  onProcessingChange?: (isProcessing: boolean) => void;
}

export function isPlanCheckoutItem(item: CheckoutItem): item is PlanCheckoutItem {
  return "planId" in item;
}

// ----------------------------------------------------------------------------
// Strategy & Request Payload Definitions
// ----------------------------------------------------------------------------

export interface CheckoutPayload {
  item: CheckoutItem;
  context?: CheckoutContext;
  channel?: "whatsapp" | "razorpay" | string;
  userId?: UserId | string;
  userEmail?: string;
  userName?: string;
  userPhone?: PhoneNumber | string;
  notes?: Record<string, string>;
  options?: RazorpayOptions;
}

/**
 * Semantic alias for CheckoutPayload supporting enterprise architectural convention.
 */
export type CheckoutRequest = CheckoutPayload;

// ----------------------------------------------------------------------------
// Event-Driven Payment Orchestration Bus
// ----------------------------------------------------------------------------

export type PaymentEventType =
  | "checkout:initiated"
  | "checkout:strategy_selected"
  | "checkout:lock_acquired"
  | "checkout:lock_rejected"
  | "checkout:lock_released"
  | "checkout:free_registration_granted"
  | "checkout:redirected"
  | "checkout:modal_opened"
  | "checkout:completed"
  | "checkout:failed"
  | string;

export interface PaymentEvent<T = unknown> {
  readonly type: PaymentEventType;
  readonly payload: T;
  readonly timestamp: string;
}

export type PaymentEventHandler<T = unknown> = (event: PaymentEvent<T>) => void;

/**
 * Central event-driven bus for observing and orchestrating checkout lifecycles.
 */
export class PaymentOrchestrationBus {
  private readonly listeners = new Map<string, Set<PaymentEventHandler<any>>>();

  /**
   * Subscribes a handler to a specific payment event or wildcard ('*').
   * Returns an unsubscription teardown function.
   */
  public on<T = unknown>(eventType: PaymentEventType, handler: PaymentEventHandler<T>): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType)!.add(handler as PaymentEventHandler<any>);
    return () => this.off(eventType, handler);
  }

  /**
   * Unsubscribes a previously registered handler.
   */
  public off<T = unknown>(eventType: PaymentEventType, handler: PaymentEventHandler<T>): void {
    const handlers = this.listeners.get(eventType);
    if (handlers) {
      handlers.delete(handler as PaymentEventHandler<any>);
      if (handlers.size === 0) {
        this.listeners.delete(eventType);
      }
    }
  }

  /**
   * Dispatches a typed domain event to all registered listeners.
   */
  public dispatch<T = unknown>(eventType: PaymentEventType, payload: T): void {
    const event: PaymentEvent<T> = Object.freeze({
      type: eventType,
      payload,
      timestamp: new Date().toISOString(),
    });

    const specificHandlers = this.listeners.get(eventType);
    if (specificHandlers) {
      specificHandlers.forEach((handler) => {
        try {
          handler(event);
        } catch (busErr) {
          console.error(`[PaymentOrchestrationBus] Handler failure on "${eventType}":`, busErr);
        }
      });
    }

    const wildcardHandlers = this.listeners.get("*");
    if (wildcardHandlers) {
      wildcardHandlers.forEach((handler) => {
        try {
          handler(event);
        } catch (wildcardErr) {
          console.error(`[PaymentOrchestrationBus] Wildcard handler failure:`, wildcardErr);
        }
      });
    }
  }

  public clear(): void {
    this.listeners.clear();
  }
}

/**
 * Singleton instance of PaymentOrchestrationBus.
 */
export const paymentOrchestrationBus = new PaymentOrchestrationBus();

// ----------------------------------------------------------------------------
// Strategy Contract
// ----------------------------------------------------------------------------

export interface ICheckoutStrategy {
  readonly channelKey: "whatsapp" | "razorpay" | string;
  readonly displayName: string;
  isAvailable(): boolean;
  initiate(payload: CheckoutPayload): Promise<CheckoutResult>;
}

// ----------------------------------------------------------------------------
// Helper Routines (WhatsApp Message Builder & URLs)
// ----------------------------------------------------------------------------

/**
 * Builds customized pre-rendered WhatsApp message for checkout items
 */
export function buildWhatsAppMessage(
  item: CheckoutItem,
  user?: User | null,
  userProfile?: Record<string, unknown> | null
): string {
  const isPlan = isPlanCheckoutItem(item);

  // Student identity line if authenticated
  let studentLine = "";
  if (user) {
    const candidateName =
      user.displayName?.trim() ||
      (userProfile?.name as string)?.trim() ||
      (userProfile?.displayName as string)?.trim() ||
      "";
    const candidateEmail =
      user.email?.trim() ||
      (userProfile?.email as string)?.trim() ||
      "";

    if (candidateName && candidateEmail) {
      studentLine = `Student: ${candidateName} (${candidateEmail})`;
    } else if (candidateName) {
      studentLine = `Student: ${candidateName}`;
    } else if (candidateEmail) {
      studentLine = `Student: ${candidateEmail}`;
    } else if (user.uid) {
      studentLine = `Student: ${user.uid}`;
    }
  }

  if (isPlan) {
    const planName = item.title || "Membership Plan";
    const cost = item.cost;
    const lines = [
      "Hello Quantum Veda Team! 🚀",
      `I would like to enroll in the *${planName}* plan (₹${cost}).`,
    ];
    if (studentLine) {
      lines.push(studentLine);
    }
    lines.push("Please share the enrollment steps and onboarding access.");
    return lines.join("\n");
  } else {
    const event = item as V3EventItem;
    const eventName =
      event.publicMetadata?.title ||
      (event as unknown as { title?: string }).title ||
      "Event Registration";
    const eventDate = event.publicMetadata?.date || "TBA";
    const isFree = Boolean(
      event.pricing?.isFree ||
      event.pricing?.cost === 0 ||
      (typeof event.pricing?.cost === "string" && event.pricing?.cost === "0")
    );
    const costValue = event.pricing?.cost ?? 0;
    const costOrFree = isFree ? "Free" : `₹${costValue}`;

    const lines = [
      "Hello Quantum Veda Team! 🛰️",
      `I would like to register for the *${eventName}* event (Date: ${eventDate}, ${costOrFree}).`,
    ];
    if (studentLine) {
      lines.push(studentLine);
    }
    lines.push("Please share the registration link and session details.");
    return lines.join("\n");
  }
}

/**
 * Builds complete WhatsApp URL with encoded message
 */
export function buildWhatsAppUrl(
  item: CheckoutItem,
  user?: User | null,
  userProfile?: Record<string, unknown> | null
): string {
  const message = buildWhatsAppMessage(item, user, userProfile);
  return `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(message)}`;
}

// ----------------------------------------------------------------------------
// Concurrency Control (In-Flight Locks)
// ----------------------------------------------------------------------------

const inFlightCheckoutLocks = new Map<string, number>();
const CHECKOUT_LOCK_EXPIRY_MS = 30000;

export function getCheckoutLockKey(item: CheckoutItem, userId: string): string {
  const itemId = isPlanCheckoutItem(item) ? `plan:${item.planId}` : `event:${(item as V3EventItem).id}`;
  return `${userId}:${itemId}`;
}

export function releaseCheckoutLock(lockKey: string): void {
  inFlightCheckoutLocks.delete(lockKey);
}

export const _inFlightCheckoutLocks = inFlightCheckoutLocks;

// ----------------------------------------------------------------------------
// Entitlement & Backend Registration Helpers
// ----------------------------------------------------------------------------

export function loadRazorpayScript(): Promise<boolean> {
  return Promise.resolve(true);
}

export async function checkHasActivePlan(
  activeUser: User,
  explicitHasActivePlan?: boolean,
  userProfile?: Record<string, unknown> | null,
  purchasedPlans?: string[]
): Promise<boolean> {
  const userPlans = Array.isArray(userProfile?.purchasedPlans) ? userProfile.purchasedPlans : [];
  const plansFromProps = Array.isArray(purchasedPlans) ? purchasedPlans : [];
  let hasActivePlan = Boolean(explicitHasActivePlan) || userPlans.length > 0 || plansFromProps.length > 0;

  if (!hasActivePlan && activeUser) {
    try {
      const q = query(collection(db, "purchases"), where("userId", "==", activeUser.uid));
      const snap = await getDocs(q);
      const hasPlanInPurchases = snap.docs.some((d) => {
        const data = d.data();
        const status = (data.status || "").toLowerCase();
        const isPaid =
          status === "completed" ||
          status === "success" ||
          status === "captured" ||
          status === "paid" ||
          !status;
        return (
          isPaid &&
          (data.itemType === "plan" ||
            Boolean(data.planId) ||
            (data.itemName && data.itemName.toLowerCase().includes("mission vikram")))
        );
      });
      if (hasPlanInPurchases) {
        hasActivePlan = true;
      }
    } catch (checkErr) {
      console.warn("[checkout-service] Note querying purchases for plan entitlement:", checkErr);
    }
  }

  return hasActivePlan;
}

export async function processFreeOrPlanRegistration({
  item,
  activeUser,
}: {
  item: V3EventItem;
  activeUser: User;
  checkoutTitle?: string;
  hasActivePlan?: boolean;
}): Promise<void> {
  const backendUrl = envConfig.public.apiUrl || "https://api.quzar.in";
  const token = await activeUser.getIdToken().catch(() => "");

  const response = await fetch(`${backendUrl}/api/verify-payment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      isFree: true,
      eventId: item.id,
      userId: activeUser.uid,
      name: activeUser.displayName || "",
      email: activeUser.email || "",
      phone: activeUser.phoneNumber || "",
      customer: {
        name: activeUser.displayName || "",
        email: activeUser.email || "",
        contact: activeUser.phoneNumber || "",
        phone: activeUser.phoneNumber || "",
        userId: activeUser.uid,
      },
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || errorData.message || `Registration failed with status ${response.status}`
    );
  }

  await response.json().catch(() => ({}));
}

export async function createBackendOrder({
  item,
  activeUser,
  isPlan,
  token,
  userProfile,
}: {
  item: CheckoutItem;
  activeUser: User;
  isPlan: boolean;
  token: string;
  userProfile?: Record<string, unknown> | null;
}): Promise<{ id?: string; amount?: number; currency?: string; isFree?: boolean; error?: string } | null> {
  const backendUrl = envConfig.public.apiUrl || "https://api.quzar.in";
  try {
    const candidateName =
      activeUser.displayName?.trim() ||
      (userProfile?.name as string) ||
      (userProfile?.displayName as string) ||
      "";
    const candidateEmail =
      activeUser.email?.trim() || (userProfile?.email as string) || "";
    const candidatePhone =
      activeUser.phoneNumber?.trim() ||
      (userProfile?.phone as string) ||
      (userProfile?.contact as string) ||
      "";

    const payload = isPlan
      ? {
          planId: (item as PlanCheckoutItem).planId,
          userId: activeUser.uid,
          amount: (item as PlanCheckoutItem).cost,
          name: candidateName,
          email: candidateEmail,
          phone: candidatePhone,
          customer: {
            name: candidateName,
            email: candidateEmail,
            contact: candidatePhone,
            phone: candidatePhone,
            userId: activeUser.uid,
          },
        }
      : {
          eventId: (item as V3EventItem).id,
          userId: activeUser.uid,
          name: candidateName,
          email: candidateEmail,
          phone: candidatePhone,
          customer: {
            name: candidateName,
            email: candidateEmail,
            contact: candidatePhone,
            phone: candidatePhone,
            userId: activeUser.uid,
          },
        };

    const orderRes = await fetch(`${backendUrl}/api/create-order`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    const data = await orderRes.json().catch(() => ({}));
    if (orderRes.ok) {
      return data;
    } else {
      console.warn(`[checkout-service] Backend create-order returned ${orderRes.status}:`, data);
      if (data?.error) {
        throw new Error(data.error);
      }
    }
  } catch (netErr: unknown) {
    if (netErr instanceof Error && !netErr.message.includes("fetch")) {
      throw netErr;
    }
    console.warn("[checkout-service] Backend create-order network note:", netErr);
  }
  return null;
}

// ----------------------------------------------------------------------------
// Strategy Implementations
// ----------------------------------------------------------------------------

/**
 * WhatsAppCheckoutStrategy:
 * Default active checkout strategy routing inquiries directly to +91 91189 08095.
 */
export class WhatsAppCheckoutStrategy implements ICheckoutStrategy {
  public readonly channelKey = "whatsapp" as const;
  public readonly displayName = "WhatsApp Direct Concierge";

  public isAvailable(): boolean {
    return true;
  }

  public async initiate(payload: CheckoutPayload): Promise<CheckoutResult> {
    const item = payload.item;
    const context = payload.context || {};
    const activeUser = context.user || auth?.currentUser || null;
    const isPlan = isPlanCheckoutItem(item);

    // Free / unlocked entitlement bypass
    if (!isPlan && activeUser) {
      const isEventFree = Boolean(
        (item as V3EventItem).pricing?.isFree || (item as V3EventItem).pricing?.cost === 0
      );
      const hasActivePlan = await checkHasActivePlan(
        activeUser,
        context.hasActivePlan,
        context.userProfile,
        context.purchasedPlans
      );

      if (isEventFree || hasActivePlan) {
        const eventTitle =
          (item as V3EventItem).publicMetadata?.title ||
          (item as unknown as { title?: string }).title ||
          "Event Registration";

        await processFreeOrPlanRegistration({
          item: item as V3EventItem,
          activeUser,
          checkoutTitle: `Registration for ${eventTitle}`,
          hasActivePlan,
        });

        const freeOrderId = asOrderId(`free_${Date.now()}`);
        paymentOrchestrationBus.dispatch("checkout:free_registration_granted", {
          orderId: freeOrderId,
          eventId: (item as V3EventItem).id,
          userId: activeUser.uid,
        });

        return CheckoutResultFactory.redirect("", freeOrderId, {
          isExternal: false,
          metadata: { freePass: true, orderId: freeOrderId },
        });
      }
    }

    // Direct WhatsApp Concierge Link
    const whatsappUrl = buildWhatsAppUrl(item, activeUser, context.userProfile);
    const orderId = asOrderId(`wa_${Date.now()}`);

    if (typeof window !== "undefined") {
      if (typeof window.open === "function") {
        window.open(whatsappUrl, "_blank") || (window.location.href = whatsappUrl);
      } else {
        window.location.href = whatsappUrl;
      }
    }

    return CheckoutResultFactory.redirect(whatsappUrl, orderId, {
      isExternal: true,
      targetWindow: "_blank",
      metadata: { channel: "whatsapp", phone: WHATSAPP_PHONE_NUMBER },
    });
  }
}

/**
 * RazorpayCheckoutStrategy:
 * Dormant strategy with runtime environment validation and hooks for re-enablement.
 */
export class RazorpayCheckoutStrategy implements ICheckoutStrategy {
  public readonly channelKey = "razorpay" as const;
  public readonly displayName = "Razorpay Standard Checkout";

  public isAvailable(): boolean {
    const key = envConfig.public.razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    return Boolean(key && key.trim().length > 0);
  }

  public async initiate(payload: CheckoutPayload): Promise<CheckoutResult> {
    const activeKey = envConfig.public.razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

    if (!activeKey || !this.isAvailable()) {
      console.info(
        "[RazorpayCheckoutStrategy] Razorpay integration is currently dormant in this deployment environment. " +
        "To activate, configure NEXT_PUBLIC_RAZORPAY_KEY_ID and verify webhook endpoints. " +
        "Gracefully falling back to WhatsApp concierge or structured error outcome."
      );
      return CheckoutResultFactory.error(
        "GATEWAY_DORMANT",
        "Razorpay checkout is dormant in this deployment. Please route your registration via WhatsApp concierge.",
        { channel: "razorpay", isAvailable: false },
        true
      );
    }

    const context = payload.context || {};
    const activeUser = context.user || auth?.currentUser || null;

    if (!activeUser) {
      return CheckoutResultFactory.error(
        "AUTHENTICATION_REQUIRED",
        "User authentication is required before launching Razorpay payment gateway.",
        { channel: "razorpay" },
        false
      );
    }

    try {
      const isPlan = isPlanCheckoutItem(payload.item);
      const token = await activeUser.getIdToken().catch(() => "");
      const order = await createBackendOrder({
        item: payload.item,
        activeUser,
        isPlan,
        token,
        userProfile: context.userProfile,
      });

      if (!order?.id) {
        throw new Error(order?.error || "Failed to initialize backend Razorpay order");
      }

      const orderId = tryAsOrderId(order.id) || asOrderId(`order_${Date.now()}`);

      return CheckoutResultFactory.modal(orderId, "razorpay", {
        key: activeKey,
        amount: order.amount,
        currency: order.currency || "INR",
        order_id: order.id,
      });
    } catch (err: unknown) {
      return CheckoutResultFactory.error(
        "RAZORPAY_INITIATION_FAILED",
        err instanceof Error ? err.message : String(err),
        err,
        true
      );
    }
  }
}

// ----------------------------------------------------------------------------
// Strategy Registry & Factory
// ----------------------------------------------------------------------------

export const STRATEGY_REGISTRY = new Map<string, ICheckoutStrategy>([
  ["whatsapp", new WhatsAppCheckoutStrategy()],
  ["razorpay", new RazorpayCheckoutStrategy()],
]);

export function registerCheckoutStrategy(strategy: ICheckoutStrategy): void {
  STRATEGY_REGISTRY.set(strategy.channelKey, strategy);
}

export function getCheckoutStrategy(channel: string = "whatsapp"): ICheckoutStrategy {
  const strategy = STRATEGY_REGISTRY.get(channel);
  if (!strategy) {
    console.warn(`[checkout-service] Unregistered strategy "${channel}". Falling back to "whatsapp".`);
    return STRATEGY_REGISTRY.get("whatsapp")!;
  }
  return strategy;
}

// ----------------------------------------------------------------------------
// Unified Initiate Checkout & Execute Checkout Facades
// ----------------------------------------------------------------------------

/**
 * Unified entry point for executing checkout through the strategy pipeline.
 * Dispatches lifecycle events to PaymentOrchestrationBus.
 */
export async function initiateCheckout(
  payloadOrItem: CheckoutPayload | CheckoutItem,
  legacyContext?: CheckoutContext
): Promise<CheckoutResult> {
  const isDirectPayload =
    "item" in payloadOrItem && !("id" in payloadOrItem || "planId" in payloadOrItem);

  const payload: CheckoutPayload = isDirectPayload
    ? (payloadOrItem as CheckoutPayload)
    : {
        item: payloadOrItem as CheckoutItem,
        context: legacyContext,
      };

  const channel = payload.channel || "whatsapp";
  const strategy = getCheckoutStrategy(channel);

  paymentOrchestrationBus.dispatch("checkout:strategy_selected", {
    channel,
    displayName: strategy.displayName,
  });
  paymentOrchestrationBus.dispatch("checkout:initiated", {
    item: payload.item,
    channel,
  });

  try {
    const result = await strategy.initiate(payload);

    if (result.kind === "redirect") {
      paymentOrchestrationBus.dispatch("checkout:redirected", result);
    } else if (result.kind === "modal") {
      paymentOrchestrationBus.dispatch("checkout:modal_opened", result);
    } else if (result.kind === "error") {
      paymentOrchestrationBus.dispatch("checkout:failed", result);
    }

    return result;
  } catch (err: unknown) {
    const errorResult = CheckoutResultFactory.error(
      "CHECKOUT_EXECUTION_EXCEPTION",
      err instanceof Error ? err.message : String(err),
      err
    );
    paymentOrchestrationBus.dispatch("checkout:failed", errorResult);
    return errorResult;
  }
}

/**
 * Executes full checkout flow (Free fast-path OR Direct WhatsApp Redirection Pipeline)
 * Preserves 100% contract compatibility with UI components (`useCheckout`, `PurchaseButton`).
 */
export async function executeCheckout(
  item: CheckoutItem,
  context: CheckoutContext
): Promise<void> {
  const activeUser = context.user || auth?.currentUser || null;

  // Enforce concurrency lock / debounce per user + item to prevent duplicate checkout requests
  const lockUserId = activeUser?.uid || "guest";
  const checkoutLockKey = getCheckoutLockKey(item, lockUserId);
  const lockNow = Date.now();
  const existingLockTime = inFlightCheckoutLocks.get(checkoutLockKey);

  if (existingLockTime && lockNow - existingLockTime < CHECKOUT_LOCK_EXPIRY_MS) {
    paymentOrchestrationBus.dispatch("checkout:lock_rejected", { checkoutLockKey });
    console.warn(`[checkout-service] Checkout already in progress for ${checkoutLockKey}. Duplicate ignored.`);
    return;
  }

  inFlightCheckoutLocks.set(checkoutLockKey, lockNow);
  paymentOrchestrationBus.dispatch("checkout:lock_acquired", { checkoutLockKey });

  context.onProcessingChange?.(true);

  try {
    const result = await initiateCheckout({
      item,
      context,
      channel: "whatsapp",
    });

    releaseCheckoutLock(checkoutLockKey);
    paymentOrchestrationBus.dispatch("checkout:lock_released", { checkoutLockKey });
    context.onProcessingChange?.(false);

    if (result.kind === "redirect") {
      const isFree = Boolean(result.metadata?.freePass);
      context.onSuccess?.({
        orderId: result.orderId || (isFree ? `free_${Date.now()}` : `wa_${Date.now()}`),
        isWhatsApp: !isFree,
        metadata: result.metadata as Record<string, unknown>,
      });
      paymentOrchestrationBus.dispatch("checkout:completed", { result });
    } else if (result.kind === "modal") {
      // Modal opened; completion will be handled by modal event callbacks
      paymentOrchestrationBus.dispatch("checkout:completed", { result });
    } else if (result.kind === "error") {
      const err = new Error(result.message);
      context.onError?.(err);
      paymentOrchestrationBus.dispatch("checkout:failed", { error: result });
    }
  } catch (err: unknown) {
    releaseCheckoutLock(checkoutLockKey);
    paymentOrchestrationBus.dispatch("checkout:lock_released", { checkoutLockKey });
    console.error("Checkout flow error:", err);
    context.onProcessingChange?.(false);
    context.onError?.(err instanceof Error ? err : new Error(String(err)));
  }
}
