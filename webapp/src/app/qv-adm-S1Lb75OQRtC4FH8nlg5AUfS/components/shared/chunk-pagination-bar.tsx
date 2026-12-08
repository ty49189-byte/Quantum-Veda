"use client";

import React from "react";

interface ChunkPaginationBarProps {
  /** Name of the resource being chunked */
  resourceLabel: string;
  /** Number of items currently loaded into the client memory */
  loadedCount: number;
  /** Total count of records in the database */
  totalCount: number;
  /** Whether there are more chunks in the database */
  hasMore: boolean;
  /** Loading state for chunk fetching */
  isLoading: boolean;
  /** Next chunk fetch trigger */
  onLoadMore: () => void;
  /** Default chunk size */
  chunkSize?: number;
}

/**
 * Directive 05, Directive 20 & Directive 34: Brutalist Chunk Pagination Bar.
 * Guarantees zero read quota exhaustion, 0px border-radius, pure #000000 canvas,
 * and Plasma Orange #FF3B1F progress indicators.
 * Strictly adheres to RULE[NO_DOUBLE_SLASH] and unbracketed monospace CTAs.
 */
export function ChunkPaginationBar({
  resourceLabel,
  loadedCount,
  totalCount,
  hasMore,
  isLoading,
  onLoadMore,
  chunkSize = 25,
}: ChunkPaginationBarProps) {
  const effectiveTotal = Math.max(totalCount, loadedCount);
  const remaining = Math.max(0, effectiveTotal - loadedCount);
  const percentHydrated =
    effectiveTotal > 0 ? Math.min(100, Math.round((loadedCount / effectiveTotal) * 100)) : 100;

  return (
    <div
      role="region"
      aria-label={`${resourceLabel} chunk pagination status`}
      className="w-full bg-[#000000] border border-white/10 p-4 font-mono text-xs rounded-none space-y-3"
    >
      {/* 2px Specular Laser Progress Indicator */}
      <div className="w-full h-[2px] bg-zinc-900 overflow-hidden">
        <div
          className="h-full bg-[#FF3B1F] transition-all duration-300 ease-out shadow-[0_0_8px_#FF3B1F]"
          style={{ width: `${percentHydrated}%` }}
        />
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Status and Record Count */}
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-zinc-400">
            <span
              className={`w-2 h-2 rounded-none ${
                hasMore ? "bg-[#FF3B1F]" : "bg-emerald-500"
              }`}
            />
            <span className="font-bold text-white">
              {resourceLabel} RECORDS
            </span>
            <span className="text-zinc-600">•</span>
            <span className="text-[#FF3B1F]">
              {loadedCount} OF {effectiveTotal} LOADED ({percentHydrated}%)
            </span>
          </div>
          <p className="text-[10px] text-zinc-500 uppercase tracking-wide">
            {hasMore
              ? `${remaining} records pending on server`
              : "All records loaded in client buffer"}
          </p>
        </div>

        {/* High-Agency Chunk Action Button */}
        <div>
          {hasMore ? (
            <button
              type="button"
              onClick={onLoadMore}
              disabled={isLoading}
              className="px-4 py-2 bg-[#FF3B1F] hover:bg-[#ff553b] text-black font-bold uppercase tracking-widest text-[11px] transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 rounded-none shadow-[0_0_12px_rgba(255,59,31,0.35)]"
            >
              {isLoading ? (
                <>
                  <span className="w-2 h-2 bg-black animate-spin rounded-none" />
                  <span>FETCHING RECORDS...</span>
                </>
              ) : (
                <>
                  <span>FETCH NEXT CHUNK</span>
                  <span className="px-1.5 py-0.5 bg-black/20 text-[9px]">
                    +{Math.min(chunkSize, remaining || chunkSize)}
                  </span>
                </>
              )}
            </button>
          ) : (
            <div className="px-3 py-1.5 border border-white/10 text-zinc-500 uppercase tracking-widest text-[10px] bg-white/[0.02] rounded-none">
              ALL RECORDS LOADED
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
