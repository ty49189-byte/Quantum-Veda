"use client";

import { useSyncExternalStore } from "react";

export interface ConsentCategories {
  essential: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
}

export interface StoredConsentData {
  categories: ConsentCategories;
  timestamp: number;
  version: number;
}

export const CONSENT_STORAGE_KEY = "qv_consent_v1";
export const CONSENT_CHANGED_EVENT = "qv:consent-changed";
export const CONSENT_OPEN_MODAL_EVENT = "qv:open-consent-modal";
export const CONSENT_CLOSE_MODAL_EVENT = "qv:close-consent-modal";

export const DEFAULT_CONSENT: ConsentCategories = Object.freeze({
  essential: true,
  functional: false,
  analytics: false,
  marketing: false,
});

export interface ConsentSnapshot {
  consent: ConsentCategories;
  hasDecided: boolean;
  isHydrated: boolean;
}

const SERVER_SNAPSHOT: ConsentSnapshot = Object.freeze({
  consent: DEFAULT_CONSENT,
  hasDecided: false,
  isHydrated: false,
});

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Retrieve saved consent categories from localStorage.
 * Returns null if the user has not recorded a decision yet.
 */
export function getStoredConsent(): ConsentCategories | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      const cats = parsed.categories || parsed;
      if (
        typeof cats.essential !== "undefined" ||
        typeof cats.analytics !== "undefined" ||
        typeof cats.functional !== "undefined" ||
        typeof cats.marketing !== "undefined"
      ) {
        return {
          essential: true,
          functional: Boolean(cats.functional),
          analytics: Boolean(cats.analytics),
          marketing: Boolean(cats.marketing),
        };
      }
    }
  } catch (err) {
    console.error("[Consent] Failed to read stored consent:", err);
  }

  return null;
}

/**
 * Update Google Tag Manager / GA4 Consent Mode v2 if window.gtag exists.
 */
export function updateGtagConsent(consentState: ConsentCategories): void {
  if (typeof window === "undefined") return;

  const updatePayload = {
    analytics_storage: consentState.analytics ? "granted" : "denied",
    ad_storage: consentState.marketing ? "granted" : "denied",
    ad_user_data: consentState.marketing ? "granted" : "denied",
    ad_personalization: consentState.marketing ? "granted" : "denied",
    functionality_storage: consentState.functional ? "granted" : "denied",
    personalization_storage: consentState.functional ? "granted" : "denied",
    security_storage: "granted",
  };

  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", updatePayload);
  } else {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(["consent", "update", updatePayload]);
  }
}

// In-memory client cache to guarantee referential stability for useSyncExternalStore
let cachedSnapshot: ConsentSnapshot | null = null;
const listeners = new Set<() => void>();

function notifyConsentChanged(newCategories?: ConsentCategories) {
  const stored = newCategories ?? getStoredConsent();
  cachedSnapshot = {
    consent: stored ?? DEFAULT_CONSENT,
    hasDecided: stored !== null,
    isHydrated: true,
  };

  listeners.forEach((listener) => {
    try {
      listener();
    } catch (e) {
      console.error("[Consent] Listener notification error:", e);
    }
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(CONSENT_CHANGED_EVENT, { detail: cachedSnapshot.consent })
    );
  }
}

/**
 * Persist consent choices to localStorage, trigger GA4 consent update,
 * and dispatch change events to all subscribers.
 */
export function saveStoredConsent(
  categories: Partial<ConsentCategories>
): ConsentCategories {
  const finalCategories: ConsentCategories = {
    essential: true,
    functional: Boolean(categories.functional),
    analytics: Boolean(categories.analytics),
    marketing: Boolean(categories.marketing),
  };

  if (typeof window !== "undefined") {
    try {
      const payload: StoredConsentData = {
        categories: finalCategories,
        timestamp: Date.now(),
        version: 1,
      };
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.error("[Consent] Failed to write consent to localStorage:", err);
    }

    updateGtagConsent(finalCategories);
    notifyConsentChanged(finalCategories);
  }

  return finalCategories;
}

/**
 * Fast-path: accept all categories.
 */
export function acceptAllConsent(): ConsentCategories {
  return saveStoredConsent({
    essential: true,
    functional: true,
    analytics: true,
    marketing: true,
  });
}

/**
 * Fast-path: accept strictly essential cookies only.
 */
export function acceptEssentialOnly(): ConsentCategories {
  return saveStoredConsent({
    essential: true,
    functional: false,
    analytics: false,
    marketing: false,
  });
}

/**
 * Trigger global event to open the Granular Consent Modal.
 */
export function openConsentModal(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CONSENT_OPEN_MODAL_EVENT));
  }
}

/**
 * Trigger global event to close the Granular Consent Modal.
 */
export function closeConsentModal(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CONSENT_CLOSE_MODAL_EVENT));
  }
}

function getClientSnapshot(): ConsentSnapshot {
  if (typeof window === "undefined") {
    return SERVER_SNAPSHOT;
  }

  if (cachedSnapshot) {
    return cachedSnapshot;
  }

  const stored = getStoredConsent();
  cachedSnapshot = {
    consent: stored ?? DEFAULT_CONSENT,
    hasDecided: stored !== null,
    isHydrated: true,
  };
  return cachedSnapshot;
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_STORAGE_KEY) {
      notifyConsentChanged();
    }
  };

  const handleCustomEvent = () => {
    const stored = getStoredConsent();
    cachedSnapshot = {
      consent: stored ?? DEFAULT_CONSENT,
      hasDecided: stored !== null,
      isHydrated: true,
    };
    callback();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
    window.addEventListener(CONSENT_CHANGED_EVENT, handleCustomEvent);
  }

  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(CONSENT_CHANGED_EVENT, handleCustomEvent);
    }
  };
}

/**
 * SSR-safe React hook to consume and update consent state without hydration mismatches.
 */
export function useConsent() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    () => SERVER_SNAPSHOT
  );

  return {
    consent: snapshot.consent,
    hasDecided: snapshot.hasDecided,
    isHydrated: snapshot.isHydrated,
    saveConsent: saveStoredConsent,
    acceptAll: acceptAllConsent,
    acceptEssentialOnly: acceptEssentialOnly,
    openModal: openConsentModal,
    closeModal: closeConsentModal,
  };
}
