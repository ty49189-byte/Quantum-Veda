/**
 * Quantum Veda Admin Panel - Core TypeScript Type Definitions
 * Aerospace Deep-Tech & Vedic Philosophy Management System
 */

export type TabType = 'overview' | 'users' | 'plans' | 'purchases' | 'events' | 'diagnostics';

export interface UserProfile {
  id: string;
  uid: string;
  name: string;
  email: string;
  phone?: string;
  photoURL?: string;
  createdAt: string;
  lastLoginAt?: string;
  isActive: boolean;
  isCurrent: boolean;
  hasPaidPlan: boolean;
  purchasedPlans: string[];
  registeredEvents: string[];
}

export interface PurchaseRecord {
  id: string;
  orderId: string;
  paymentId?: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  itemName: string;
  itemType: 'plan' | 'event' | string;
  planId?: string;
  eventId?: string;
  trackId?: string;
  customer?: {
    email?: string;
    contact?: string;
    name?: string;
  };
  financials: {
    amountPaid: number;
    currency: string;
  };
  status: 'completed' | 'free' | 'failed' | 'refunded';
  purchasedAt: string;
  expiresAt?: string;
  notes?: Record<string, any>;
  raw?: any;
}

export interface PlanItem {
  id: string;
  title: string;
  description: string;
  durationMonths: number;
  durationLabel: string;
  status: string;
  trackId?: string;
  kitIncluded?: boolean;
  featured?: boolean;
  pricing: {
    earlyBirdPrice: number;
    regularPrice: number;
    earlyBirdLimit: number;
    membersEnrolled: number;
    totalCapacity: number;
    currency: string;
  };
  features: string[];
}

export interface EventItem {
  id: string;
  title: string;
  date: string;
  format: string;
  speaker: string;
  location: string;
  pricing: {
    cost: number;
    currency: string;
    isFree: boolean;
    capacity: number;
    seatsSold: number;
  };
  summary: string;
  cmsState?: any;
}

export interface MetricsData {
  totalUsers: number;
  activeUsers: number;
  currentUsers: number;
  paidPlanUsers: number;
  totalPurchases: number;
  totalRevenue: number;
  totalPlans: number;
  totalEvents: number;
  planBreakdown: Record<string, number>;
  recentPurchases: PurchaseRecord[];
}

export interface SystemStatus {
  isLive: boolean;
  lastUpdated: string;
  latencyMs?: number;
  version?: string;
}

export interface NavItemConfig {
  id: TabType;
  label: string;
  shortLabel?: string;
  badge?: number | string;
  badgeVariant?: 'cyan' | 'amber' | 'emerald' | 'slate';
}
