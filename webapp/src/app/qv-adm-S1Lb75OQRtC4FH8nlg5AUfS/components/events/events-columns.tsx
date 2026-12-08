import React from "react";
import {
  tableFeatures,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  createPaginatedRowModel,
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
} from "@tanstack/react-table";
import {
  Calendar,
  Sparkles,
  Eye,
  Video,
  Mic,
  MapPin,
} from "lucide-react";
import type { CoalescedEvent } from "./events-types";

// Configure TanStack Table features statically outside render loop
export const eventsTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});

export const eventColumnHelper = createColumnHelper<typeof eventsTableFeatures, CoalescedEvent>();

export function getEventColumns(onInspect: (event: CoalescedEvent) => void) {
  return eventColumnHelper.columns([
    // 1. Title & Identifier
    eventColumnHelper.accessor((row) => row.title, {
      id: "title",
      header: "Session & Description",
      enableSorting: true,
      cell: (info) => {
        const ev = info.row.original;
        return (
          <div className="space-y-1 max-w-[280px] lg:max-w-[360px]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white text-xs uppercase tracking-tight leading-snug line-clamp-1">
                {ev.title || "Untitled Masterclass"}
              </span>
            </div>

            {ev.summary && (
              <p className="text-[10px] text-zinc-400 line-clamp-1 leading-relaxed">
                {ev.summary}
              </p>
            )}

            <div className="flex items-center gap-2 text-[9px] text-zinc-500 font-mono">
              <span>ID: {ev.id}</span>
              {ev.meetingUrl && (
                <span className="text-emerald-400 flex items-center gap-0.5 border border-emerald-500/30 px-1 py-0.2 bg-emerald-950/20">
                  <Video className="w-2.5 h-2.5" />
                  MEET LINKED
                </span>
              )}
            </div>
          </div>
        );
      },
    }),

    // 2. Speaker & Format
    eventColumnHelper.accessor((row) => row.speaker, {
      id: "speaker",
      header: "Speaker & Format",
      enableSorting: true,
      cell: (info) => {
        const ev = info.row.original;
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-zinc-200 text-xs">
              <Mic className="w-3 h-3 text-[var(--color-plasma-orange)] shrink-0" />
              <span className="font-bold">{ev.speaker || "To Be Announced"}</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-zinc-400">
              <span className="uppercase border border-white/10 px-1.5 py-0.2 bg-black">
                {ev.format || "Session"}
              </span>
              <span className="flex items-center gap-0.5 text-zinc-500">
                <MapPin className="w-2.5 h-2.5" />
                {ev.location || "Online"}
              </span>
            </div>
          </div>
        );
      },
    }),

    // 3. Date & Schedule
    eventColumnHelper.accessor((row) => row.timestamp, {
      id: "timestamp",
      header: "Scheduled Date",
      enableSorting: true,
      cell: (info) => {
        const ev = info.row.original;
        const isUpcoming = ev.isUpcoming;
        return (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs text-white font-mono">
              <Calendar className="w-3 h-3 text-cyan-400 shrink-0" />
              <span>{ev.formattedDate || "Scheduled"}</span>
            </div>
            <div className="text-[9px] text-zinc-500 font-mono">
              {ev.timestamp > 0 ? (
                isUpcoming ? (
                  <span className="text-emerald-400 uppercase font-bold">Upcoming</span>
                ) : (
                  <span className="text-zinc-500 uppercase">Past Session</span>
                )
              ) : (
                <span className="text-amber-400 uppercase">TBD</span>
              )}
            </div>
          </div>
        );
      },
    }),

    // 4. Cost & Pricing
    eventColumnHelper.accessor((row) => (row.isFree ? 0 : row.cost), {
      id: "cost",
      header: "Tuition / Fee",
      enableSorting: true,
      cell: (info) => {
        const ev = info.row.original;
        if (ev.isFree) {
          return (
            <span className="px-2 py-0.5 border border-emerald-500/40 bg-emerald-950/20 text-emerald-400 text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" />
              Free Access
            </span>
          );
        }
        return (
          <div className="font-mono">
            <span className="text-sm font-bold text-[var(--color-plasma-orange)] tabular-nums">
              ₹{ev.cost}
            </span>
            <span className="text-[10px] text-zinc-500 ml-1 uppercase">{ev.currency || "INR"}</span>
          </div>
        );
      },
    }),

    // 5. Dynamic Seats Sold vs Capacity
    eventColumnHelper.accessor((row) => row.dynamicSeatsSold, {
      id: "seatsSold",
      header: "Enrolled / Capacity",
      enableSorting: true,
      cell: (info) => {
        const ev = info.row.original;
        const getBarColor = () => {
          if (ev.occupancyPct >= 85) return "bg-[var(--color-plasma-orange)]";
          if (ev.occupancyPct >= 50) return "bg-amber-400";
          return "bg-emerald-400";
        };

        return (
          <div className="space-y-1 w-32">
            <div className="flex justify-between items-center text-[10px] font-mono">
              <span className="font-bold text-white tabular-nums">
                {ev.dynamicSeatsSold} / {ev.capacity}
              </span>
              <span className="text-zinc-400">{ev.occupancyPct}%</span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-zinc-900 h-1.5 border border-white/10 overflow-hidden">
              <div
                className={`h-full ${getBarColor()}`}
                style={{ width: `${Math.max(4, ev.occupancyPct)}%` }}
              />
            </div>

            <div className="text-[9px] text-zinc-500 font-mono">
              {ev.openSeats > 0 ? (
                <span className="text-zinc-400">{ev.openSeats} seats open</span>
              ) : (
                <span className="text-rose-400 font-bold uppercase">Sold Out</span>
              )}
            </div>
          </div>
        );
      },
    }),

    // 6. Status Pill
    eventColumnHelper.accessor((row) => row.status, {
      id: "status",
      header: "Publish State",
      enableSorting: true,
      filterFn: (row, _columnId, filterValue) => {
        if (!filterValue || filterValue === "all") return true;
        const ev = row.original;
        if (filterValue === "published") return ev.status === "Published";
        if (filterValue === "draft") return ev.status === "Draft";
        if (filterValue === "paid") return !ev.isFree;
        if (filterValue === "free") return ev.isFree;
        return true;
      },
      cell: (info) => {
        const ev = info.row.original;
        if (ev.status === "Published") {
          return (
            <span className="px-2 py-0.5 border border-emerald-500/40 bg-emerald-950/20 text-emerald-400 text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              PUBLISHED
            </span>
          );
        }
        if (ev.status === "Draft") {
          return (
            <span className="px-2 py-0.5 border border-amber-500/40 bg-amber-950/20 text-amber-300 text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              DRAFT
            </span>
          );
        }
        return (
          <span className="px-2 py-0.5 border border-zinc-500/40 bg-zinc-900/40 text-zinc-400 text-[10px] uppercase font-bold tracking-wider">
            ARCHIVED
          </span>
        );
      },
    }),

    // 7. Actions
    eventColumnHelper.display({
      id: "actions",
      header: "Actions",
      cell: (info) => {
        const ev = info.row.original;
        return (
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => onInspect(ev)}
              className="px-2.5 py-1 border border-white/20 text-[10px] uppercase tracking-wider hover:border-white hover:bg-white hover:text-black text-zinc-300 transition-colors cursor-pointer inline-flex items-center gap-1 rounded-none font-mono"
              title="Inspect raw event JSON & credentials"
            >
              <Eye className="w-3 h-3" />
              <span>INSPECT</span>
            </button>
          </div>
        );
      },
    }),
  ]);
}
