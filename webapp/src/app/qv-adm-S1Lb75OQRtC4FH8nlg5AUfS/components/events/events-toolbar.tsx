import React from "react";
import {
  Calendar,
  Users,
  IndianRupee,
  Video,
  Search,
  Download,
  CheckCircle2,
  Clock,
  RefreshCw,
  X,
} from "lucide-react";
import type { EventMetrics, EventStatusFilter } from "./events-types";

export interface EventsToolbarProps {
  metrics: EventMetrics;
  statusFilter: EventStatusFilter;
  onStatusFilterChange: (filter: EventStatusFilter) => void;
  globalFilter: string;
  onGlobalFilterChange: (val: string) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
  onExportCsv: () => void;
  filteredCount: number;
}

export function EventsToolbar({
  metrics,
  statusFilter,
  onStatusFilterChange,
  globalFilter,
  onGlobalFilterChange,
  onRefresh,
  isLoading = false,
  onExportCsv,
  filteredCount,
}: EventsToolbarProps) {
  const filterTabs: Array<{ id: EventStatusFilter; label: string }> = [
    { id: "all", label: `ALL (${metrics.total})` },
    { id: "published", label: `PUBLISHED (${metrics.publishedCount})` },
    { id: "draft", label: `DRAFTS (${metrics.draftCount})` },
    { id: "paid", label: `PAID (${metrics.paidCount})` },
    { id: "free", label: `FREE (${metrics.freeCount})` },
  ];

  return (
    <div className="space-y-4">
      {/* Top Header & Metrics Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-white/10 p-4 bg-white/[0.02]">
        <div>
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-[var(--color-plasma-orange)]" />
            <h2 className="text-xs font-bold text-white uppercase tracking-wider">
              SCHEDULED MASTERCLASSES & GUEST LECTURE SESSIONS
            </h2>
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">
            Dynamic TanStack-powered event registry tracking live registrations, attendee capacities, and gated session credentials.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] text-emerald-400 border border-emerald-500/30 bg-emerald-950/20 px-2.5 py-1 uppercase font-bold flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {metrics.publishedCount} Published Sessions
          </span>
        </div>
      </div>

      {/* Aggregate KPI Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="border border-white/10 p-3 bg-white/[0.02]">
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center gap-1">
            <Calendar className="w-3 h-3 text-[var(--color-plasma-orange)]" />
            <span>Total Events</span>
          </div>
          <div className="text-xl font-bold text-white mt-1 tabular-nums">
            {metrics.total} Sessions
          </div>
          <div className="text-[9px] text-zinc-500 mt-0.5">Database Registry</div>
        </div>

        <div className="border border-white/10 p-3 bg-white/[0.02]">
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>Published</span>
          </div>
          <div className="text-xl font-bold text-emerald-400 mt-1 tabular-nums">
            {metrics.publishedCount} Active
          </div>
          <div className="text-[9px] text-zinc-500 mt-0.5">Live on portal</div>
        </div>

        <div className="border border-white/10 p-3 bg-white/[0.02]">
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-400" />
            <span>Draft State</span>
          </div>
          <div className="text-xl font-bold text-amber-300 mt-1 tabular-nums">
            {metrics.draftCount} Drafts
          </div>
          <div className="text-[9px] text-zinc-500 mt-0.5">Pending publication</div>
        </div>

        <div className="border border-white/10 p-3 bg-white/[0.02]">
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center gap-1">
            <Users className="w-3 h-3 text-cyan-400" />
            <span>Seats Filled</span>
          </div>
          <div className="text-xl font-bold text-cyan-400 mt-1 tabular-nums">
            {metrics.totalSeatsSold} Seats
          </div>
          <div className="text-[9px] text-zinc-500 mt-0.5">Cross-referenced</div>
        </div>

        <div className="border border-white/10 p-3 bg-white/[0.02] col-span-2 md:col-span-1">
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center gap-1">
            <IndianRupee className="w-3 h-3 text-[var(--color-plasma-orange)]" />
            <span>Pricing Ratio</span>
          </div>
          <div className="text-xl font-bold text-white mt-1 tabular-nums">
            {metrics.paidCount}P / {metrics.freeCount}F
          </div>
          <div className="text-[9px] text-zinc-500 mt-0.5">Paid vs Free Unlocks</div>
        </div>
      </div>

      {/* Control Toolbar: Status Filter Buttons & Global Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border border-white/10 p-3 bg-white/[0.02]">
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => {
            const isSelected = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStatusFilterChange(tab.id)}
                className={`px-3 py-1.5 text-[11px] uppercase tracking-wider border rounded-none cursor-pointer transition-all duration-150 ${
                  isSelected
                    ? "border-[var(--color-plasma-orange)] bg-[var(--color-plasma-orange)]/15 text-white font-bold"
                    : "border-white/15 text-zinc-400 hover:text-white hover:border-white/40 bg-black/40"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & Actions Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Fuzzy Search Input */}
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={globalFilter ?? ""}
              onChange={(e) => onGlobalFilterChange(e.target.value)}
              placeholder="SEARCH SESSIONS (TITLE, SPEAKER, ID)..."
              className="bg-black border border-white/20 pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none w-64 md:w-80 tracking-tight transition-colors"
            />
            {globalFilter && (
              <button
                type="button"
                onClick={() => onGlobalFilterChange("")}
                className="absolute right-2.5 text-zinc-500 hover:text-white p-0.5 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={onExportCsv}
            disabled={filteredCount === 0}
            className="px-3.5 py-1.5 border border-white/20 text-xs uppercase hover:bg-white hover:text-black transition-colors rounded-none cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 font-bold tracking-wider disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" />
            <span>EXPORT CSV ({filteredCount})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
