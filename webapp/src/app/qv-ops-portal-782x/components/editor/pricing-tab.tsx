"use client";

import React from "react";
import { ExtendedEventItem, FormErrors } from "@/lib/validation/event-validation";

export interface PricingTabProps {
  currentEvent: ExtendedEventItem;
  onChange: (updated: ExtendedEventItem) => void;
  validationErrors: FormErrors;
}

export function PricingTab({
  currentEvent,
  onChange,
  validationErrors,
}: PricingTabProps) {
  return (
    <div className="space-y-4 border-t border-white/10 pt-4 font-mono">
      <h3 className="text-xs uppercase tracking-widest text-[var(--color-plasma-orange)]">
        PRICING & CAPACITY CONTROLS
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
        <div className="flex items-center gap-3">
          <input
            id="isFree-switch"
            type="checkbox"
            checked={currentEvent.pricing.isFree}
            onChange={(e) =>
              onChange({
                ...currentEvent,
                pricing: {
                  ...currentEvent.pricing,
                  isFree: e.target.checked,
                  cost: e.target.checked ? 0 : currentEvent.pricing.cost,
                },
              })
            }
            className="w-4 h-4 accent-[var(--color-plasma-orange)] rounded-none cursor-pointer"
          />
          <label
            htmlFor="isFree-switch"
            className="text-xs uppercase tracking-wider text-white cursor-pointer"
          >
            FREE ADMISSION (isFree)
          </label>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-gray-400">
            COST (INR)
          </label>
          <input
            type="number"
            disabled={currentEvent.pricing.isFree}
            value={currentEvent.pricing.cost}
            onChange={(e) =>
              onChange({
                ...currentEvent,
                pricing: { ...currentEvent.pricing, cost: Number(e.target.value) },
              })
            }
            className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white focus:outline-none focus:border-[var(--color-plasma-orange)] disabled:opacity-30 rounded-none"
          />
          {validationErrors.cost && (
            <p className="text-[10px] text-red-400">{validationErrors.cost}</p>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-gray-400">
            CAPACITY (SEATS)
          </label>
          <input
            type="number"
            value={currentEvent.pricing.capacity}
            onChange={(e) =>
              onChange({
                ...currentEvent,
                pricing: { ...currentEvent.pricing, capacity: Number(e.target.value) },
              })
            }
            required
            className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
          />
          {validationErrors.capacity && (
            <p className="text-[10px] text-red-400">{validationErrors.capacity}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div className="flex items-center gap-3">
          <input
            id="showCapacity-switch"
            type="checkbox"
            checked={currentEvent.pricing.showCapacity}
            onChange={(e) =>
              onChange({
                ...currentEvent,
                pricing: { ...currentEvent.pricing, showCapacity: e.target.checked },
              })
            }
            className="w-4 h-4 accent-[var(--color-plasma-orange)] rounded-none cursor-pointer"
          />
          <label
            htmlFor="showCapacity-switch"
            className="text-xs uppercase tracking-wider text-gray-300 cursor-pointer"
          >
            DISPLAY CAPACITY BAR TO USERS
          </label>
        </div>

        <div className="flex items-center gap-3">
          <input
            id="showSoldOut-switch"
            type="checkbox"
            checked={currentEvent.pricing.showSoldOut}
            onChange={(e) =>
              onChange({
                ...currentEvent,
                pricing: { ...currentEvent.pricing, showSoldOut: e.target.checked },
              })
            }
            className="w-4 h-4 accent-[var(--color-plasma-orange)] rounded-none cursor-pointer"
          />
          <label
            htmlFor="showSoldOut-switch"
            className="text-xs uppercase tracking-wider text-gray-300 cursor-pointer"
          >
            DISPLAY SOLD OUT BADGE WHEN FULL
          </label>
        </div>
      </div>
    </div>
  );
}
