"use client";

import React from "react";
import { V3EventItem } from "@/lib/site-data";
import { isEventConcluded } from "@/lib/validation/event-validation";
import { PLAN_TIER_CONFIG, PlanTierKey } from "../hooks/use-dashboard-data";

export interface RegisteredEventsGridProps {
  isDataSyncing: boolean;
  hasActivePlan: boolean;
  userActivePlans: Array<{ id: string; tierKey: PlanTierKey }>;
  myEvents: V3EventItem[];
  paginatedMyEvents: V3EventItem[];
  directRegisteredEventIds: Set<string>;
  gatedData: Record<string, Record<string, unknown>>;
  gatedLoading: Record<string, boolean>;
  gatedErrors: Record<string, string>;
  loadGatedContent: (eventId: string, force?: boolean) => void;
  visibleLimit: number;
  onLoadMore: () => void;
  onSelectAvailableTab: () => void;
}

export function RegisteredEventsGrid({
  isDataSyncing,
  hasActivePlan,
  userActivePlans,
  myEvents,
  paginatedMyEvents,
  directRegisteredEventIds,
  gatedData,
  gatedLoading,
  gatedErrors,
  loadGatedContent,
  visibleLimit,
  onLoadMore,
  onSelectAvailableTab,
}: RegisteredEventsGridProps) {
  return (
    <div className="space-y-6 pt-4 font-mono">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <h2 className="text-xl md:text-2xl font-bold uppercase tracking-[0.15em] text-white">
            Registered Events & Sessions
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Access live Google Meet links, VIP attendee WhatsApp channels, and session materials.
          </p>
        </div>
        <span className="text-[11px] text-gray-400 bg-white/5 border border-white/10 px-3 py-1 uppercase tracking-widest self-start md:self-auto">
          {myEvents.length} {myEvents.length === 1 ? "Session" : "Sessions"}
        </span>
      </div>

      {hasActivePlan && (
        <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 text-[11px] text-cyan-400 uppercase tracking-widest flex items-center justify-between gap-4">
          <div>
            <span>
              Plan Entitlement Active • Full access unlocked for all {myEvents.length} live sessions via{" "}
              {userActivePlans.map((p) => PLAN_TIER_CONFIG[p.tierKey].tierName).join(" + ")} membership.
            </span>
          </div>
        </div>
      )}

      {isDataSyncing ? (
        <div className="bg-black/40 border border-white/10 p-8 text-center space-y-4 rounded-none">
          <div className="flex items-center justify-center gap-2 text-xs text-[var(--color-plasma-orange)] uppercase tracking-widest">
            <span className="w-2 h-2 bg-[var(--color-plasma-orange)]" />
            <span>Loading Registrations...</span>
          </div>
          <div className="h-24 bg-white/5 w-full max-w-md mx-auto rounded-none" />
        </div>
      ) : myEvents.length === 0 ? (
        <div className="bg-black/40 border border-white/10 p-8 text-center space-y-4 rounded-none">
          <p className="text-gray-400 text-xs uppercase tracking-widest">
            You have not registered for any events yet.
          </p>
          <button
            type="button"
            onClick={onSelectAvailableTab}
            className="px-6 py-2.5 border border-orange-500/50 text-orange-400 hover:border-orange-400 hover:text-white text-xs uppercase tracking-widest transition-colors rounded-none cursor-pointer"
          >
            Browse Available Events
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedMyEvents.map((event) => {
              const rawGated = gatedData[event.id] as Record<string, unknown> | undefined;
              const gated =
                (rawGated?.gatedContent as Record<string, unknown>) ||
                rawGated ||
                (event as unknown as { gatedContent?: Record<string, unknown> }).gatedContent;
              const isLoadingGated = gatedLoading[event.id];
              const gatedError = gatedErrors[event.id];
              const concluded = isEventConcluded(event);

              return (
                <div
                  key={event.id}
                  className={`bg-black/60 border ${
                    concluded ? "border-white/15 hover:border-white/30" : "border-orange-500/30 hover:border-orange-500/60"
                  } p-6 flex flex-col justify-between group rounded-none transition-all`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`text-[10px] uppercase tracking-widest ${
                          concluded ? "text-gray-400" : "text-orange-500"
                        }`}
                      >
                        {event.publicMetadata?.date || "TBA"}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {hasActivePlan && !directRegisteredEventIds.has(event.id) && (
                          <span className="px-2 py-0.5 text-[9px] tracking-widest uppercase bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-bold">
                            PLAN UNLOCKED
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 text-[9px] tracking-widest uppercase border ${
                            concluded
                              ? "bg-gray-500/10 text-gray-400 border-gray-500/30"
                              : "bg-green-500/10 text-green-400 border-green-500/30"
                          }`}
                        >
                          {concluded ? "CONCLUDED" : "CONFIRMED"}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold mb-2 uppercase tracking-wider text-white">
                      {event.publicMetadata?.title || "Session Registration"}
                    </h3>

                    {event.publicMetadata?.summary && (
                      <p className="text-xs text-gray-400 mb-4 line-clamp-2">
                        {event.publicMetadata.summary}
                      </p>
                    )}

                    {/* Gated Access Section */}
                    <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-widest text-orange-400 font-bold flex items-center gap-1.5">
                          <span
                            className={`inline-block w-1.5 h-1.5 rounded-none ${
                              concluded ? "bg-gray-500" : "bg-orange-500"
                            }`}
                          />
                          SESSION ACCESS & MATERIALS
                        </span>
                        {isLoadingGated && (
                          <span className="text-[9px] text-gray-400">
                            Unlocking...
                          </span>
                        )}
                      </div>

                      {isLoadingGated ? (
                        <div className="py-6 text-center text-xs text-gray-400 border border-white/10 bg-white/5 uppercase tracking-widest">
                          Loading Access Details...
                        </div>
                      ) : gatedError ? (
                        <div className="p-3 border border-red-500/30 bg-red-950/20 text-center space-y-2">
                          <p className="text-[11px] text-red-400 uppercase tracking-wider">
                            {gatedError}
                          </p>
                          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => loadGatedContent(event.id, true)}
                              className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 border border-red-500 text-red-400 text-[10px] uppercase tracking-widest transition-colors cursor-pointer"
                            >
                              Retry
                            </button>
                            <a
                              href={`https://wa.me/919118908095?text=${encodeURIComponent(
                                `Hello Quantum Veda! I am registered for ${
                                  event.publicMetadata?.title || "the event"
                                }. Please send me the direct session link.`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500 text-emerald-400 text-[10px] uppercase tracking-widest transition-colors"
                            >
                              VIP Support
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {/* Live Meeting / Replay Action */}
                          {concluded ? (
                            gated?.recordingUrl ? (
                              <a
                                href={gated.recordingUrl as string}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-center gap-2.5 w-full py-3.5 px-4 bg-orange-500 hover:bg-orange-400 text-black font-bold text-xs uppercase tracking-[0.2em] text-center transition-all rounded-none"
                              >
                                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                                  <path d="M10 8.64L15.27 12 10 15.36V8.64M8 5v14l11-7L8 5z" />
                                </svg>
                                <span>Watch Session Replay</span>
                              </a>
                            ) : (
                              <div className="p-3 border border-white/10 bg-white/5 text-center space-y-1">
                                <div className="flex items-center justify-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest">
                                  <span className="w-2 h-2 rounded-none bg-gray-500" />
                                  <span>Session Concluded</span>
                                </div>
                                <p className="text-[10px] text-gray-500">
                                  Live broadcast has ended. Meeting link is disabled.
                                </p>
                              </div>
                            )
                          ) : gated?.meetingUrl ? (
                            <a
                              href={gated.meetingUrl as string}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-center gap-2.5 w-full py-3.5 px-4 bg-orange-500 hover:bg-orange-400 text-black font-bold text-xs uppercase tracking-[0.2em] text-center transition-all rounded-none"
                            >
                              <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                                <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                              </svg>
                              <span>Join Google Meet</span>
                            </a>
                          ) : (
                            <div className="p-3 border border-white/10 bg-black/40 text-[10px] text-gray-400 leading-relaxed space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-orange-500 font-bold">Live Link Pending:</span>
                                <button
                                  type="button"
                                  onClick={() => loadGatedContent(event.id, true)}
                                  className="text-[9px] text-orange-400 hover:text-white uppercase tracking-wider underline underline-offset-2 flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                  <span className="inline-block w-1.5 h-1.5 bg-orange-400 rounded-none" />
                                  Check Link Now
                                </button>
                              </div>
                              <p className="text-gray-400">
                                {(gated?.meetingNote as string) &&
                                !(gated.meetingNote as string).includes("15 minutes")
                                  ? (gated.meetingNote as string)
                                  : "The host is setting up the session link. The Google Meet link will appear here before the session begins."}
                              </p>
                            </div>
                          )}

                          {/* VIP WhatsApp Group */}
                          {gated?.communityUrl ? (
                            <a
                              href={gated.communityUrl as string}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-center gap-2.5 w-full py-3 px-4 bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-400 hover:text-emerald-300 font-bold text-xs uppercase tracking-[0.2em] border border-emerald-500/40 hover:border-emerald-400 transition-all rounded-none"
                            >
                              <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.97.58 3.84 1.63 5.44L2.07 22l4.82-1.63a9.88 9.88 0 0 0 5.15 1.45c5.46 0 9.91-4.45 9.91-9.91 0-5.46-4.45-9.91-9.91-9.91zm0 18.06c-1.64 0-3.18-.46-4.52-1.28l-.32-.2-3.13 1.06 1.07-3.05-.21-.34a7.99 7.99 0 0 1-1.24-4.34c0-4.46 3.63-8.09 8.09-8.09s8.09 3.63 8.09 8.09-3.63 8.09-8.09 8.09z" />
                              </svg>
                              <span>Join WhatsApp Group</span>
                            </a>
                          ) : (
                            <a
                              href={`https://wa.me/919118908095?text=${encodeURIComponent(
                                `Hello Quantum Veda! I am registered for ${
                                  event.publicMetadata?.title || "the event"
                                }. Please connect me to the attendee WhatsApp group.`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-center gap-2.5 w-full py-2.5 px-4 bg-transparent text-emerald-400/80 hover:text-emerald-300 text-[11px] uppercase tracking-widest border border-emerald-500/20 hover:border-emerald-500/40 transition-all rounded-none"
                            >
                              <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24">
                                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.97.58 3.84 1.63 5.44L2.07 22l4.82-1.63a9.88 9.88 0 0 0 5.15 1.45c5.46 0 9.91-4.45 9.91-9.91 0-5.46-4.45-9.91-9.91-9.91zm0 18.06c-1.64 0-3.18-.46-4.52-1.28l-.32-.2-3.13 1.06 1.07-3.05-.21-.34a7.99 7.99 0 0 1-1.24-4.34c0-4.46 3.63-8.09 8.09-8.09s8.09 3.63 8.09 8.09-3.63 8.09-8.09 8.09z" />
                              </svg>
                              <span>Contact WhatsApp Support</span>
                            </a>
                          )}

                          {/* Downloadable Resource Files */}
                          {Array.isArray(gated?.resources) && (gated.resources as unknown[]).length > 0 ? (
                            <div className="space-y-1.5 pt-2 border-t border-white/10">
                              <div className="flex items-center justify-between text-[10px] text-gray-400 uppercase tracking-widest">
                                <span>Downloadable Resources</span>
                                <span className="text-orange-400">({(gated.resources as unknown[]).length})</span>
                              </div>
                              {(gated.resources as Array<{ title?: string; url?: string }>).map((res, idx) => (
                                <a
                                  key={idx}
                                  href={res.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between py-2 px-3 bg-white/5 border border-white/10 hover:border-orange-500/60 text-xs text-gray-200 hover:text-white transition-colors rounded-none group/res"
                                >
                                  <div className="flex items-center gap-2 truncate pr-2">
                                    <svg
                                      className="w-3.5 h-3.5 text-orange-400 shrink-0"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                      stroke="currentColor"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                      />
                                    </svg>
                                    <span className="truncate text-[11px]">
                                      {res.title || `Resource File #${idx + 1}`}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-orange-400 group-hover/res:text-orange-300 uppercase tracking-widest shrink-0 font-bold">
                                    Download
                                  </span>
                                </a>
                              ))}
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-white/10 text-[10px] text-gray-500 uppercase tracking-wider">
                              Supplemental study files & session materials will appear here
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {myEvents.length > visibleLimit && (
            <div className="flex justify-center pt-8">
              <button
                type="button"
                onClick={onLoadMore}
                className="px-8 py-3.5 bg-transparent border border-white/20 hover:border-orange-500 text-white hover:text-orange-400 text-xs uppercase tracking-[0.2em] font-bold transition-all rounded-none hover:bg-orange-500/10 cursor-pointer"
              >
                Load More Registrations ({myEvents.length - visibleLimit} remaining) &darr;
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

