"use client";

import React from "react";

export interface PortalMetricsHeaderProps {
  onCreateEvent: () => void;
  onSignOut: () => void;
  actionNotice: string | null;
  activeSection: "events" | "plans";
  onSectionChange: (section: "events" | "plans") => void;
}

export function PortalMetricsHeader({
  onCreateEvent,
  onSignOut,
  actionNotice,
  activeSection,
  onSectionChange,
}: PortalMetricsHeaderProps) {
  return (
    <>
      <header className="border-b border-white/10 bg-black/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-tight text-white font-mono">
              OPERATIONS PORTAL
            </h1>

            {/* Navigation Switcher Tabs */}
            <div className="flex items-center gap-2 border border-white/10 p-1 bg-black">
              <button
                type="button"
                onClick={() => onSectionChange("events")}
                className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  activeSection === "events"
                    ? "bg-white text-black"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Events
              </button>
              <button
                type="button"
                onClick={() => onSectionChange("plans")}
                className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  activeSection === "plans"
                    ? "bg-white text-black"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Plans & Memberships
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono">
            {activeSection === "events" && (
              <button
                type="button"
                onClick={onCreateEvent}
                className="px-5 py-2.5 bg-white text-black font-semibold text-xs uppercase tracking-wider hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors duration-200 rounded-none border border-transparent cursor-pointer"
              >
                Create Event
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2.5 border border-white/20 text-gray-300 font-semibold text-xs uppercase tracking-wider hover:border-white hover:text-white transition-colors duration-200 rounded-none cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Action Notification Toast */}
      {actionNotice && (
        <div className="fixed top-20 right-4 sm:right-8 z-50 bg-black border border-[var(--color-plasma-orange)] p-4 text-xs uppercase tracking-widest text-white shadow-2xl rounded-none font-mono">
          <span className="text-[var(--color-plasma-orange)] mr-2">Sync:</span>
          {actionNotice}
        </div>
      )}
    </>
  );
}
