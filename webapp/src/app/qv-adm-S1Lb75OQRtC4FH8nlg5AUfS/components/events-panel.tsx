"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  useTable,
  type SortingState,
  type PaginationState,
  type ColumnFiltersState,
} from "@tanstack/react-table";
import {
  Calendar,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import type { LiveEvent, LivePurchase, LiveUser } from "../types";
import {
  type EventsPanelProps,
  type CoalescedEvent,
  type EventStatusFilter,
  coalesceEvents,
  computeEventMetrics,
  eventsTableFeatures,
  getEventColumns,
  EventsToolbar,
  EventInspectModal,
} from "./events";

export type { LiveEvent, LivePurchase, LiveUser, EventsPanelProps, CoalescedEvent };

export function EventsPanel({
  events = [],
  purchases = [],
  users = [],
  isLoading = false,
  onInspectRecord,
  onInspectEvent,
  onRefresh,
}: EventsPanelProps) {
  // 1. Coalesce records with dynamic purchase counts and user profiles
  const coalescedData = useMemo(() => {
    return coalesceEvents(events, purchases, users);
  }, [events, purchases, users]);

  // 2. Metrics for toolbar
  const metrics = useMemo(() => {
    return computeEventMetrics(coalescedData);
  }, [coalescedData]);

  // 3. Filtering and pagination state
  const [statusFilter, setStatusFilter] = useState<EventStatusFilter>("all");
  const [globalFilter, setGlobalFilter] = useState<string>("");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "date", desc: false },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  // 4. Modal state for deep-inspecting an event
  const [selectedEvent, setSelectedEvent] = useState<CoalescedEvent | null>(null);

  const handleInspect = useCallback(
    (ev: CoalescedEvent) => {
      setSelectedEvent(ev);
      if (onInspectEvent) onInspectEvent(ev.raw);
    },
    [onInspectEvent]
  );

  // 5. Pre-filter by status category
  const filteredData = useMemo(() => {
    return coalescedData.filter((ev) => {
      if (statusFilter === "published") return ev.status === "Published";
      if (statusFilter === "draft") return ev.status === "Draft";
      if (statusFilter === "paid") return !ev.isFree;
      if (statusFilter === "free") return ev.isFree;
      return true;
    });
  }, [coalescedData, statusFilter]);

  // 6. TanStack columns
  const columns = useMemo(() => {
    return getEventColumns(handleInspect);
  }, [handleInspect]);

  // 7. TanStack Table instance
  const table = useTable<typeof eventsTableFeatures, CoalescedEvent>({
    features: eventsTableFeatures,
    data: filteredData,
    columns,
    state: {
      sorting,
      pagination,
      globalFilter,
      columnFilters,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onGlobalFilterChange: setGlobalFilter,
    onColumnFiltersChange: setColumnFilters,
    autoResetPageIndex: true,
    globalFilterFn: (row: { original: CoalescedEvent }, _columnId: string, filterValue: unknown) => {
      const q = String(filterValue || "").toLowerCase().trim();
      if (!q) return true;
      const ev = row.original;
      return (
        (ev.title || "").toLowerCase().includes(q) ||
        (ev.id || "").toLowerCase().includes(q) ||
        (ev.speaker || "").toLowerCase().includes(q) ||
        (ev.format || "").toLowerCase().includes(q) ||
        (ev.location || "").toLowerCase().includes(q)
      );
    },
  });

  // Export CSV handler
  const handleExportCsv = useCallback(() => {
    const rows = filteredData.map((ev) => ({
      ID: ev.id,
      Title: `"${(ev.title || "").replace(/"/g, '""')}"`,
      Date: ev.date || "TBD",
      Speaker: `"${(ev.speaker || "").replace(/"/g, '""')}"`,
      Format: ev.format,
      Cost: ev.isFree ? 0 : ev.cost,
      Currency: ev.currency,
      Capacity: ev.capacity,
      SeatsSold: ev.dynamicSeatsSold,
      OccupancyPct: `${ev.occupancyPct}%`,
      Status: ev.status,
    }));

    if (rows.length === 0) return;
    const headers = Object.keys(rows[0]).join(",");
    const csvContent = [headers, ...rows.map((r) => Object.values(r).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qv-events-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredData]);

  const totalFilteredRows = table.getFilteredRowModel().rows.length;

  return (
    <div className="space-y-6">
      {/* Events Metric & Filter Toolbar */}
      <EventsToolbar
        metrics={metrics}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        globalFilter={globalFilter}
        onGlobalFilterChange={setGlobalFilter}
        onRefresh={onRefresh}
        isLoading={isLoading}
        onExportCsv={handleExportCsv}
        filteredCount={filteredData.length}
      />

      {/* TanStack Table Render */}
      <div className="border border-white/10 bg-black/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-white/10 bg-white/[0.03]">
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sortDir = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                        className={`p-3 text-[10px] font-mono uppercase tracking-wider text-zinc-400 ${
                          canSort ? "cursor-pointer hover:text-white select-none" : ""
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <table.FlexRender header={header} />
                          {canSort && (
                            <span className="text-zinc-600">
                              {sortDir === "asc" ? (
                                <ArrowUp className="w-3 h-3 text-[var(--color-plasma-orange)]" />
                              ) : sortDir === "desc" ? (
                                <ArrowDown className="w-3 h-3 text-[var(--color-plasma-orange)]" />
                              ) : (
                                <ArrowUpDown className="w-3 h-3" />
                              )}
                            </span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="p-8 text-center text-zinc-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Calendar className="w-6 h-6 text-zinc-600" />
                      <span>No events found matching current criteria.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row: any) => (
                  <tr
                    key={row.id}
                    onClick={() => handleInspect(row.original)}
                    className="hover:bg-white/[0.04] transition-colors cursor-pointer group"
                  >
                    {row.getAllCells().map((cell: any) => (
                      <td key={cell.id} className="p-3 align-middle">
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalFilteredRows > 0 && (
          <div className="p-3 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs bg-black/60">
            <div className="text-zinc-500 font-mono text-[11px]">
              Showing{" "}
              <span className="text-white font-bold">
                {pagination.pageIndex * pagination.pageSize + 1}
              </span>{" "}
              to{" "}
              <span className="text-white font-bold">
                {Math.min(
                  (pagination.pageIndex + 1) * pagination.pageSize,
                  totalFilteredRows
                )}
              </span>{" "}
              of <span className="text-white font-bold">{totalFilteredRows}</span> sessions
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-zinc-400 text-[11px]">
                <span>Rows per page:</span>
                <select
                  value={pagination.pageSize}
                  onChange={(e) => {
                    const size = Number(e.target.value);
                    setPagination((prev) => ({ ...prev, pageSize: size, pageIndex: 0 }));
                  }}
                  className="bg-black border border-white/20 text-white px-2 py-1 text-xs focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none cursor-pointer"
                >
                  {[5, 10, 20, 50].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => table.setPageIndex(0)}
                  disabled={!table.getCanPreviousPage()}
                  className="p-1.5 border border-white/20 text-zinc-300 hover:text-white hover:border-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  title="First Page"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  className="p-1.5 border border-white/20 text-zinc-300 hover:text-white hover:border-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  title="Previous Page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>

                <span className="px-2 text-[11px] text-zinc-400">
                  Page <span className="text-white font-bold">{pagination.pageIndex + 1}</span> of{" "}
                  <span className="text-white font-bold">{table.getPageCount()}</span>
                </span>

                <button
                  type="button"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  className="p-1.5 border border-white/20 text-zinc-300 hover:text-white hover:border-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  title="Next Page"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                  disabled={!table.getCanNextPage()}
                  className="p-1.5 border border-white/20 text-zinc-300 hover:text-white hover:border-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  title="Last Page"
                >
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Inspect / Attendee Ledger Modal */}
      {selectedEvent && (
        <EventInspectModal
          event={selectedEvent}
          purchases={purchases}
          users={users}
          onClose={() => setSelectedEvent(null)}
          onInspectRaw={onInspectRecord}
        />
      )}
    </div>
  );
}
