/**
 * ============================================================================
 * Quantum Veda - Domain Primitives & Nominal Typing Foundation
 * ============================================================================
 * Architectural Intent:
 * Provides compile-time nominal (branded) type safety for core business identifiers.
 * Prevents accidental string/number cross-assignment between disparate domain models
 * (e.g., passing a UserId where an OrderId is required).
 *
 * Designed to enforce domain invariants across services, repositories, and UI adapters.
 */

// Brand declaration symbol for nominal typing
declare const __brand: unique symbol;

/**
 * Utility type to create nominal (branded) types from base primitives.
 */
export type Branded<T, B extends string> = T & { readonly [__brand]: B };

// ----------------------------------------------------------------------------
// Domain Identifiers (Nominal Brands)
// ----------------------------------------------------------------------------

/**
 * Unique identifier representing an order transaction.
 * Pattern: "wa_<timestamp>" | "order_<id>" | "free_<timestamp>" | UUID
 */
export type OrderId = Branded<string, "OrderId">;

/**
 * Unique identifier representing a registered student or user in the identity realm.
 * Pattern: Firebase Auth UID or system user UUID.
 */
export type UserId = Branded<string, "UserId">;

/**
 * Unique identifier representing a masterclass, seminar, or workshop event.
 */
export type EventId = Branded<string, "EventId">;

/**
 * Unique identifier representing a tiered curriculum enrollment plan.
 */
export type PlanId = Branded<string, "PlanId">;

/**
 * E.164 formatted or sanitized numerical international phone identifier.
 * Pattern: Canonicalized digit sequence optionally prefixed by '+'.
 */
export type PhoneNumber = Branded<string, "PhoneNumber">;

/**
 * Monetary value denominated in standard currency units (e.g. INR rupees or subunit paise).
 * Guaranteed to be a finite, non-negative floating or integer number.
 */
export type CurrencyAmount = Branded<number, "CurrencyAmount">;

// ----------------------------------------------------------------------------
// Constructors & Assertion Validators (Type Casters)
// ----------------------------------------------------------------------------

/**
 * Validates and casts an untyped string into an OrderId.
 * Throws TypeError if the identifier fails minimum domain constraints.
 */
export function asOrderId(val: string): OrderId {
  if (!val || typeof val !== "string" || !val.trim()) {
    throw new TypeError(
      `[DomainPrimitive] Invalid OrderId: "${val}". Must be a non-empty string.`
    );
  }
  return val.trim() as OrderId;
}

/**
 * Safe caster that returns null instead of throwing on invalid OrderId.
 */
export function tryAsOrderId(val: unknown): OrderId | null {
  if (typeof val === "string" && val.trim().length > 0) {
    return val.trim() as OrderId;
  }
  return null;
}

/**
 * Validates and casts an untyped string into a UserId.
 */
export function asUserId(val: string): UserId {
  if (!val || typeof val !== "string" || !val.trim()) {
    throw new TypeError(
      `[DomainPrimitive] Invalid UserId: "${val}". Must be a non-empty string.`
    );
  }
  return val.trim() as UserId;
}

/**
 * Safe caster that returns null instead of throwing on invalid UserId.
 */
export function tryAsUserId(val: unknown): UserId | null {
  if (typeof val === "string" && val.trim().length > 0) {
    return val.trim() as UserId;
  }
  return null;
}

/**
 * Validates and casts an untyped string into an EventId.
 */
export function asEventId(val: string): EventId {
  if (!val || typeof val !== "string" || !val.trim()) {
    throw new TypeError(
      `[DomainPrimitive] Invalid EventId: "${val}". Must be a non-empty string.`
    );
  }
  return val.trim() as EventId;
}

/**
 * Safe caster that returns null instead of throwing on invalid EventId.
 */
export function tryAsEventId(val: unknown): EventId | null {
  if (typeof val === "string" && val.trim().length > 0) {
    return val.trim() as EventId;
  }
  return null;
}

/**
 * Validates and casts an untyped string into a PlanId.
 */
export function asPlanId(val: string): PlanId {
  if (!val || typeof val !== "string" || !val.trim()) {
    throw new TypeError(
      `[DomainPrimitive] Invalid PlanId: "${val}". Must be a non-empty string.`
    );
  }
  return val.trim() as PlanId;
}

/**
 * Safe caster that returns null instead of throwing on invalid PlanId.
 */
export function tryAsPlanId(val: unknown): PlanId | null {
  if (typeof val === "string" && val.trim().length > 0) {
    return val.trim() as PlanId;
  }
  return null;
}

/**
 * Validates and canonicalizes an input string into a PhoneNumber.
 * Normalizes by removing non-digit characters (preserving optional leading '+').
 */
