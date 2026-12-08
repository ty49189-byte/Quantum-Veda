"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { V3EventItem as EventItem } from "@/lib/site-data";
import { safeParseDate } from "@/lib/validation/event-validation";
import { PurchaseButton } from "@/components/ui/purchase-button";
import { getEventPurchaseStatus } from "@/lib/purchase-status";
import type { CheckoutStatus } from "@/hooks/use-checkout";
import { ExpandableText } from "./expandable-text";
export { ExpandableText };
export interface EventSignalCardProps {
  event: EventItem;
  isRegistered: boolean;
  isUnlocked: boolean;
  isConcluded: boolean;
  checkoutLoading: boolean;
  checkoutStatus?: CheckoutStatus;
  checkoutError?: string | null;
  onRegisterClick: (e: React.MouseEvent, event: EventItem) => void;
  onRetryClick?: (e: React.MouseEvent, event: EventItem) => void;
  onSelectPoster: (event: EventItem) => void;
}

export function EventSignalCard({
  event,
  isRegistered,
  isUnlocked,
  isConcluded,
  checkoutLoading,
  checkoutStatus = "idle",
  checkoutError,
  onRegisterClick,
  onRetryClick,
  onSelectPoster,
}: EventSignalCardProps) {
  const dateObj = safeParseDate(event.publicMetadata?.date);
  const isValidDate = dateObj !== null;

  const isSoldOut =
    !isConcluded &&
    event.pricing.showSoldOut !== false &&
    event.pricing.seatsSold >= event.pricing.capacity;

  return (
    <li
      id={`event-${event.id.length > 8 ? event.id.substring(0, 8) : event.id}`}
      className="group relative border-b border-white/5 last:border-0 py-6 pl-6 scroll-mt-32 font-mono"
    >
      {/* Hover Timeline Tick */}
      <div className="absolute left-0 top-8 w-2 h-[1px] bg-gray-700 origin-left group-hover:bg-orange-500 transition-all duration-300 group-hover:scale-x-[2.5]" />

      <article className="grid md:grid-cols-[180px_1fr] gap-6 items-start">
        {/* Date Block */}
        <div>
          {isValidDate ? (
            <time dateTime={event.publicMetadata.date} className="block">
              <span className="text-lg text-white block">
                {dateObj.getDate().toString().padStart(2, "0")}
              </span>
              <span className="text-[10px] text-gray-500 uppercase tracking-widest block">
                {dateObj.toLocaleDateString("en-US", { weekday: "short" })}
              </span>
            </time>
          ) : (
            <span className="text-[10px] text-gray-500 uppercase tracking-widest block">
              TBA
            </span>
          )}
        </div>

        {/* Event Details */}
        <div className="space-y-3">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-3">
              <h3 className="text-lg font-bold uppercase tracking-wide text-white group-hover:text-orange-400 transition-colors">
                {event.publicMetadata.title}
              </h3>
              <div className="max-w-3xl">
                <ExpandableText
                  text={event.publicMetadata.summary}
                  className="text-sm text-gray-400 leading-relaxed font-sans"
                />
              </div>

              <dl className="flex flex-wrap gap-x-6 gap-y-2 text-[10px] uppercase tracking-widest pt-2">
                {event.publicMetadata.format && (
                  <div className="flex gap-2">
                    <dt className="text-gray-600">Format:</dt>
                    <dd className="text-gray-300">{event.publicMetadata.format}</dd>
                  </div>
                )}
                {event.publicMetadata.location && (
                  <div className="flex gap-2">
                    <dt className="text-gray-600">Loc:</dt>
                    <dd className="text-gray-300">{event.publicMetadata.location}</dd>
                  </div>
                )}
                {event.publicMetadata.speaker && (
                  <div className="flex gap-2">
                    <dt className="text-gray-600">Speaker:</dt>
                    <dd className="text-gray-300">{event.publicMetadata.speaker}</dd>
                  </div>
                )}
              </dl>

              {event.pricing.showCapacity !== false && (
                <div className="pt-2 pb-2">
                  <div className="flex justify-between items-center gap-6 text-[9px] tracking-widest text-white/60 uppercase mb-1.5 max-w-[280px]">
                    <span className="text-white font-medium">
                      {isUnlocked && !isRegistered ? (
                        <span className="text-cyan-400 font-bold">FREE WITH PLAN</span>
                      ) : event.pricing.isFree ? (
                        "FREE"
                      ) : (
                        `₹${event.pricing.cost}`
                      )}
                    </span>
                    {isSoldOut ? (
                      <span className="text-red-500 font-bold">SOLD OUT</span>
                    ) : (
                      <span className="text-white/70">
                        {event.pricing.seatsSold}/{event.pricing.capacity} SEATS
                      </span>
                    )}
                  </div>
                  <div className="h-[2px] bg-white/10 relative max-w-[280px]">
                    <div
                      className="absolute top-0 left-0 h-full bg-orange-500 transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          (event.pricing.seatsSold / event.pricing.capacity) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
              {event.pricing.showCapacity === false && (
                <div className="pt-2 pb-2 text-[9px] tracking-widest uppercase">
                  {isUnlocked && !isRegistered ? (
                    <span className="text-cyan-400 font-bold">FREE WITH PLAN</span>
                  ) : event.pricing.isFree ? (
                    <span className="text-white/60">FREE</span>
                  ) : (
                    <span className="text-white/60">₹{event.pricing.cost}</span>
                  )}
                </div>
              )}

              <div className="pt-2">
                <PurchaseButton
                  status={getEventPurchaseStatus(event, {
                    isRegistered,
                    isUnlocked,
                    checkoutStatus,
                    isActiveItem: checkoutLoading || checkoutStatus === "failed",
                  })}
                  variant="minimal"
                  size="sm"
                  label={
                    isConcluded
                      ? "View Notice"
                      : isUnlocked
                      ? "Register • Free with Plan"
                      : event.pricing.isFree
                      ? "Register for Free"
                      : "Register via WhatsApp"
                  }
                  processingLabel="Connecting to WhatsApp..."
                  registeredLabel="Registered • Access Pass →"
                  registeredHref="/dashboard?tab=registered"
                  errorMessage={checkoutError}
                  onAction={(e) => onRegisterClick(e, event)}
                  onRetry={onRetryClick ? (e) => onRetryClick(e, event) : (e) => onRegisterClick(e, event)}
                />
              </div>
            </div>

            {event.publicMetadata.posterImage && (
              <div
                className="w-full md:w-48 aspect-[16/10] sm:aspect-video md:aspect-auto md:h-32 relative shrink-0 border border-white/10 bg-black/60 overflow-hidden cursor-pointer group/thumb"
                onClick={() => onSelectPoster(event)}
              >
                {/* Atmospheric blurred underlay on mobile to eliminate harsh pillarbox edges */}
                <div className="absolute inset-0 overflow-hidden md:hidden pointer-events-none">
                  <Image
                    src={event.publicMetadata.posterImage}
                    alt=""
                    fill
                    aria-hidden="true"
                    className="object-cover blur-md opacity-25 scale-110"
                  />
                </div>
                <Image
                  src={event.publicMetadata.posterImage}
                  alt={event.publicMetadata.title}
                  fill
                  className="object-contain md:object-cover md:object-top transition-all duration-500 group-hover/thumb:scale-105"
                />
                <div className="absolute inset-0 bg-transparent group-hover/thumb:bg-black/40 transition-colors flex items-center justify-center pointer-events-none">
                  <span className="opacity-0 group-hover/thumb:opacity-100 text-white text-[10px] uppercase font-bold tracking-widest bg-black/70 backdrop-blur-sm border border-white/20 px-2.5 py-1 transition-opacity">
                    View
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    </li>
  );
}
