"use client";

import React from "react";
import { ModalShell } from "@/components/ui/modal-shell";
import { V3EventItem as EventItem } from "@/lib/site-data";

export interface EventConcludedModalProps {
  event: EventItem | null;
  onClose: () => void;
}

export function EventConcludedModal({ event, onClose }: EventConcludedModalProps) {
  if (!event) return null;

  return (
    <ModalShell
      isOpen={Boolean(event)}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      ariaLabel="Concluded Session Notice"
    >
      <div className="relative z-10 flex flex-col items-center text-center p-6 sm:p-10 space-y-5 font-mono">
        <div className="space-y-2">
          <span className="text-[10px] sm:text-xs text-[var(--color-plasma-orange)] uppercase tracking-[0.2em] font-bold">
            CONCLUDED SESSION
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold uppercase tracking-tight text-white">
            {event.publicMetadata.title}
          </h2>
        </div>

        <div className="w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent my-2 shrink-0" />

        <p className="text-xs sm:text-sm text-gray-300 max-w-lg leading-relaxed">
          Live registration and ticket allocation for this event have closed. Recordings and session materials will be accessible through the Quantum Veda application for active plan holders.
        </p>

        <div className="pt-4 pb-2 w-full flex justify-center shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-8 py-3.5 bg-white text-black font-semibold text-xs sm:text-sm uppercase tracking-wider hover:bg-[var(--color-plasma-orange)] hover:text-white rounded-none border border-transparent hover:border-[var(--color-plasma-orange)] transition-colors duration-300 cursor-pointer"
          >
            Close Notice
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
