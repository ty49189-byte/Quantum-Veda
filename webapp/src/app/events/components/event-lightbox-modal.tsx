"use client";

import React from "react";
import Image from "next/image";
import { V3EventItem as EventItem } from "@/lib/site-data";
import { ModalShell } from "@/components/ui/modal-shell";
import { PurchaseButton } from "@/components/ui/purchase-button";
import { getEventPurchaseStatus } from "@/lib/purchase-status";
import type { CheckoutStatus } from "@/hooks/use-checkout";

export interface EventLightboxModalProps {
  selectedEvent: EventItem | null;
  onClose: () => void;
  isRegistered: boolean;
  isUnlocked: boolean;
  isConcluded: boolean;
  onRegister: () => void;
  onRetry?: () => void;
  checkoutLoading: boolean;
  checkoutStatus?: CheckoutStatus;
  checkoutError?: string | null;
}

export function EventLightboxModal({
  selectedEvent,
  onClose,
  isRegistered,
  isUnlocked,
  isConcluded,
  onRegister,
  onRetry,
  checkoutLoading,
  checkoutStatus = "idle",
  checkoutError,
}: EventLightboxModalProps) {
  if (!selectedEvent) return null;

  return (
    <ModalShell
      isOpen={Boolean(selectedEvent)}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      ariaLabel={`Poster image for ${selectedEvent.publicMetadata.title}`}
      showCloseButton={false}
      className="bg-black/95 border-white/20 p-0 overflow-hidden flex flex-col max-h-[90dvh]"
    >
      <div className="flex flex-col h-full font-mono">
        {/* Pinned Header */}
        <div className="flex justify-between items-center p-3 sm:p-4 border-b border-white/10 bg-black/90 z-[120] shrink-0">
          <span className="text-[10px] uppercase tracking-widest text-orange-500 font-bold">
            Event Briefing
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-white hover:text-orange-500 transition-colors p-1.5 bg-black/60 border border-white/10 hover:border-white/30 text-xs uppercase tracking-widest"
            aria-label="Close modal"
          >
            ✕ Close
          </button>
        </div>

        {/* Scrollable Center: Image Only */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 flex items-center justify-center min-h-[280px]">
          {selectedEvent.publicMetadata.posterImage ? (
            <div className="relative w-full h-[50vh] sm:h-[65vh] max-h-[650px] bg-black/50">
              <Image
                src={selectedEvent.publicMetadata.posterImage}
                alt={selectedEvent.publicMetadata.title}
                fill
                className="object-contain"
                sizes="(max-width: 896px) 100vw, 896px"
                priority
              />
            </div>
          ) : (
            <div className="p-8 text-center text-xs uppercase tracking-widest text-gray-500 border border-white/10 bg-black/40">
              No poster image available
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="bg-black/95 border-t border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 z-[120] shrink-0">
          <div className="space-y-1">
            <h3 className="text-white font-bold uppercase tracking-wider text-sm sm:text-base">
              {selectedEvent.publicMetadata.title}
            </h3>
            <p className="text-gray-400 text-xs flex flex-wrap items-center gap-2.5">
              <span>{selectedEvent.publicMetadata.date}</span>
              <span className="text-white/20">|</span>
              <span className="text-white font-medium">
                {isUnlocked && !isRegistered ? (
                  <span className="text-cyan-400 font-bold">FREE WITH PLAN</span>
                ) : selectedEvent.pricing.isFree ? (
                  "FREE"
                ) : (
                  `₹${selectedEvent.pricing.cost}`
                )}
              </span>
              {selectedEvent.pricing.showCapacity !== false && (
                <>
                  <span className="text-white/20">•</span>
                  <span className="text-orange-400 font-medium">
                    {Math.max(0, selectedEvent.pricing.capacity - selectedEvent.pricing.seatsSold)} SEATS LEFT
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-row items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center px-4 py-2.5 text-[10px] sm:text-xs uppercase tracking-widest border border-white/20 text-gray-400 hover:text-white hover:border-white/40 bg-black/40 transition-colors rounded-none cursor-pointer"
            >
              Close
            </button>
            <PurchaseButton
              status={getEventPurchaseStatus(selectedEvent, {
                isRegistered,
                isUnlocked,
                checkoutStatus,
                isActiveItem: checkoutLoading || checkoutStatus === "failed",
              })}
              variant="primary"
              size="sm"
              label={
                isConcluded
                  ? "[ VIEW NOTICE ]"
                  : isUnlocked
                  ? "[ REGISTER • FREE WITH PLAN ]"
                  : selectedEvent.pricing.isFree
                  ? "[ REGISTER FOR FREE ]"
                  : "[ REGISTER VIA WHATSAPP ]"
              }
              processingLabel="[ CONNECTING TO WHATSAPP... ]"
              registeredLabel="[ REGISTERED • ACCESS PASS → ]"
              registeredHref="/dashboard?tab=registered"
              errorMessage={checkoutError}
              onAction={onRegister}
              onRetry={onRetry || onRegister}
            />
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

