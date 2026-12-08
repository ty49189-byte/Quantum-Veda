"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { collection, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useCheckout, PlanCheckoutItem } from "@/hooks/use-checkout";
import { useUserEntitlements } from "@/hooks/use-user-entitlements";
import { ScrollReveal } from "@/components/primitives/scroll-reveal";
import { StudentReviews } from "@/app/mission-vikram/components/student-reviews";
import { GoogleSignInModal } from "@/components/auth/google-sign-in-modal";
import { ModalShell } from "@/components/ui/modal-shell";
import { TierPricingGrid } from "./tier-pricing-grid";
import { PlanSelectPayload } from "./tier-plan-card";
import { FALLBACK_PLANS, DynamicPlan } from "@/lib/plans";

export function MissionVikramViewport() {
  const router = useRouter();
  const { user, userProfile, hasPlan, getTierStatus, highestActiveTier } = useUserEntitlements();
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanCheckoutItem | null>(null);
  const [processingPlanId, setProcessingPlanId] = useState<string | null>(null);
  const [confirmedPlan, setConfirmedPlan] = useState<string | null>(null);

  // Dynamic Plans State (defaults to FALLBACK_PLANS, synced real-time via Firestore)
  const [plansMap, setPlansMap] = useState<Record<string, DynamicPlan>>(FALLBACK_PLANS);

  useEffect(() => {
    if (!db) return;
    try {
      const unsubscribe = onSnapshot(collection(db, "plans"), (snapshot) => {
        if (!snapshot.empty) {
          const updated: Record<string, DynamicPlan> = { ...FALLBACK_PLANS };
          snapshot.docs.forEach((doc) => {
            const data = doc.data();
            const fallback = FALLBACK_PLANS[doc.id];
            if (fallback) {
              updated[doc.id] = {
                ...fallback,
                ...data,
                id: doc.id as any,
                pricing: {
                  ...fallback.pricing,
                  ...(data.pricing || {}),
                },
                campaign: {
                  ...fallback.campaign,
                  ...(data.campaign || {}),
                },
              };
            }
          });
          setPlansMap(updated);
        }
      });
      return () => unsubscribe();
    } catch (err) {
      console.warn("[mission-viewport] Live plans subscription note:", err);
    }
  }, []);

  const plansList = Object.values(plansMap);

  const {
    handleCheckout,
    status: checkoutStatus,
    error: checkoutError,
  } = useCheckout({
    user,
    userProfile,
    onSuccess: () => {
      const planName = selectedPlan?.title || "Membership Plan";
      setConfirmedPlan(planName);
      setProcessingPlanId(null);
    },
    onError: (err) => {
      setProcessingPlanId(null);
      console.warn("[mission-viewport] Checkout error captured:", err.message);
    },
  });

  const handleSelectPlan = async (payload: PlanSelectPayload) => {
    const planItem: PlanCheckoutItem = {
      planId: payload.planId,
      title: payload.title,
      cost: payload.cost,
    };
    setSelectedPlan(planItem);
    setProcessingPlanId(payload.planId);
    await handleCheckout(planItem);
  };

  return (
    <>
      {/* Schema.org Course Structured Data with Authoritative CTO Pricing */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Course",
            name: "Mission Vikram",
            description:
              "Mission Vikram: Experiential aerospace curriculum connecting students with aerospace missions, Cubesat payloads, and 6-month research internships.",
            provider: {
              "@type": "Organization",
              name: "The Quantum Veda",
              sameAs: "https://quantumveda.in",
            },
            offers: [
              {
                "@type": "Offer",
                category: "Learners Track (3 Months)",
                price: "50.00",
                priceCurrency: "INR",
                name: "Mission Vikram: Learners Program (Early-Bird)",
              },
              {
                "@type": "Offer",
                category: "Innovators Track (6 Months)",
                price: "399.00",
                priceCurrency: "INR",
                name: "Mission Vikram: Innovators Program (Early-Bird)",
              },
              {
                "@type": "Offer",
                category: "Builder Program Digital (12 Months)",
                price: "999.00",
                priceCurrency: "INR",
                name: "Mission Vikram: Builder Program (Digital Track)",
              },
              {
                "@type": "Offer",
                category: "Builder Program With Hardware Kit (12 Months)",
                price: "1499.00",
                priceCurrency: "INR",
                name: "Mission Vikram: Builder Program (With Hardware Kit)",
              },
            ],
          }),
        }}
      />

      <div className="relative z-10 space-y-24">
        {/* Mission Manifesto */}
        <section className="relative px-6 max-w-5xl mx-auto text-center space-y-6">
          <ScrollReveal>
            <h2 className="text-3xl md:text-5xl font-bold uppercase tracking-tight text-white font-mono">
              Mission Vikram
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto text-sm md:text-base leading-relaxed font-mono">
              A comprehensive hands-on program designed to bridge the gap between academic theory and real-world space engineering.
            </p>
          </ScrollReveal>
        </section>

        {/* 3-Tier Enrollment Matrix with Live Telemetry */}
        <section id="pricing" className="px-6 scroll-mt-24">
          <div className="text-center space-y-3 mb-16">
            <h2 className="text-2xl md:text-4xl font-bold uppercase tracking-wider text-white font-mono">
              Select Your Track
            </h2>
            <p className="text-xs md:text-sm text-gray-400 uppercase tracking-widest font-mono">
              Limited early-bird registration tracks for students and aerospace builders
            </p>
          </div>

          <TierPricingGrid
            plans={plansList}
            hasPlan={hasPlan}
            getTierStatus={getTierStatus}
            highestActiveTier={highestActiveTier}
            processingPlanId={processingPlanId}
            checkoutStatus={checkoutStatus}
            checkoutError={checkoutError}
            onSelectPlan={handleSelectPlan}
            onRetryPlan={handleSelectPlan}
          />
        </section>

        {/* Student Testimonials */}
        <section className="px-6 max-w-7xl mx-auto">
          <StudentReviews />
        </section>

        {/* Physical Builder Kit Spec Sheet */}
        <section className="px-6 max-w-5xl mx-auto">
          <div className="border border-white/10 bg-white/[0.02] p-8 md:p-12 relative overflow-hidden font-mono">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <span className="text-[10px] text-orange-400 uppercase tracking-widest font-bold">
                  Builder Program Exclusive
                </span>
                <h3 className="text-2xl md:text-3xl font-bold uppercase tracking-tight text-white">
                  Quantum Veda Hardware Kit
                </h3>
                <p className="text-xs md:text-sm text-gray-400 leading-relaxed">
                  Shipped directly to builders enrolled in the hardware tier. Includes custom PCBs, sensors, and telemetry modules for active payload design experiments.
                </p>
                <ul className="space-y-2 text-xs text-gray-300 pt-2">
                  <li className="flex items-center gap-2">
                    <span className="text-orange-500 font-bold">&bull;</span>
                    <span>CubeSat Development Board &amp; Transceiver</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-orange-500 font-bold">&bull;</span>
                    <span>IMU &amp; Environmental Sensor Suite</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-orange-500 font-bold">&bull;</span>
                    <span>Official Quantum Veda Badge &amp; Member ID</span>
                  </li>
                </ul>
              </div>
              <div className="relative aspect-square w-full max-w-md mx-auto border border-white/15 overflow-hidden bg-black/50 shadow-2xl group">
                <Image
                  src="/images/electronics-kit.png"
                  alt="Mission Vikram Builder's Kit - The Quantum Veda"
                  fill
                  sizes="(max-width: 768px) 100vw, 500px"
                  className="object-contain transition-transform duration-300 group-hover:scale-105"
                  priority
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Shared Google Sign-In Modal */}
      <GoogleSignInModal
        isOpen={showSignInModal}
        onClose={() => setShowSignInModal(false)}
        onSuccess={() => {
          if (selectedPlan) {
            setProcessingPlanId(selectedPlan.planId);
            handleCheckout(selectedPlan);
          } else {
            router.push("/dashboard");
          }
        }}
        title="Sign In to Enroll"
        description={
          selectedPlan
            ? `Sign in to complete your enrollment in ${selectedPlan.title} (₹${selectedPlan.cost}) and access your member benefits.`
            : "Sign in to enroll in Mission Vikram and access your dashboard."
        }
      />

      {/* WhatsApp Dispatch Notice Modal */}
      <ModalShell
        isOpen={Boolean(confirmedPlan)}
        onClose={() => setConfirmedPlan(null)}
        maxWidthClass="max-w-md"
        ariaLabel="WhatsApp Admissions Connected"
        showCloseButton={true}
      >
        <div className="relative z-10 flex flex-col items-center text-center p-8 space-y-5 font-mono">
          <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/40 rounded-full flex items-center justify-center text-emerald-400">
            <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.97.58 3.84 1.63 5.44L2.07 22l4.82-1.63a9.88 9.88 0 0 0 5.15 1.45c5.46 0 9.91-4.45 9.91-9.91 0-5.46-4.45-9.91-9.91-9.91zm0 18.06c-1.64 0-3.18-.46-4.52-1.28l-.32-.2-3.13 1.06 1.07-3.05-.21-.34a7.99 7.99 0 0 1-1.24-4.34c0-4.46 3.63-8.09 8.09-8.09s8.09 3.63 8.09 8.09-3.63 8.09-8.09 8.09z" />
            </svg>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold uppercase text-white tracking-wide">
            Admissions Connected
          </h3>
          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
            WhatsApp opened with your customized message for <span className="text-white font-semibold">{confirmedPlan}</span>. Our admissions team will share your onboarding steps and access.
          </p>
          <button
            type="button"
            onClick={() => setConfirmedPlan(null)}
            className="px-6 py-2.5 bg-emerald-500 text-black font-bold uppercase tracking-widest text-xs hover:bg-emerald-400 transition-colors rounded-none cursor-pointer"
          >
            [ CLOSE NOTICE ]
          </button>
        </div>
      </ModalShell>
    </>
  );
}
