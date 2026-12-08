"use client";

import React, { useEffect } from "react";
import Script from "next/script";
import { useConsent } from "@/lib/consent";

const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-QUANTUMVEDA";

export function GoogleAnalytics() {
  const { consent, isHydrated } = useConsent();

  // Initialize consent defaults and maintain disable flags
  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Initialize dataLayer and gtag stub if not present
    window.dataLayer = window.dataLayer || [];
    if (!window.gtag) {
      window.gtag = function () {
        window.dataLayer?.push(arguments);
      };
    }

    // 2. Set strict baseline default consent before any tracking occurs
    window.gtag("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });

    // 3. Keep window ga-disable flag synchronized with consent state
    const isAnalyticsAllowed = Boolean(isHydrated && consent.analytics);
    const disableKey = `ga-disable-${GA_MEASUREMENT_ID}` as const;
    (window as unknown as Record<string, boolean>)[disableKey] =
      !isAnalyticsAllowed;

    // 4. Issue consent update if hydrated
    if (isHydrated && window.gtag) {
      window.gtag("consent", "update", {
        analytics_storage: consent.analytics ? "granted" : "denied",
        ad_storage: consent.marketing ? "granted" : "denied",
      });
    }
  }, [consent.analytics, consent.marketing, isHydrated]);

  // If not hydrated yet or analytics consent is denied, do NOT inject GA scripts
  if (!isHydrated || !consent.analytics) {
    return null;
  }

  return (
    <>
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
      />
      <Script
        id="google-analytics-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}', {
              page_path: window.location.pathname,
              anonymize_ip: true
            });
          `,
        }}
      />
    </>
  );
}
