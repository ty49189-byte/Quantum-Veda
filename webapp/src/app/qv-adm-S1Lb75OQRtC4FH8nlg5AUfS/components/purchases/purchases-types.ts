// ============================================================================
// PURCHASES TABLE TYPES & CORE HELPERS
// Quantum Veda Admin Command Center
// ============================================================================

export interface PurchaseCustomer {
  name?: string;
  email?: string;
  contact?: string;
  phone?: string;
  userId?: string;
}

export interface PurchaseFinancials {
  amountPaidInr?: number;
  amountPaidSubunits?: number;
  amountPaid?: number;
  currency?: string;
}

export interface LivePurchase {
  id: string;
  orderId: string;
  paymentId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  planId?: string;
  rawPlanId?: string;
  eventId?: string;
  itemName: string;
  itemType: "plan" | "event" | string;
  amount?: number;
  financials?: PurchaseFinancials;
  status: string;
  purchasedAt?: string;
  createdAt?: string;
  customer?: PurchaseCustomer;
  refundDetails?: Record<string, unknown>;
  failureDetails?: Record<string, unknown>;
  raw?: Record<string, unknown>;
}

// Alias for LivePurchase matching the domain model
export type PurchaseRow = LivePurchase;

export type PurchaseStatusFilterTab = "all" | "completed" | "free" | "refunded" | "failed";

export type NormalizedStatus = "completed" | "free" | "refunded" | "failed";

export interface PurchasesTableProps {
  purchases: LivePurchase[];
  isLoading?: boolean;
  onInspectPurchase?: (purchase: LivePurchase) => void;
  onRefresh?: () => void;
}

export interface PurchasesColumnsOptions {
  copiedKey?: string | null;
  handleCopy?: (text: string, key: string) => void;
  onCopy?: (text: string, key: string) => void;
  handleInspect?: (purchase: LivePurchase) => void;
  onInspect?: (purchase: LivePurchase) => void;
  setGlobalFilter?: (filter: string) => void;
  onFilterUser?: (userId: string) => void;
}

export type PurchasesTableColumnOptions = PurchasesColumnsOptions;

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Calculates effective amount paid in INR / primary currency units.
 */
export function getPurchaseAmount(p: LivePurchase): number {
  if (typeof p.financials?.amountPaidInr === "number") return p.financials.amountPaidInr;
  if (typeof p.financials?.amountPaid === "number") return p.financials.amountPaid;
  if (typeof p.amount === "number") return p.amount / 100;
  return 0;
}

/**
 * Returns ISO currency code or defaults to INR.
 */
export function getPurchaseCurrency(p: LivePurchase): string {
  return p.financials?.currency || "INR";
}

/**
 * Determines normalized transaction status based on DB audit data.
 */
export function getNormalizedStatus(p: LivePurchase): NormalizedStatus {
  const s = (p.status || "").toLowerCase().trim();
  const payId = (p.paymentId || "").toLowerCase().trim();
  const amt = getPurchaseAmount(p);

  if (s === "refunded" || Boolean(p.refundDetails) || Boolean((p.raw as Record<string, unknown> | undefined)?.refundDetails)) {
    return "refunded";
  }
  if (s === "failed" || Boolean(p.failureDetails) || Boolean((p.raw as Record<string, unknown> | undefined)?.failureDetails)) {
    return "failed";
  }
  if (payId === "free" || payId === "plan_unlocked" || amt === 0) {
    return "free";
  }
  if (s === "completed" || s === "success" || s === "paid" || s === "captured" || (!s && payId)) {
    return "completed";
  }
  return "completed";
}

/**
 * Formats ISO timestamp string into split date and time.
 */
export function formatDateTime(val?: string | null): { date: string; time: string } {
  if (!val) return { date: "—", time: "" };
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return { date: String(val), time: "" };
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
    return {
      date: `${get("year")}-${get("month")}-${get("day")}`,
      time: `${get("hour")}:${get("minute")} IST`,
    };
  } catch {
    return { date: String(val), time: "" };
  }
}
