"use client";

import React from "react";
import { openConsentModal, useConsent } from "@/lib/consent";

interface CookieSettingsTriggerProps {
  className?: string;
  label?: string;
}

export function CookieSettingsTrigger({
  className = "",
  label = "Open Cookie Settings",
}: CookieSettingsTriggerProps) {
  const { isHydrated, consent, hasDecided } = useConsent();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={openConsentModal}
          className={
            className ||
            "px-5 py-3 text-xs font-mono uppercase tracking-widest bg-[var(--color-plasma-orange)] hover:bg-[var(--color-plasma-orange-hover)] text-black font-bold transition-colors cursor-pointer rounded-none inline-flex items-center gap-2"
          }
        >
          <span className="w-2 h-2 bg-black animate-pulse" />
          <span>{label}</span>
        </button>
      </div>

      {isHydrated && hasDecided && (
        <div className="text-[11px] font-mono text-gray-400 flex flex-wrap gap-x-4 gap-y-1 pt-1">
          <span>
            Status: <span className="text-white">Preferences Recorded</span>
          </span>
          <span>
            Analytics:{" "}
            <span
              className={
                consent.analytics ? "text-emerald-400" : "text-gray-500"
              }
            >
              {consent.analytics ? "Active" : "Disabled"}
            </span>
          </span>
          <span>
            Preferences:{" "}
            <span
              className={
                consent.functional ? "text-emerald-400" : "text-gray-500"
              }
            >
              {consent.functional ? "Active" : "Disabled"}
            </span>
          </span>
          <span>
            Marketing:{" "}
            <span
              className={
                consent.marketing ? "text-emerald-400" : "text-gray-500"
              }
            >
              {consent.marketing ? "Active" : "Disabled"}
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
