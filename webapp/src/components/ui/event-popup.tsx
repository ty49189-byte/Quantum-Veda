"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { getEvents } from "@/lib/api";
import { V3EventItem } from "@/lib/site-data";
import { useScrollLock } from "@/hooks/use-scroll-lock";
import { safeGetEventTime, isEventUpcoming, formatPromoDateLabel } from "@/lib/validation/event-validation";
import { useUserEntitlements } from "@/hooks/use-user-entitlements";

const emptySubscribe = () => () => {};

export default function EventPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [upcomingEvent, setUpcomingEvent] = useState<V3EventItem | null>(null);
  const { isEventRegistered, isEventUnlockedByPlan } = useUserEntitlements();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useScrollLock(isOpen);

  const handleClose = () => {
    setIsOpen(false);
  };

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    
    // Fetch events and find the single nearest upcoming event
    getEvents()
      .then((events) => {
        const now = Date.now();
        const upcomingEvents = events
          .filter((e: V3EventItem) => {
            const status = e.cmsState?.status?.toLowerCase();
            if (status && status !== "published") return false;

            return isEventUpcoming(e, now);
          })
          .sort((a: V3EventItem, b: V3EventItem) => {
            const timeA = safeGetEventTime(a.publicMetadata?.date);
            const timeB = safeGetEventTime(b.publicMetadata?.date);
            if (timeA === null && timeB === null) return a.id.localeCompare(b.id);
            if (timeA === null) return 1;
            if (timeB === null) return -1;
            if (timeA === timeB) return a.id.localeCompare(b.id);
            return timeA - timeB;
          });

        if (upcomingEvents.length > 0) {
          // Pick ONLY the single nearest upcoming event
          setUpcomingEvent(upcomingEvents[0]);
          timer = setTimeout(() => {
            setIsOpen(true);
          }, 1500);
        } else {
          // If no upcoming event exists, do not show any popup
          setUpcomingEvent(null);
          setIsOpen(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load popup event:", err);
        setUpcomingEvent(null);
        setIsOpen(false);
      });

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    // Handle Escape key when modal is open
    if (isOpen) {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") handleClose();
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const scrollEl = scrollRef.current;
    const wrapperEl = wrapperRef.current;

    const handleScrollWheel = (e: WheelEvent) => {
      if (!scrollEl) return;
      const { scrollTop, scrollHeight, clientHeight } = scrollEl;
      const isScrollable = scrollHeight > clientHeight;

      if (!isScrollable) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      const isAtTop = scrollTop <= 0;
      const isAtBottom = scrollTop + clientHeight >= scrollHeight - 1;

      // Prevent wheel from propagating or causing background scroll if at boundary
      if ((e.deltaY < 0 && isAtTop) || (e.deltaY > 0 && isAtBottom)) {
        e.preventDefault();
      }
      e.stopPropagation();
    };

    const handleWrapperWheel = (e: WheelEvent) => {
      // If wheel event originated inside scrollable content, let handleScrollWheel handle it
      if (scrollEl && scrollEl.contains(e.target as Node)) {
        return;
      }
      // Otherwise (wheeling over backdrop or outside scrollable content), prevent background scroll
      e.preventDefault();
      e.stopPropagation();
    };

    if (scrollEl) {
      scrollEl.addEventListener("wheel", handleScrollWheel, { passive: false });
    }
    if (wrapperEl) {
      wrapperEl.addEventListener("wheel", handleWrapperWheel, { passive: false });
    }

    return () => {
      if (scrollEl) {
        scrollEl.removeEventListener("wheel", handleScrollWheel);
      }
      if (wrapperEl) {
        wrapperEl.removeEventListener("wheel", handleWrapperWheel);
      }
    };
  }, [isOpen]);

  if (!mounted || !upcomingEvent) return null;

  // Clean title for display
  const rawTitle = upcomingEvent.publicMetadata?.title || "Upcoming Event";
  const cleanTitle = rawTitle.replace(/^MISSION VIKRAM GUEST LECTURE SERIES:\s*/i, "").trim() || rawTitle;
  const promoDateLabel = formatPromoDateLabel(upcomingEvent.publicMetadata?.date);

  const isRegistered = upcomingEvent ? isEventRegistered(upcomingEvent.id) : false;

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <div
          ref={wrapperRef}
          data-lenis-prevent
          className="fixed inset-0 z-[99999] h-[100dvh] w-screen flex items-center justify-center p-3 sm:p-6 pointer-events-auto overscroll-none touch-none"
        >
          {/* Backdrop */}
          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/85 backdrop-blur-sm"
            onClick={handleClose}
          />

          {/* Modal / Poster Container */}
          <motion.div
            data-lenis-prevent
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="relative z-[10000] w-full max-w-2xl max-h-[90dvh] bg-black border border-white/20 overflow-hidden flex flex-col rounded-none"
          >
            {/* Subtle Grid Pattern */}
            <div className="absolute inset-0 pointer-events-none opacity-20"
                 style={{
                   backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px),
                                     linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)`,
                   backgroundSize: '20px 20px'
                 }}
            />

            {/* Top decorative elements */}
            <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-[var(--color-plasma-orange)] z-30 pointer-events-none" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t border-r border-[var(--color-plasma-orange)] z-30 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-[var(--color-plasma-orange)] z-30 pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-[var(--color-plasma-orange)] z-30 pointer-events-none" />
            
            {/* Pinned Close Button */}
            <button
              onClick={handleClose}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 text-white hover:text-[var(--color-plasma-orange)] transition-colors z-[130] p-1.5 bg-black/80 backdrop-blur border border-transparent hover:border-white/20"
              aria-label="Close modal"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            {/* Scrollable Content Body */}
            <div
              ref={scrollRef}
              data-lenis-prevent
              className="relative z-10 flex flex-col items-center text-center p-5 sm:p-10 pt-10 sm:pt-12 overflow-y-auto overscroll-contain custom-scrollbar flex-1 min-h-0 space-y-4 sm:space-y-6"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <h4 className="text-[10px] sm:text-xs text-[var(--color-plasma-orange)] font-mono uppercase tracking-[0.2em]">
                    Latest Upcoming Event
                  </h4>
                  {!upcomingEvent.pricing.isFree && promoDateLabel && (
                    <span className="text-[9px] sm:text-[10px] font-mono uppercase tracking-widest bg-orange-500/20 text-orange-400 border border-orange-500/50 px-2.5 py-0.5 font-bold">
                      Special Rate Till {promoDateLabel} Only!
                    </span>
                  )}
                </div>
                <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold uppercase tracking-tight text-white leading-tight font-mono">
                  {cleanTitle}
                </h2>
              </div>

              {/* Image Preview */}
              {upcomingEvent.publicMetadata.posterImage && (
                <div className="relative w-full max-w-sm h-40 sm:h-52 border border-white/10 bg-black/60 overflow-hidden group shrink-0">
                  <div className="absolute inset-0 overflow-hidden sm:hidden pointer-events-none">
                    <Image
                      src={upcomingEvent.publicMetadata.posterImage}
                      alt=""
                      fill
                      aria-hidden="true"
                      className="object-cover blur-md opacity-25 scale-110"
                    />
                  </div>
                  <Image 
                    src={upcomingEvent.publicMetadata.posterImage} 
                    alt={upcomingEvent.publicMetadata.title} 
                    fill 
                    className="object-contain sm:object-cover sm:object-top transition-all duration-500"
                  />
                </div>
              )}

              <div className="w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent my-2 shrink-0" />

              <p className="text-xs sm:text-sm md:text-base text-gray-300 max-w-lg leading-relaxed font-mono">
                {upcomingEvent.publicMetadata.summary}
              </p>

              <div className="w-full max-w-md mx-auto grid grid-cols-2 gap-2 sm:gap-3 mt-2 shrink-0">
                <div className="border border-white/10 bg-black/40 px-3 py-3 text-center transition-colors hover:border-[var(--color-plasma-orange)]/50 flex flex-col justify-center">
                  <p className="text-[9px] text-gray-500 uppercase tracking-widest mb-1 font-mono">Date</p>
                  <p className="text-xs sm:text-sm font-bold text-white tracking-widest font-mono">{upcomingEvent.publicMetadata.date}</p>
                </div>
                {isRegistered ? (
                  <div className="border border-emerald-500/40 bg-emerald-500/10 px-3 py-3 text-center transition-colors flex flex-col justify-center">
                    <p className="text-[9px] text-emerald-400 uppercase tracking-widest mb-1 font-mono font-bold">Status</p>
                    <p className="text-xs sm:text-sm font-bold text-emerald-300 tracking-widest font-mono">
                      {isEventUnlockedByPlan(upcomingEvent.id) ? "Enrolled via Plan" : "Enrolled"}
                    </p>
                  </div>
                ) : (
                  <div className="border border-white/10 bg-[var(--color-plasma-orange)]/10 px-3 py-3 text-center transition-colors border-[var(--color-plasma-orange)]/30 hover:border-[var(--color-plasma-orange)] flex flex-col justify-center">
                    <p className="text-[9px] text-[var(--color-plasma-orange)] uppercase tracking-widest mb-1 font-mono">
                      Registration
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 font-mono">
                      <span className="text-xs sm:text-sm font-bold text-white tracking-widest">
                        {isEventUnlockedByPlan(upcomingEvent.id) ? (
                          <span className="text-cyan-400">FREE WITH PLAN</span>
                        ) : upcomingEvent.pricing.isFree ? (
                          "FREE"
                        ) : (
                          `INR ${upcomingEvent.pricing.cost}`
                        )}
                      </span>
                      {upcomingEvent.pricing.showCapacity !== false && (
                        <>
                          <span className="text-white/30 text-xs">•</span>
                          <span className="text-[10px] sm:text-xs text-orange-400 font-semibold tracking-wider">
                            {Math.max(0, (upcomingEvent.pricing.capacity || 0) - (upcomingEvent.pricing.seatsSold || 0))} SEATS LEFT
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons: strictly responsive in row, preferring row on mobile and desktop */}
              <div className="pt-4 pb-2 w-full max-w-md mx-auto flex flex-row items-center justify-center gap-2 sm:gap-3 shrink-0 font-mono">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 sm:flex-initial px-4 sm:px-6 py-3 font-semibold text-xs sm:text-sm uppercase tracking-wider border border-white/20 text-gray-400 hover:text-white hover:border-white/40 bg-black/40 transition-colors rounded-none text-center cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
                <Link
                  href={isRegistered ? "/dashboard?tab=registered" : "/events"}
                  onClick={handleClose}
                  className={`flex-1 sm:flex-initial group relative inline-flex items-center justify-center px-4 sm:px-8 py-3 font-semibold text-xs sm:text-sm uppercase tracking-wider transition-colors duration-300 rounded-none border focus:outline-none text-center shrink-0 ${
                    isRegistered
                      ? "bg-emerald-500 text-black border-emerald-400 hover:bg-emerald-400"
                      : "bg-white text-black border-transparent hover:bg-[var(--color-plasma-orange)] hover:text-white hover:border-[var(--color-plasma-orange)]"
                  }`}
                >
                  <span className="relative z-10 flex items-center justify-center font-bold">
                    <span>
                      {isRegistered
                        ? "Access Pass"
                        : isEventUnlockedByPlan(upcomingEvent.id)
                        ? "Claim Free Seat"
                        : upcomingEvent.pricing.isFree ? "Register for Free" : "Register via WhatsApp"}
                    </span>
                    <svg className="ml-1.5 w-3.5 h-3.5 transition-transform group-hover:translate-x-1 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth="2" d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </span>
                </Link>
              </div>

            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return createPortal(modalContent, document.body);
}

