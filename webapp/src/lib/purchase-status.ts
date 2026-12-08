import { V3EventItem } from "./site-data";
import { isEventConcluded } from "./validation/event-validation";
import type { CheckoutStatus } from "@/hooks/use-checkout";

export type PurchaseStatus =
  | "idle"
  | "processing"
  | "failed"
  | "registered"
  | "sold-out"
  | "concluded";

export interface EventPurchaseStatusContext {
  isRegistered: boolean;
  isUnlocked?: boolean;
  checkoutStatus?: CheckoutStatus;
  isActiveItem?: boolean;
  now?: number;
}

/**
 * Pure evaluation function mapping event data, user entitlement, and checkout state machine
 * into a single unified PurchaseStatus token.
 */
export function getEventPurchaseStatus(
  event: V3EventItem,
  ctx: EventPurchaseStatusContext
): PurchaseStatus {
  if (ctx.isActiveItem && ctx.checkoutStatus === "processing") {
    return "processing";
  }
  if (ctx.isActiveItem && ctx.checkoutStatus === "failed") {
    return "failed";
  }
  if (ctx.isRegistered) {
    return "registered";
  }
  const isSoldOut =
    event.pricing?.showSoldOut !== false &&
    (event.pricing?.capacity ?? 0) > 0 &&
    (event.pricing?.seatsSold ?? 0) >= (event.pricing?.capacity ?? 0);
  if (isSoldOut) {
    return "sold-out";
  }
  if (isEventConcluded(event, ctx.now || Date.now())) {
    return "concluded";
  }
  return "idle";
}

/**
 * Pure evaluation function mapping plan data and enrollment into a single unified PurchaseStatus token.
 */
export function getPlanPurchaseStatus(
  planId: string,
  isEnrolled: boolean,
  checkoutStatus?: CheckoutStatus,
  isActivePlan?: boolean
): PurchaseStatus {
  if (isActivePlan && checkoutStatus === "processing") {
    return "processing";
  }
  if (isActivePlan && checkoutStatus === "failed") {
    return "failed";
  }
  if (isEnrolled) {
    return "registered";
  }
  return "idle";
}
