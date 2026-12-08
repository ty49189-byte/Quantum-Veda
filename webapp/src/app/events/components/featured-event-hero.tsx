"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { V3EventItem as EventItem } from "@/lib/site-data";
import { safeParseDate, isEventConcluded } from "@/lib/validation/event-validation";
import { ExpandableText } from "./event-signal-card";
import { PurchaseButton } from "@/components/ui/purchase-button";
import { getEventPurchaseStatus } from "@/lib/purchase-status";
import type { CheckoutStatus } from "@/hooks/use-checkout";

export interface FeaturedEventHeroProps {
  featuredEvent: EventItem | null;
  isRegistered: boolean;
  isUnlocked: boolean;
  checkoutLoading: boolean;
  checkoutStatus?: CheckoutStatus;
  checkoutError?: string | null;
  onRegisterClick: (e: React.MouseEvent, event: EventItem) => void;
  onRetryClick?: (e: React.MouseEvent, event: EventItem) => void;
  onSelectPoster: (event: EventItem) => void;
  onScrollToEvent: (id: string) => void;
}

export function FeaturedEventHero({
  featuredEvent,
  isRegistered,
  isUnlocked,
  checkoutLoading,
  checkoutStatus = "idle",
  checkoutError,
  onRegisterClick,
  onRetryClick,
  onSelectPoster,
  onScrollToEvent,
}: FeaturedEventHeroProps) {
  if (!featuredEvent) return null;

  const concluded = isEventConcluded(featuredEvent);
  const isSoldOut =
    !concluded &&
    featuredEvent.pricing.showSoldOut !== false &&
    featuredEvent.pricing.seatsSold >= featuredEvent.pricing.capacity;

  const fDate = safeParseDate(featuredEvent.publicMetadata?.date);

  return (
    <section
      aria-label="Featured Event"
      className="bg-black rounded-none border border-white/20 relative group min-h-[400px] flex flex-col justify-center overflow-hidden font-mono"
    >
      {/* Background Underlay */}
      <div className="absolute inset-0 z-0">
        {featuredEvent.publicMetadata.posterImage && (
          <>
            <Image
              src={featuredEvent.publicMetadata.posterImage}
              alt={featuredEvent.publicMetadata.title}
              fill
              className="object-contain object-center opacity-30 md:opacity-60 transition-opacity duration-500 group-hover:opacity-100"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/20 to-black hidden md:block pointer-events-none" />
            <div className="absolute inset-0 bg-black/60 md:hidden pointer-events-none" />
          </>
        )}
      </div>

      <div className="relative z-10 w-full grid md:grid-cols-[auto_1fr_auto] gap-8 p-6 md:p-10 items-end pointer-events-none">
        {/* Left Corner: Date Block */}
        <div className="pointer-events-auto self-start md:self-end">
          <p className="text-[10px] text-orange-500 tracking-widest uppercase mb-4">
            Featured Event
          </p>
          <div className="bg-black/90 border border-white/10 p-4 inline-block rounded-none backdrop-blur-md">
            {fDate ? (
              <>
                <time
                  dateTime={featuredEvent.publicMetadata.date}
                  className="block text-3xl tracking-tighter text-white"
                >
                  {fDate
                    .toLocaleDateString("en-US", { day: "2-digit", month: "short" })
                    .toUpperCase()}
                </time>
                <span className="text-[10px] uppercase tracking-widest text-gray-500 mt-1 block">
                  {fDate.getFullYear()}
                </span>
              </>
            ) : (
              <>
                <time className="block text-3xl tracking-tighter text-white">TBA</time>
                <span className="text-[10px] uppercase tracking-widest text-gray-500 mt-1 block">
                  UPCOMING
                </span>
              </>
            )}
          </div>
        </div>

        {/* Middle: Clickable preview to open poster */}
        <div
          className="hidden md:block h-full cursor-pointer pointer-events-auto"
          onClick={() =>
            featuredEvent.publicMetadata.posterImage && onSelectPoster(featuredEvent)
          }
        >
          <span className="sr-only">View full poster</span>
        </div>

        {/* Right Corner: Description Block */}
        <div className="pointer-events-auto space-y-4 flex flex-col justify-end md:items-end md:text-right max-w-lg bg-black/80 md:bg-black/60 backdrop-blur-sm p-4 md:p-6 border border-white/10 md:border-none">
          <h3 className="text-xl lg:text-2xl font-bold uppercase tracking-tight text-white leading-tight">
            {featuredEvent.publicMetadata.title}
          </h3>

          <div className="space-y-2 text-left md:text-right w-full">
            <ExpandableText
              text={featuredEvent.publicMetadata.summary}
              className="text-xs text-gray-300 leading-relaxed font-sans"
            />
            <button
              type="button"
              onClick={() => onScrollToEvent(featuredEvent.id)}
              className="text-[10px] text-orange-500 hover:text-white uppercase tracking-widest underline underline-offset-4 cursor-pointer"
            >
              Go to Event
            </button>
          </div>

          <dl className="grid grid-cols-1 gap-2 pt-4 border-t border-white/10 mt-4 text-[9px] tracking-widest uppercase text-left w-full">
            {featuredEvent.publicMetadata.format && (
              <div className="flex justify-between md:justify-end md:gap-4">
                <dt className="text-gray-500">Format</dt>
                <dd className="text-gray-200">{featuredEvent.publicMetadata.format}</dd>
              </div>
            )}
            {featuredEvent.publicMetadata.location && (
              <div className="flex justify-between md:justify-end md:gap-4">
                <dt className="text-gray-500">Location</dt>
                <dd className="text-gray-200">{featuredEvent.publicMetadata.location}</dd>
              </div>
            )}
          </dl>

          <div className="pt-4 flex flex-col md:flex-row gap-4 w-full md:justify-end">
            {featuredEvent.publicMetadata.posterImage && (
              <button
                type="button"
                onClick={() => onSelectPoster(featuredEvent)}
                className="md:hidden inline-block text-orange-500 uppercase tracking-widest text-[10px] underline underline-offset-4 py-3 text-left cursor-pointer"
              >
                View Event Poster
              </button>
            )}

            {featuredEvent.pricing.showCapacity !== false && (
              <div className="mt-4 w-full md:w-auto max-w-sm">
                <div className="flex justify-between items-center gap-8 text-[9px] tracking-widest text-white/60 uppercase mb-1.5">
                  <span className="text-white font-medium">
                    {isUnlocked && !isRegistered ? (
                      <span className="text-cyan-400 font-bold">FREE WITH PLAN</span>
                    ) : featuredEvent.pricing.isFree ? (
                      "FREE"
                    ) : (
                      `₹${featuredEvent.pricing.cost}`
                    )}
                  </span>
                  {isSoldOut ? (
                    <span className="text-red-500 font-bold">SOLD OUT</span>
                  ) : (
                    <span className="text-white/70">
                      {featuredEvent.pricing.seatsSold}/{featuredEvent.pricing.capacity} SEATS
                    </span>
                  )}
                </div>
                <div className="h-[2px] bg-white/10 relative w-full">
                  <div
                    className="absolute top-0 left-0 h-full bg-orange-500 transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        (featuredEvent.pricing.seatsSold / featuredEvent.pricing.capacity) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {featuredEvent.pricing.showCapacity === false && (
              <div className="mt-4 text-[9px] tracking-widest uppercase">
                {isUnlocked && !isRegistered ? (
                  <span className="text-cyan-400 font-bold">FREE WITH PLAN</span>
                ) : featuredEvent.pricing.isFree ? (
                  <span className="text-white/60">FREE</span>
                ) : (
                  <span className="text-white/60">₹{featuredEvent.pricing.cost}</span>
                )}
              </div>
            )}

            <div className="pt-2">
              <PurchaseButton
                status={getEventPurchaseStatus(featuredEvent, {
                  isRegistered,
                  isUnlocked,
                  checkoutStatus,
                  isActiveItem: checkoutLoading || checkoutStatus === "failed",
                })}
                variant="primary"
                size="md"
                label={
                  concluded
                    ? "[ VIEW NOTICE ]"
                    : isUnlocked
                    ? "[ REGISTER • FREE WITH PLAN ]"
                    : featuredEvent.pricing.isFree
                    ? "[ REGISTER FOR FREE ]"
                    : "[ REGISTER VIA WHATSAPP ]"
                }
                processingLabel="[ CONNECTING TO WHATSAPP... ]"
                registeredLabel="[ REGISTERED • ACCESS PASS → ]"
                registeredHref="/dashboard?tab=registered"
                errorMessage={checkoutError}
                onAction={(e) => onRegisterClick(e, featuredEvent)}
                onRetry={onRetryClick ? (e) => onRetryClick(e, featuredEvent) : (e) => onRegisterClick(e, featuredEvent)}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