export function asPhoneNumber(val: string): PhoneNumber {
  if (!val || typeof val !== "string") {
    throw new TypeError(
      `[DomainPrimitive] Invalid PhoneNumber: "${val}". Must be a string.`
    );
  }
  const hasPlus = val.trim().startsWith("+");
  const digitsOnly = val.replace(/\D/g, "");
  if (digitsOnly.length < 7) {
    throw new TypeError(
      `[DomainPrimitive] Invalid PhoneNumber: "${val}". Must contain at least 7 digits.`
    );
  }
  const normalized = hasPlus ? `+${digitsOnly}` : digitsOnly;
  return normalized as PhoneNumber;
}

/**
 * Safe caster that returns null instead of throwing on invalid PhoneNumber.
 */
export function tryAsPhoneNumber(val: unknown): PhoneNumber | null {
  if (typeof val !== "string") return null;
  try {
    return asPhoneNumber(val);
  } catch {
    return null;
  }
}

/**
 * Validates and casts an untyped number into a non-negative CurrencyAmount.
 */
export function asCurrencyAmount(val: number): CurrencyAmount {
  if (
    typeof val !== "number" ||
    Number.isNaN(val) ||
    !Number.isFinite(val) ||
    val < 0
  ) {
    throw new TypeError(
      `[DomainPrimitive] Invalid CurrencyAmount: "${val}". Must be a non-negative finite number.`
    );
  }
  return val as CurrencyAmount;
}

/**
 * Safe caster that returns null instead of throwing on invalid CurrencyAmount.
 */
export function tryAsCurrencyAmount(val: unknown): CurrencyAmount | null {
  if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
    return val as CurrencyAmount;
  }
  if (typeof val === "string") {
    const parsed = Number(val);
    if (!Number.isNaN(parsed) && Number.isFinite(parsed) && parsed >= 0) {
      return parsed as CurrencyAmount;
    }
  }
  return null;
}

// ----------------------------------------------------------------------------
// Type Predicates
// ----------------------------------------------------------------------------

export function isOrderId(val: unknown): val is OrderId {
  return typeof val === "string" && val.trim().length > 0;
}

export function isUserId(val: unknown): val is UserId {
  return typeof val === "string" && val.trim().length > 0;
}

export function isEventId(val: unknown): val is EventId {
  return typeof val === "string" && val.trim().length > 0;
}

export function isPlanId(val: unknown): val is PlanId {
  return typeof val === "string" && val.trim().length > 0;
}

export function isPhoneNumber(val: unknown): val is PhoneNumber {
  return tryAsPhoneNumber(val) !== null;
}

export function isCurrencyAmount(val: unknown): val is CurrencyAmount {
  return tryAsCurrencyAmount(val) !== null;
}

// ----------------------------------------------------------------------------
// Checkout Result Discriminated Union
// ----------------------------------------------------------------------------

/**
 * Discriminated union capturing all deterministic outcomes of a checkout strategy execution.
 * Guarantees exhaustive type checking at every consumer call-site.
 */
export type CheckoutResult =
  | {
      readonly kind: "redirect";
      readonly url: string;
      readonly orderId?: OrderId;
      readonly isExternal: boolean;
      readonly targetWindow?: "_blank" | "_self";
      readonly metadata?: Readonly<Record<string, unknown>>;
    }
  | {
      readonly kind: "modal";
      readonly orderId: OrderId;
      readonly modalType: "razorpay" | "custom" | "confirmation";
      readonly options?: Readonly<Record<string, unknown>>;
      readonly metadata?: Readonly<Record<string, unknown>>;
    }
  | {
      readonly kind: "error";
      readonly code: string;
      readonly message: string;
      readonly recoverable: boolean;
      readonly cause?: unknown;
    };

/**
 * Convenient factory constructors for CheckoutResult variants.
 */
export const CheckoutResultFactory = {
  redirect(
    url: string,
    orderId?: OrderId,
    options?: {
      isExternal?: boolean;
      targetWindow?: "_blank" | "_self";
      metadata?: Record<string, unknown>;
    }
  ): CheckoutResult {
    return {
      kind: "redirect",
      url,
      orderId,
      isExternal: options?.isExternal ?? true,
      targetWindow: options?.targetWindow ?? "_blank",
      metadata: options?.metadata ? Object.freeze({ ...options.metadata }) : undefined,
    };
  },

  modal(
    orderId: OrderId,
    modalType: "razorpay" | "custom" | "confirmation" = "razorpay",
    options?: Record<string, unknown>,
    metadata?: Record<string, unknown>
  ): CheckoutResult {
    return {
      kind: "modal",
      orderId,
      modalType,
      options: options ? Object.freeze({ ...options }) : undefined,
      metadata: metadata ? Object.freeze({ ...metadata }) : undefined,
    };
  },

  error(
    code: string,
    message: string,
    cause?: unknown,
    recoverable: boolean = false
  ): CheckoutResult {
    return {
      kind: "error",
      code,
      message,
      recoverable,
      cause,
    };
  },
};
