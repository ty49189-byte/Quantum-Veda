"use client";

import React from "react";
import { ExtendedEventItem, isEventConcluded } from "@/lib/validation/event-validation";

export interface PortalEventCardProps {
  event: ExtendedEventItem;
  onEdit: (event: ExtendedEventItem) => void;
  onDelete: (event: ExtendedEventItem) => void;
}

export function PortalEventCard({
  event,
  onEdit,
  onDelete,
}: PortalEventCardProps) {
  const concluded = isEventConcluded(event);
  const isDraft = event.cmsState.status === "Draft";
  const isArchived = event.cmsState.status === "Archived";
  const isPublished = event.cmsState.status === "Published";

  return (
    <article className="bg-black border border-white/10 p-6 rounded-none space-y-5 flex flex-col justify-between hover:border-white/25 transition-colors relative font-mono">
      {/* Card Top: Badges and Title */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 tracking-wider">
              ID: {event.id}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Publication State Badge */}
            {isPublished && (
              <span className="px-2 py-0.5 border border-white/30 text-white text-[9px] uppercase tracking-widest">
                PUBLISHED
              </span>
            )}
            {isDraft && (
              <span className="px-2 py-0.5 border border-yellow-500/50 text-yellow-400 text-[9px] uppercase tracking-widest">
                DRAFT
              </span>
            )}
            {isArchived && (
              <span className="px-2 py-0.5 border border-gray-600 text-gray-400 text-[9px] uppercase tracking-widest">
                ARCHIVED
              </span>
            )}

            {/* Concluded Tag */}
            {concluded && (
              <span className="px-2 py-0.5 border border-[var(--color-plasma-orange)] bg-[var(--color-plasma-orange)]/10 text-[var(--color-plasma-orange)] font-bold text-[9px] uppercase tracking-widest">
                CONCLUDED
              </span>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold uppercase tracking-tight text-white">
            {event.publicMetadata.title || "UNTITLED EVENT"}
          </h2>
          <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
            {event.publicMetadata.summary || "No summary provided."}
          </p>
        </div>

        {/* Metadata Readouts Grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[10px] uppercase tracking-wider text-gray-400 border-t border-b border-white/5 py-3">
          <div>
            <span className="text-gray-600">DATE: </span>
            <span className="text-white">{event.publicMetadata.date || "TBA"}</span>
          </div>
          <div>
            <span className="text-gray-600">FORMAT: </span>
            <span className="text-white">{event.publicMetadata.format || "ONLINE"}</span>
          </div>
          <div>
            <span className="text-gray-600">LOCATION: </span>
            <span className="text-white">{event.publicMetadata.location || "N/A"}</span>
          </div>
          <div>
            <span className="text-gray-600">SPEAKER: </span>
            <span className="text-white">{event.publicMetadata.speaker || "N/A"}</span>
          </div>
          <div>
            <span className="text-gray-600">PRICING: </span>
            <span className="text-white font-bold">
              {event.pricing.isFree ? "FREE" : `₹${event.pricing.cost} ${event.pricing.currency}`}
            </span>
          </div>
          <div>
            <span className="text-gray-600">CAPACITY: </span>
            <span className="text-white">
              {event.pricing.seatsSold} / {event.pricing.capacity}
            </span>
          </div>
          <div>
            <span className="text-gray-600">SHOW CAPACITY: </span>
            <span className="text-white">
              {event.pricing.showCapacity ? "YES" : "NO"}
            </span>
          </div>
          <div>
            <span className="text-gray-600">SHOW SOLD OUT: </span>
            <span className="text-white">
              {event.pricing.showSoldOut ? "YES" : "NO"}
            </span>
          </div>
        </div>

        {/* Gated Content Details */}
        <div className="space-y-1 text-[9px] text-gray-500 uppercase tracking-widest">
          <div className="flex justify-between">
            <span>MEETING URL:</span>
            <span className="text-gray-300 truncate max-w-[220px]">
              {event.gatedContent?.meetingUrl || "NOTE FALLBACK"}
            </span>
          </div>
          <div className="flex justify-between">
            <span>COMMUNITY URL:</span>
            <span className="text-gray-300 truncate max-w-[220px]">
              {event.gatedContent?.communityUrl || "NONE"}
            </span>
          </div>
          <div className="flex justify-between">
            <span>RESOURCES:</span>
            <span className="text-gray-300">
              {event.gatedContent?.resources?.length || 0} ATTACHED
            </span>
          </div>
        </div>
      </div>

      {/* Card Bottom: Action Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-white/10 gap-3">
        <button
          type="button"
          onClick={() => onEdit(event)}
          className="px-4 py-2 border border-white/20 text-white hover:border-[var(--color-plasma-orange)] hover:text-[var(--color-plasma-orange)] text-[11px] uppercase tracking-wider rounded-none transition-colors cursor-pointer"
        >
          Edit Event
        </button>

        <button
          type="button"
          onClick={() => onDelete(event)}
          className="px-4 py-2 border border-red-500 text-red-400 hover:bg-red-500 hover:text-black text-[11px] uppercase tracking-wider rounded-none transition-colors cursor-pointer"
        >
          Delete Event
        </button>
      </div>
    </article>
  );
}
