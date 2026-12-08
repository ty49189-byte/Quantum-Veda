"use client";

import React from "react";

export interface PurchaseConfirmationBannerProps {
  plan?: string;
  onDismiss: () => void;
}

export function PurchaseConfirmationBanner({
  plan = "Mission Vikram Membership",
  onDismiss,
}: PurchaseConfirmationBannerProps) {
  return (
    <div className="p-4 sm:p-5 bg-gradient-to-r from-orange-500/20 via-orange-500/10 to-transparent border border-orange-500/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-orange-400 font-bold">
          Enrollment Confirmed
        </div>
        <p className="text-xs sm:text-sm text-gray-200">
          Payment verified! Your enrollment in{" "}
          <span className="text-white font-bold">{plan}</span> is active. Access your member benefits below.
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="px-4 py-2 border border-white/20 text-xs text-gray-300 hover:text-white uppercase tracking-wider hover:bg-white/10 shrink-0 rounded-none cursor-pointer"
      >
        Dismiss
      </button>
    </div>
  );
}
