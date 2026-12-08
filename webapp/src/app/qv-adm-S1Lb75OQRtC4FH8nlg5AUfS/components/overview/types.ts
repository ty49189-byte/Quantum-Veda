export type AdminTab =
  | "overview"
  | "users"
  | "plans"
  | "purchases"
  | "events"
  | "diagnostics";

export interface LivePurchase {
  id: string;
  orderId: string;
  paymentId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  planId?: string;
  eventId?: string;
  itemName: string;
  itemType: "plan" | "event" | string;
  amount?: number;
  financials?: {
    amountPaidInr?: number;
    amountPaidSubunits?: number;
    amountPaid?: number;
    currency?: string;
  };
  status: string;
  purchasedAt?: string;
  createdAt?: string;
  customer?: {
    name?: string;
    email?: string;
    contact?: string;
    phone?: string;
    userId?: string;
  };
  refundDetails?: Record<string, unknown>;
  failureDetails?: Record<string, unknown>;
  raw?: Record<string, any>;
  [key: string]: unknown;
}

export interface LiveMetrics {
  totalUsers: number;
  activeUsers: number;
  currentUsers: number;
  paidPlanUsers: number;
  totalPurchases: number;
  totalRevenue: number;
  totalPlans: number;
  totalEvents: number;
  planBreakdown: Record<string, number>;
  recentPurchases: LivePurchase[];
  timestamp?: string;
}

export interface LiveUser {
  id: string;
  uid: string;
  userId?: string;
  name: string;
  displayName?: string;
  email: string;
  phone: string;
  createdAt: string;
  lastLoginAt: string;
  isActive: boolean;
  isCurrent: boolean;
  hasPaidPlan: boolean;
  purchasedPlans: string[];
  registeredEvents: string[];
  raw?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface LivePlan {
  id: string;
  title: string;
  userId?: string;
  trackId?: string;
  description?: string;
  durationLabel?: string;
  durationMonths?: number;
  status?: string;
  featured?: boolean;
  kitIncluded?: boolean;
  features?: string[];
  pricing?: {
    earlyBirdPrice?: number;
    regularPrice?: number;
    earlyBirdLimit?: number;
    membersEnrolled?: number;
    totalCapacity?: number;
    currency?: string;
  };
  verifiedPurchases?: number;
  enrolledStudents?: number;
  membersEnrolled?: number;
  revenue?: number;
  availableSeats?: number;
  totalCapacity?: number;
  enrollments?: Array<{
    id?: string;
    userId?: string;
    userName?: string;
    userEmail?: string;
    enrolledAt?: string;
    orderId?: string;
    status?: string;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
}

export interface LiveEvent {
  id: string;
  title: string;
  userId?: string;
  date?: string;
  category?: string;
  isPublished?: boolean;
  registrationCount?: number;
  capacity?: number;
  [key: string]: unknown;
}

/**
 * Safely extracts purchase amount in INR from multiple schema variants
 */
export function extractPurchaseAmount(p: LivePurchase): number {
  if (p.financials?.amountPaidInr !== undefined && p.financials.amountPaidInr !== null) {
    return Number(p.financials.amountPaidInr);
  }
  if (p.financials?.amountPaidSubunits !== undefined && p.financials.amountPaidSubunits !== null) {
    return Number(p.financials.amountPaidSubunits) / 100;
  }
  if (p.financials?.amountPaid !== undefined && p.financials.amountPaid !== null) {
    return Number(p.financials.amountPaid);
  }
  if (p.amount !== undefined && p.amount !== null) {
    return p.amount > 10000 ? p.amount / 100 : p.amount;
  }
  return 0;
}
