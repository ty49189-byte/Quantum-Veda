"use client";

import React from "react";
import { ModalShell } from "@/components/ui/modal-shell";
import { MetadataTab } from "./metadata-tab";
import { PricingTab } from "./pricing-tab";
import { GatedContentTab } from "./gated-content-tab";
import { ExtendedEventItem, FormErrors } from "@/lib/validation/event-validation";

export interface PortalEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentEvent: ExtendedEventItem;
  onChange: (updated: ExtendedEventItem) => void;
  onSubmit: (e: React.FormEvent) => void;
  isEditing: boolean;
  isSubmitting: boolean;
  validationErrors: FormErrors;
}

export function PortalEditorModal({
  isOpen,
  onClose,
  currentEvent,
  onChange,
  onSubmit,
  isEditing,
  isSubmitting,
  validationErrors,
}: PortalEditorModalProps) {
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      ariaLabel={isEditing ? `Edit Event ${currentEvent.id}` : "Create Event"}
      showCloseButton={false}
    >
      <div className="flex flex-col h-full max-h-[90dvh] font-mono">
        {/* Sticky Header with Fixed Close Button */}
        <div className="shrink-0 flex items-center justify-between px-5 sm:px-8 py-4 sm:py-5 border-b border-white/10 bg-black/95 backdrop-blur-sm z-20">
          <div className="space-y-1">
            <p className="text-[10px] text-[var(--color-plasma-orange)] uppercase tracking-widest">
              EVENT MANAGEMENT
            </p>
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold uppercase tracking-tight text-white">
              {isEditing ? `Edit Event: ${currentEvent.id}` : "Create Event"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2 border border-transparent hover:border-white/20 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="square"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={onSubmit} className="flex flex-col flex-1 overflow-hidden min-h-0">
          <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar px-5 sm:px-8 py-6 space-y-6">
            <MetadataTab
              currentEvent={currentEvent}
              onChange={onChange}
              isEditing={isEditing}
              validationErrors={validationErrors}
            />

            <PricingTab
              currentEvent={currentEvent}
              onChange={onChange}
              validationErrors={validationErrors}
            />

            <GatedContentTab
              currentEvent={currentEvent}
              onChange={onChange}
              validationErrors={validationErrors}
            />
          </div>

          {/* Sticky Footer */}
          <div className="shrink-0 flex items-center justify-end gap-3 sm:gap-4 px-5 sm:px-8 py-4 sm:py-5 border-t border-white/10 bg-black/95 backdrop-blur-sm z-20">
            <button
              type="button"
              onClick={onClose}
              className="px-5 sm:px-6 py-2.5 sm:py-3 border border-white/20 text-gray-300 hover:text-white hover:border-white text-xs uppercase tracking-wider rounded-none transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 sm:px-8 py-2.5 sm:py-3 bg-white text-black font-bold text-xs uppercase tracking-[0.2em] hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors duration-200 rounded-none disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting
                ? "Saving..."
                : isEditing
                ? "Update Event"
                : "Create Event"}
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}
