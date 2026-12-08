import React from "react";
import { V3EventItem } from "@/lib/site-data";
import { PurchaseButton } from "@/components/ui/purchase-button";
import { getEventPurchaseStatus } from "@/lib/purchase-status";
import type { CheckoutStatus } from "@/hooks/use-checkout";

export interface AvailableEventsGridProps {
  isDataSyncing: boolean;
  hasActivePlan: boolean;
  availableEvents: V3EventItem[];
  paginatedAvailableEvents: V3EventItem[];
  visibleLimit: number;
  onLoadMore: () => void;
  onSelectRegisteredTab: () => void;
  onPurchase: (event: V3EventItem) => void;
  checkoutLoading: boolean;
  checkoutStatus?: CheckoutStatus;
  checkoutError?: string | null;
  activeCheckoutEventId?: string | null;
}

export function AvailableEventsGrid({
  isDataSyncing,
  hasActivePlan,
  availableEvents,
  paginatedAvailableEvents,
  visibleLimit,
  onLoadMore,
  onSelectRegisteredTab,
  onPurchase,
  checkoutLoading,
  checkoutStatus = "idle",
  checkoutError,
  activeCheckoutEventId,
}: AvailableEventsGridProps) {
  return (
    <section className="space-y-6 font-mono">
      {isDataSyncing ? (
        <div className="p-8 border border-white/10 bg-black/40 text-center space-y-3 rounded-none">
          <div className="flex items-center justify-center gap-2 text-xs text-[var(--color-plasma-orange)] uppercase tracking-widest">
            <span className="w-2 h-2 bg-[var(--color-plasma-orange)]" />
            <span>Loading Available Events...</span>
          </div>
          <div className="h-20 bg-white/5 w-full max-w-md mx-auto rounded-none" />
        </div>
      ) : availableEvents.length === 0 ? (
        hasActivePlan ? (
          <div className="p-8 border border-cyan-500/30 bg-cyan-950/20 text-center space-y-4 rounded-none">
            <div className="text-xs text-cyan-400 uppercase tracking-widest font-bold text-center">
              <span>All Upcoming Masterclasses Registered</span>
            </div>
            <p className="text-gray-300 text-xs max-w-xl mx-auto leading-relaxed">
              You are currently registered for all available upcoming sessions under your Mission Vikram membership. Access your live sessions and materials in My Registrations.
            </p>
            <button
              type="button"
              onClick={onSelectRegisteredTab}
              className="px-6 py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 border border-cyan-500/50 text-xs uppercase tracking-widest transition-colors rounded-none cursor-pointer"
            >
              View Registered Sessions in My Registrations &rarr;
            </button>
          </div>
        ) : (
          <div className="p-8 border border-white/10 bg-white/5 text-center">
            <p className="text-gray-400 text-sm tracking-widest uppercase">
              No upcoming events available for registration at this moment.
            </p>
          </div>
        )
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedAvailableEvents.map((event) => (
              <div
                key={event.id}
                className="bg-white/5 border border-white/10 hover:border-orange-500/50 transition-colors p-6 flex flex-col justify-between group rounded-none"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="text-[10px] text-gray-400 uppercase tracking-widest">
                      {event.publicMetadata?.date || "TBA"}
                    </div>
                    {hasActivePlan && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest bg-cyan-500/10 text-cyan-400 border border-cyan-500/40">
                        <span className="w-1.5 h-1.5 bg-cyan-400 inline-block" />
                        <span>FREE WITH PLAN</span>
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold mb-3 uppercase tracking-wider group-hover:text-orange-400 transition-colors">
                    {event.publicMetadata?.title || "Untitled Event"}
                  </h3>
                  <p className="text-xs text-gray-400 mb-4 line-clamp-3">
                    {event.publicMetadata?.summary || ""}
                  </p>
                  {event.pricing?.showCapacity !== false && (
                    <div className="mt-2 mb-4">
                      <div className="flex justify-between items-center gap-6 text-[9px] tracking-widest text-white/40 uppercase mb-1.5">
                        <span className="text-white/60">
                          {event.pricing?.seatsSold ?? 0}/{event.pricing?.capacity ?? 100} SEATS
                        </span>
                        <span className="text-orange-400 font-medium">
                          {Math.max(
                            0,
                            (event.pricing?.capacity ?? 100) - (event.pricing?.seatsSold ?? 0)
                          )}{" "}
                          REMAINING
                        </span>
                      </div>
                      <div className="h-[2px] bg-white/10 relative">
                        <div
                          className="absolute top-0 left-0 h-full bg-orange-500 transition-all"
                          style={{
                            width: `${(
                              ((event.pricing?.seatsSold ?? 0) /
                                Math.max(1, event.pricing?.capacity ?? 100)) *
                              100
                            )}%`,
                          }}
                        />
                      </div>
                      {hasActivePlan ? (
                        <div className="mt-3.5 flex items-baseline gap-2">
                          <span className="text-sm text-cyan-400 font-bold uppercase tracking-widest">
                            FREE
                          </span>
                          {event.pricing?.cost ? (
                            <span className="text-xs text-white/40 line-through">
                              ₹{event.pricing.cost}
                            </span>
                          ) : null}
                          <span className="text-[9px] text-cyan-400/80 uppercase tracking-widest">
                            (Covered by Plan)
                          </span>
                        </div>
                      ) : (
                        <div className="mt-3.5 text-sm text-orange-500 font-bold uppercase tracking-widest">
                          {event.pricing?.isFree ? "FREE" : `₹${event.pricing?.cost ?? 0}`}
                        </div>
                      )}
                    </div>
                  )}
                  {event.pricing?.showCapacity === false && (
                    hasActivePlan ? (
                      <div className="mt-2 mb-4 flex items-baseline gap-2">
                        <span className="text-sm text-cyan-400 font-bold uppercase tracking-widest">
                          FREE
                        </span>
                        {event.pricing?.cost ? (
                          <span className="text-xs text-white/40 line-through">
                            ₹{event.pricing.cost}
                          </span>
                        ) : null}
                        <span className="text-[9px] text-cyan-400/80 uppercase tracking-widest">
                          (Covered by Plan)
                        </span>
                      </div>
                    ) : (
                      <div className="mt-2 mb-4 text-sm text-orange-500 font-bold uppercase tracking-widest">
                        {event.pricing?.isFree ? "FREE" : `₹${event.pricing?.cost ?? 0}`}
                      </div>
                    )
                  )}
                </div>

                <PurchaseButton
                  status={getEventPurchaseStatus(event, {
                    isRegistered: false,
                    isUnlocked: hasActivePlan,
                    checkoutStatus,
                    isActiveItem:
                      (checkoutLoading || checkoutStatus === "failed") &&
                      activeCheckoutEventId === event.id,
                  })}
                  variant="outline"
                  fullWidth
                  label={
                    hasActivePlan
                      ? "[ REGISTER • FREE WITH PLAN ]"
                      : event.pricing?.isFree
                      ? "[ REGISTER FOR FREE ]"
                      : "[ REGISTER VIA WHATSAPP ]"
                  }
                  processingLabel="[ CONNECTING TO WHATSAPP... ]"
                  registeredLabel="[ REGISTERED • ACCESS PASS → ]"
                  registeredHref="/dashboard?tab=registered"
                  errorMessage={
                    activeCheckoutEventId === event.id ? checkoutError : null
                  }
                  onAction={() => onPurchase(event)}
                  onRetry={() => onPurchase(event)}
                />
              </div>
            ))}
          </div>

          {availableEvents.length > visibleLimit && (
            <div className="flex justify-center pt-8">
              <button
                type="button"
                onClick={onLoadMore}
                className="px-8 py-3.5 bg-transparent border border-white/20 hover:border-orange-500 text-white hover:text-orange-400 text-xs uppercase tracking-[0.2em] font-bold transition-all rounded-none hover:bg-orange-500/10 cursor-pointer"
              >
                Load More Events ({availableEvents.length - visibleLimit} remaining) &darr;
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
