"use client";

import React from "react";

interface AdminInitLoaderProps {
  /** Optional telemetry status message */
  statusText?: string;
  /** Active system calibration stage code */
  stageCode?: string;
  /** Optional deterministic progress percentage */
  progressPercent?: number;
}

const STAGES = [
  { code: "01", label: "Authenticating administrator session" },
  { code: "02", label: "Connecting to database" },
  { code: "03", label: "Loading system records" },
  { code: "04", label: "Ready" },
];

/**
 * Directive 05 & Directive 34: Thematic 45° CNC Diamond Reticle Monolith Loader.
 * Pure Tactile Brutalism:
 * - #000000 pure canvas
 * - 0px border-radius (strictly zero rounded corners)
 * - Plasma Orange #FF3B1F accents
 * - 45° CNC diamond reticle geometry
 * - Zero Cumulative Layout Shift (CLS = 0)
 * - Strictly NO artificial setTimeout delays
 */
export function AdminInitLoader({
  statusText = "Synchronizing datastore state & verifying credentials...",
  stageCode,
  progressPercent,
}: AdminInitLoaderProps) {
  const activeStage =
    STAGES.find((s) => s.code === stageCode) ||
    (typeof progressPercent === "number"
      ? STAGES[Math.min(Math.floor((progressPercent / 100) * STAGES.length), STAGES.length - 1)]
      : STAGES[1]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#000000] text-white font-mono select-none"
    >
      {/* 2px Specular Laser Beam at top edge - Directive 34 Invariant */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-zinc-900 overflow-hidden">
        <div
          className={`h-full bg-[#FF3B1F] shadow-[0_0_12px_#FF3B1F] ${
            typeof progressPercent === "number"
              ? "transition-all duration-300 ease-out"
              : "animate-[pulse_1.5s_ease-in-out_infinite] w-full"
          }`}
          style={typeof progressPercent === "number" ? { width: `${progressPercent}%` } : undefined}
        />
      </div>

      {/* Machined Themed Reticle Monolith */}
      <div className="relative flex flex-col items-center justify-center p-8 max-w-md w-full text-center">
        {/* Reticle 45° CNC Diamond Geometry */}
        <div className="relative w-28 h-28 mb-8 flex items-center justify-center">
          {/* Static Outer Crosshair Boundaries (0px radius) */}
          <div className="absolute inset-0 border border-white/10 rotate-45 pointer-events-none rounded-none" />
          <div className="absolute -top-1 w-2 h-0.5 bg-[#FF3B1F]" />
          <div className="absolute -bottom-1 w-2 h-0.5 bg-[#FF3B1F]" />
          <div className="absolute -left-1 h-2 w-0.5 bg-[#FF3B1F]" />
          <div className="absolute -right-1 h-2 w-0.5 bg-[#FF3B1F]" />

          {/* Rotating Dashed 45° Diamond */}
          <div className="absolute inset-2 border-[1.5px] border-dashed border-[#FF3B1F]/70 rotate-45 animate-[spin_8s_linear_infinite] rounded-none pointer-events-none" />

          {/* Pulsating Glowing Core */}
          <div className="relative w-4 h-4 bg-[#FF3B1F] rotate-45 shadow-[0_0_24px_rgba(255,59,31,0.95)] animate-pulse rounded-none" />
        </div>

        {/* Brand & System Hierarchy */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-white/[0.04] border border-white/10 text-[10px] tracking-widest text-zinc-400 uppercase rounded-none">
            <span className="w-1.5 h-1.5 bg-[#FF3B1F] rounded-none" />
            <span>Administration Portal • Loading</span>
          </div>

          <h2 className="text-base sm:text-lg font-bold text-white tracking-wider uppercase">
            The Quantum Veda Administration
          </h2>

          <p className="text-xs text-zinc-400 tracking-wide">{statusText}</p>
        </div>

        {/* Status Stage Progression */}
        <div className="w-full mt-6 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
            <span className="text-[#FF3B1F] font-bold">
              Stage {activeStage.code} • {activeStage.label}
            </span>
            <span>{typeof progressPercent === "number" ? `${progressPercent}%` : "Ready"}</span>
          </div>

          {/* Segmented Progress Bars (0px radius) */}
          <div className="grid grid-cols-4 gap-1.5 w-full h-1.5">
            {STAGES.map((st, i) => {
              const activeIdx = STAGES.findIndex((s) => s.code === activeStage.code);
              return (
                <div
                  key={st.code}
                  className={`h-full transition-colors duration-300 rounded-none ${
                    i <= activeIdx
                      ? "bg-[#FF3B1F] shadow-[0_0_8px_rgba(255,59,31,0.7)]"
                      : "bg-white/10"
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* System Metadata Footer */}
        <div className="mt-8 pt-4 border-t border-white/10 w-full flex items-center justify-between text-[10px] text-zinc-500 uppercase tracking-widest">
          <span>TZ: ASIA/KOLKATA (IST)</span>
          <span>LAT: 26.8467° N • 80.9462° E</span>
        </div>
      </div>
    </div>
  );
}
