import { useState, useCallback } from "react";
import type { User } from "firebase/auth";
import {
  executeCheckout,
  CheckoutItem,
  PlanCheckoutItem,
  CheckoutSuccessPayload,
} from "@/services/checkout-service";

export type { CheckoutItem, PlanCheckoutItem, CheckoutSuccessPayload };

export interface CheckoutOptions {
  user: User | null;
  userProfile?: Record<string, unknown> | null;
  purchasedPlans?: string[];
  hasActivePlan?: boolean;
  onSuccess?: (payload?: CheckoutSuccessPayload) => void;
  onError?: (error: Error) => void;
}

export type CheckoutStatus = "idle" | "processing" | "failed" | "success";

export interface UseCheckoutReturn {
  status: CheckoutStatus;
  isProcessing: boolean;
  error: string | null;
  activeItem: CheckoutItem | null;
  handleCheckout: (item: CheckoutItem) => Promise<void>;
  retry: () => Promise<void>;
  reset: () => void;
}

/**
 * Facade hook for checkout orchestration delegating to pure headless CheckoutService.
 * Exposes a robust state machine ('idle' | 'processing' | 'failed' | 'success') with retry capability
 * while preserving 100% backward compatibility for callers expecting `isProcessing`.
 */
export function useCheckout({
  user,
  userProfile,
  purchasedPlans,
  hasActivePlan,
  onSuccess,
  onError,
}: CheckoutOptions): UseCheckoutReturn {
  const [status, setStatus] = useState<CheckoutStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [activeItem, setActiveItem] = useState<CheckoutItem | null>(null);

  const reset = useCallback(() => {
    setStatus("idle");
    setError(null);
  }, []);

  const handleCheckout = useCallback(
    async (item: CheckoutItem) => {
      if (status === "processing") return;

      setActiveItem(item);
      setStatus("processing");
      setError(null);

      let hadError = false;

      await executeCheckout(item, {
        user,
        userProfile,
        purchasedPlans,
        hasActivePlan,
        onSuccess: (payload) => {
          setStatus("success");
          setError(null);
          onSuccess?.(payload);
        },
        onError: (err) => {
          hadError = true;
          const msg = err.message || "Registration failed or cancelled. Please try again.";
          setError(msg);
          setStatus("failed");
          onError?.(err);
        },
        onProcessingChange: (processing) => {
          if (!processing) {
            // Revert to idle only if no failure or success occurred
            setStatus((prev) => (prev === "failed" || prev === "success" || hadError ? prev : "idle"));
          } else {
            setStatus("processing");
          }
        },
      });
    },
    [user, userProfile, purchasedPlans, hasActivePlan, status, onSuccess, onError]
  );

  const retry = useCallback(async () => {
    if (activeItem) {
      await handleCheckout(activeItem);
    }
  }, [activeItem, handleCheckout]);

  return {
    status,
    isProcessing: status === "processing",
    error,
    activeItem,
    handleCheckout,
    retry,
    reset,
  };
}
