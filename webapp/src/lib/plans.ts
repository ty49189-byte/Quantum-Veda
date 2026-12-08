export interface DynamicPlan {
  id: "learners" | "innovators" | "builder_no_kit" | "builder_with_kit";
  trackId: "learners" | "innovators" | "builder";
  title: string;
  description: string;
  durationMonths: number;
  durationLabel: string;
  kitIncluded: boolean;
  featured: boolean;
  features: string[];
  pricing: {
    currency: "INR";
    earlyBirdPrice: number;
    regularPrice: number;
    earlyBirdLimit: number;
    membersEnrolled: number;
    totalCapacity?: number;
  };
  campaign: {
    isTimeLimited: boolean;
    flashSaleStartsAt: string | null;
    flashSaleExpiresAt: string | null;
  };
  status: "active" | "paused" | "sold_out";
}

export interface PlanEnrollment {
  id: string;
  orderId: string;
  userId: string;
  amount: number;
  currency?: string;
  enrolledAt: string;
  expiresAt: string;
  durationMonths: number;
  email?: string;
  phone?: string;
  studentName?: string;
}

export interface AdminPlanWithEnrollments extends DynamicPlan {
  enrollments?: PlanEnrollment[];
}

export const FALLBACK_PLANS: Record<string, DynamicPlan> = {
  learners: {
    id: "learners",
    trackId: "learners",
    title: "Learners Program",
    description: "Foundational satellite systems, orbital dynamics, and space communication.",
    durationMonths: 3,
    durationLabel: "3 Months",
    kitIncluded: false,
    featured: false,
    features: [
      "2 Webinars per month with aerospace engineers",
      "Regular quizzes, orbital mechanics assignments & polls",
      "Verified Certificate in Space Technology & Mission Engineering",
      "Foundational aerospace skill development curriculum",
      "Access to exclusive community research channels",
    ],
    pricing: {
      currency: "INR",
      earlyBirdPrice: 50,
      regularPrice: 99,
      earlyBirdLimit: 30,
      membersEnrolled: 1,
      totalCapacity: 150,
    },
    campaign: {
      isTimeLimited: false,
      flashSaleStartsAt: null,
      flashSaleExpiresAt: null,
    },
    status: "active",
  },
  innovators: {
    id: "innovators",
    trackId: "innovators",
    title: "Innovators Program",
    description: "Apply engineering practically on active satellite projects, simulation labs, and hackathons.",
    durationMonths: 6,
    durationLabel: "6 Months",
    kitIncluded: false,
    featured: true,
    features: [
      "All Learners Program benefits included",
      "Participate in active satellite projects (e.g. CubeSat, VAYUSAT)",
      "Letter of Recommendation (LOR) & Impact Certificate",
      "Monthly aerospace engineering competitions & simulation labs",
      "Direct technical mentorship and design reviews",
    ],
    pricing: {
      currency: "INR",
      earlyBirdPrice: 399,
      regularPrice: 599,
      earlyBirdLimit: 20,
      membersEnrolled: 1,
      totalCapacity: 100,
    },
    campaign: {
      isTimeLimited: false,
      flashSaleStartsAt: null,
      flashSaleExpiresAt: null,
    },
    status: "active",
  },
  builder_no_kit: {
    id: "builder_no_kit",
    trackId: "builder",
    title: "Builder Program (Digital Track)",
    description: "Full cohort internship and satellite engineering track without hardware shipping.",
    durationMonths: 12,
    durationLabel: "12 Months (1 Year)",
    kitIncluded: false,
    featured: false,
    features: [
      "All Innovators Program benefits included",
      "6-Month verified aerospace internship opportunity (min 4 months)",
      "Direct satellite payload engineering & telemetry development",
      "Exclusive closed-door engineering webinars with CTO & founders",
      "Priority consideration for hardware deployment cohort",
    ],
    pricing: {
      currency: "INR",
      earlyBirdPrice: 999,
      regularPrice: 1999,
      earlyBirdLimit: 10,
      membersEnrolled: 2,
      totalCapacity: 50,
    },
    campaign: {
      isTimeLimited: false,
      flashSaleStartsAt: null,
      flashSaleExpiresAt: null,
    },
    status: "active",
  },
  builder_with_kit: {
    id: "builder_with_kit",
    trackId: "builder",
    title: "Builder Program (With Hardware Kit)",
    description: "The complete hands-on satellite builder experience with shipped electronics and lab hardware.",
    durationMonths: 12,
    durationLabel: "12 Months (1 Year)",
    kitIncluded: true,
    featured: false,
    features: [
      "All Builder Program Digital benefits included",
      "Physical Quantum Veda Hardware Kit (electronics, sensors & goodies)",
      "Shipped directly to student location across India",
      "Hands-on payload integration lab sessions & assembly guides",
      "6-Month verified research internship opportunity",
    ],
    pricing: {
      currency: "INR",
      earlyBirdPrice: 1499,
      regularPrice: 2299,
      earlyBirdLimit: 10,
      membersEnrolled: 0,
      totalCapacity: 50,
    },
    campaign: {
      isTimeLimited: false,
      flashSaleStartsAt: null,
      flashSaleExpiresAt: null,
    },
    status: "active",
  },
};
