"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  tableFeatures,
  useTable,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  createPaginatedRowModel,
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  type SortingState,
  type PaginationState,
  type ColumnFiltersState,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  Download,
  CheckCircle2,
  Clock,
  Zap,
  X,
  Shield,
  Calendar,
  Eye,
  RefreshCw,
  Copy,
  Check,
} from "lucide-react";

export interface LiveUser {
  id: string;
  uid: string;
  userId?: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  lastLoginAt: string;
  isActive: boolean;
  isCurrent: boolean;
  hasPaidPlan: boolean;
  purchasedPlans: string[];
  registeredEvents: string[];
  raw?: Record<string, unknown>;
}

export interface UsersTableProps {
  users: LiveUser[];
  isLoading?: boolean;
  onInspectUser?: (user: LiveUser) => void;
  onRefresh?: () => void;
}

export type UserStatusFilterOption = "all" | "active" | "current" | "paid" | "free";

// Configure TanStack Table features statically outside render loop
const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});

const columnHelper = createColumnHelper<typeof features, LiveUser>();

function formatDateTime(val?: string | null): string {
  if (!val) return "—";
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    const dtf = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = dtf.formatToParts(d);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
    return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")} IST`;
  } catch {
    return val;
  }
}

export function UsersTable({
  users,
  isLoading = false,
  onInspectUser,
  onRefresh,
}: UsersTableProps) {
  // TanStack Table State
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);
  const [globalFilter, setGlobalFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<UserStatusFilterOption>("all");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2000);
  };

  // Calculate status counts directly from input users
  const statusCounts = useMemo(() => {
    let active = 0;
    let current = 0;
    let paid = 0;
    let free = 0;

    for (const u of users) {
      if (u.isActive) active++;
      if (u.isCurrent) current++;
      const hasPlan = u.hasPaidPlan || (u.purchasedPlans && u.purchasedPlans.length > 0);
      if (hasPlan) {
        paid++;
      } else {
        free++;
      }
    }

    return {
      all: users.length,
      active,
      current,
      paid,
      free,
    };
  }, [users]);

  // Translate statusFilter to TanStack columnFilters
  const columnFilters = useMemo<ColumnFiltersState>(() => {
    if (statusFilter === "all") return [];
    return [{ id: "status", value: statusFilter }];
  }, [statusFilter]);

  // Define Columns
  const columns = useMemo(
    () =>
      columnHelper.columns([
      columnHelper.accessor((row) => row.name, {
        id: "name",
        header: "User Identity",
        enableSorting: true,
        cell: (info) => {
          const user = info.row.original;
          const uid = user.userId || user.uid || user.id;
          const isCopied = copiedKey === `user_${user.id}`;
          const rawName =
            user.name &&
            user.name.toLowerCase() !== "anonymous disciple" &&
            user.name.toLowerCase() !== "unnamed disciple" &&
            user.name.toLowerCase() !== "anonymous user"
              ? user.name
              : "";
          const displayName =
            rawName ||
            (user.email ? user.email.split("@")[0] : uid ? `User ${uid.slice(0, 8)}` : "Student");

          return (
            <div className="space-y-1">
              <div className="font-bold text-white text-xs tracking-tight flex items-center gap-1.5">
                <span>{displayName}</span>
                {user.isCurrent && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </div>
              <div className="flex items-center gap-1.5 font-mono">
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm border border-cyan-500/40 bg-cyan-950/30 text-cyan-300 text-[10px] font-bold tracking-tight truncate max-w-[170px]"
                  title={`User ID: ${uid}`}
                >
                  <span className="w-1 h-1 rounded-full bg-cyan-400 shrink-0" />
                  UID: {uid}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(uid, `user_${user.id}`)}
                  title="Copy User ID"
                  className="text-zinc-500 hover:text-cyan-300 transition-colors cursor-pointer p-0.5"
                >
                  {isCopied ? (
                    <Check className="w-2.5 h-2.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-2.5 h-2.5" />
                  )}
                </button>
              </div>
              <div className="text-[11px] text-zinc-300 font-mono flex flex-col">
                <span className="text-zinc-300">{user.email || "—"}</span>
                {user.phone && user.phone !== "—" && (
                  <span className="text-[10px] text-zinc-500">{user.phone}</span>
                )}
              </div>
            </div>
          );
        },
      }),

      columnHelper.accessor(
        (row) => {
          if (row.isCurrent) return 3;
          if (row.isActive) return 2;
          return 1;
        },
        {
          id: "status",
          header: "Activity Status",
          enableSorting: true,
          filterFn: (row, _columnId, filterValue) => {
            if (!filterValue || filterValue === "all") return true;
            const u = row.original;
            if (filterValue === "active") return u.isActive;
            if (filterValue === "current") return u.isCurrent;
            if (filterValue === "paid") {
              return u.hasPaidPlan || (u.purchasedPlans && u.purchasedPlans.length > 0);
            }
            if (filterValue === "free") {
              return !u.hasPaidPlan && (!u.purchasedPlans || u.purchasedPlans.length === 0);
            }
            return true;
          },
          cell: (info) => {
            const user = info.row.original;
            return (
              <div className="space-y-1">
                {user.isCurrent ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-emerald-500/50 bg-emerald-500/10 text-emerald-400 text-[10px] uppercase font-bold tracking-wider">
                    <Zap className="w-2.5 h-2.5 fill-emerald-400 text-emerald-400" />
                    Current (7d)
                  </span>
                ) : user.isActive ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-emerald-400/30 bg-emerald-950/30 text-emerald-300 text-[10px] uppercase font-bold tracking-wider">
                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                    Active (30d)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-zinc-700 bg-zinc-900/60 text-zinc-400 text-[10px] uppercase tracking-wider">
                    <Clock className="w-2.5 h-2.5 text-zinc-500" />
                    Idle
                  </span>
                )}
                {user.lastLoginAt && (
                  <div className="text-[9px] text-zinc-500 font-mono tracking-tight">
                    Seen: {formatDateTime(user.lastLoginAt)}
                  </div>
                )}
              </div>
            );
          },
        }
      ),

      columnHelper.accessor(
        (row) =>
          row.hasPaidPlan || (row.purchasedPlans && row.purchasedPlans.length > 0)
            ? row.purchasedPlans?.[0] || "Paid"
            : "Free",
        {
          id: "entitlements",
          header: "Entitlements",
          enableSorting: true,
          cell: (info) => {
            const user = info.row.original;
            const hasPaid =
              user.hasPaidPlan || (user.purchasedPlans && user.purchasedPlans.length > 0);
            const eventsCount = (user.registeredEvents || []).length;

            return (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1">
                  {hasPaid ? (
                    (user.purchasedPlans && user.purchasedPlans.length > 0
                      ? user.purchasedPlans
                      : ["Paid Plan"]
                    ).map((plan, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2 py-0.5 border border-[var(--color-plasma-orange)]/50 bg-[var(--color-plasma-orange)]/10 text-[var(--color-plasma-orange)] text-[10px] uppercase font-bold tracking-wider"
                      >
                        <Shield className="w-2.5 h-2.5" />
                        {plan}
                      </span>
                    ))
                  ) : (
                    <span className="px-2 py-0.5 border border-white/10 text-zinc-500 text-[10px] uppercase tracking-wider">
                      Free Account
                    </span>
                  )}
                </div>

                <div className="text-[10px] text-zinc-400 flex items-center gap-1 font-mono">
                  <Calendar className="w-2.5 h-2.5 text-zinc-500" />
                  <span className="tabular-nums font-semibold text-zinc-300">
                    {eventsCount}
                  </span>{" "}
                  {eventsCount === 1 ? "event" : "events"} registered
                </div>
              </div>
            );
          },
        }
      ),

      columnHelper.accessor((row) => row.createdAt, {
        id: "createdAt",
        header: "Registration",
        enableSorting: true,
        sortFn: (rowA, rowB) => {
          const tA = rowA.original.createdAt ? new Date(rowA.original.createdAt).getTime() : 0;
          const tB = rowB.original.createdAt ? new Date(rowB.original.createdAt).getTime() : 0;
          return tA - tB;
        },
        cell: (info) => {
          const val = info.getValue();
          return (
            <div className="text-zinc-300 text-[11px] font-mono tabular-nums">
              {formatDateTime(val)}
            </div>
          );
        },
      }),

      columnHelper.accessor((row) => row.lastLoginAt, {
        id: "lastLoginAt",
        header: "Last Login",
        enableSorting: true,
        sortFn: (rowA, rowB) => {
          const tA = rowA.original.lastLoginAt ? new Date(rowA.original.lastLoginAt).getTime() : 0;
          const tB = rowB.original.lastLoginAt ? new Date(rowB.original.lastLoginAt).getTime() : 0;
          return tA - tB;
        },
        cell: (info) => {
          const val = info.getValue();
          return (
            <div className="text-[11px] font-mono tabular-nums">
              {val ? (
                <span className="text-zinc-300">{formatDateTime(val)}</span>
              ) : (
                <span className="text-zinc-600 uppercase">Never</span>
              )}
            </div>
          );
        },
      }),

      columnHelper.display({
        id: "actions",
        header: "Actions",
        cell: (info) => {
          const user = info.row.original;
          return (
            <div className="text-right">
              <button
                type="button"
                onClick={() => onInspectUser?.(user)}
                className="px-2.5 py-1 border border-white/20 text-[10px] uppercase tracking-wider hover:border-white hover:bg-white hover:text-black text-zinc-300 transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-none font-mono"
              >
                <Eye className="w-3 h-3" />
                Inspect Record
              </button>
            </div>
          );
        },
      }),
    ]),
    [onInspectUser, copiedKey]
  );

  // Global Multi-field filter implementation
  const globalFilterFn = useCallback(
    (row: { original: LiveUser }, _columnId: string, filterValue: unknown) => {
      if (!filterValue) return true;
      const q = String(filterValue).toLowerCase().trim();
      const u = row.original;
      const uid = (u.userId || u.uid || u.id || "").toLowerCase();
      return (
        uid.includes(q) ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q) ||
        (u.purchasedPlans || []).some((p) => p.toLowerCase().includes(q))
      );
    },
    []
  );

  // TanStack Table Instance
  const table = useTable({
    features,
    columns,
    data: users,
    state: {
      sorting,
      globalFilter,
      columnFilters,
      pagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    globalFilterFn,
    autoResetPageIndex: true,
  });

  // Export to CSV with full RFC 4180 conformity
  const handleExportCsv = useCallback(() => {
    const rowsToExport = table.getPrePaginatedRowModel().rows;
    if (!rowsToExport.length) return;

    const headers = [
      "UID",
      "Name",
      "Email",
      "Phone",
      "ActivityStatus",
      "IsCurrent",
      "HasPaidPlan",
      "PurchasedPlans",
      "EventsCount",
      "CreatedAt",
      "LastLoginAt",
    ];

    const escapeCsv = (val: unknown): string => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvLines = rowsToExport.map((r) => {
      const u = r.original;
      return [
        escapeCsv(u.uid),
        escapeCsv(u.name),
        escapeCsv(u.email),
        escapeCsv(u.phone),
        escapeCsv(u.isCurrent ? "Current" : u.isActive ? "Active" : "Idle"),
        escapeCsv(u.isCurrent ? "YES" : "NO"),
        escapeCsv(
          u.hasPaidPlan || (u.purchasedPlans && u.purchasedPlans.length > 0) ? "YES" : "NO"
        ),
        escapeCsv((u.purchasedPlans || []).join("; ")),
        escapeCsv((u.registeredEvents || []).length),
        escapeCsv(u.createdAt),
        escapeCsv(u.lastLoginAt),
      ].join(",");
    });

    // Add UTF-8 BOM so Excel decodes international text properly
    const csvContent = "\uFEFF" + [headers.join(","), ...csvLines].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `quantum-veda-users-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [table]);

  const totalFilteredRows = table.getPrePaginatedRowModel().rows.length;
  const pageIndex = table.state.pagination.pageIndex;
  const pageSize = table.state.pagination.pageSize;
  const pageCount = table.getPageCount();
  const startRow = totalFilteredRows === 0 ? 0 : pageIndex * pageSize + 1;
  const endRow = Math.min((pageIndex + 1) * pageSize, totalFilteredRows);

  return (
    <div className="space-y-4 font-mono text-white">
      {/* ==================================================== */}
      {/* TACTILE CONTROL BAR: STATUS FILTERS & GLOBAL SEARCH */}
      {/* ==================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border border-white/10 p-3 bg-white/[0.02]">
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: `ALL (${statusCounts.all})` },
              { id: "active", label: `ACTIVE (${statusCounts.active})` },
              { id: "current", label: `CURRENT (${statusCounts.current})` },
              { id: "paid", label: `PAID PLAN (${statusCounts.paid})` },
              { id: "free", label: `FREE (${statusCounts.free})` },
            ] as const
          ).map((tab) => {
            const isSelected = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-[11px] uppercase tracking-wider border rounded-none cursor-pointer transition-all duration-150 ${
                  isSelected
                    ? "border-[var(--color-plasma-orange)] bg-[var(--color-plasma-orange)]/15 text-white font-bold shadow-[0_0_12px_rgba(255,85,0,0.15)]"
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
          {/* Global Fuzzy Search Box */}
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={globalFilter ?? ""}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="SEARCH USERS (NAME, EMAIL, UID, PHONE)..."
              className="bg-black border border-white/20 pl-8 pr-8 py-1.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none w-64 md:w-80 tracking-tight transition-colors"
            />
            {globalFilter && (
              <button
                type="button"
                onClick={() => setGlobalFilter("")}
                className="absolute right-2.5 text-zinc-500 hover:text-white p-0.5 cursor-pointer"
                title="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Optional Refresh Button */}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              title="Refresh Users Data"
              className="px-2.5 py-1.5 border border-white/20 text-xs hover:border-white hover:bg-white hover:text-black transition-colors rounded-none cursor-pointer text-zinc-300 disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            </button>
          )}

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={totalFilteredRows === 0}
            className="px-3.5 py-1.5 border border-white/20 text-xs uppercase hover:bg-white hover:text-black transition-colors rounded-none cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 font-bold tracking-wider disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-white"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV ({totalFilteredRows})
          </button>
        </div>
      </div>

      {/* ==================================================== */}
      {/* DATA TABLE CONTAINER                                 */}
      {/* ==================================================== */}
      <div className="border border-white/10 bg-white/[0.02] overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-white/10 text-zinc-400 text-[10px] uppercase bg-black select-none"
              >
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const isSorted = header.column.getIsSorted();

                  return (
                    <th
                      key={header.id}
                      className={`py-3 px-4 font-mono font-bold tracking-wider ${
                        header.id === "actions" ? "text-right" : "text-left"
                      }`}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="group inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer text-inherit uppercase"
                        >
                          <table.FlexRender header={header} />
                          <span className="text-zinc-600 group-hover:text-white transition-colors">
                            {isSorted === "asc" ? (
                              <ArrowUp className="w-3 h-3 text-[var(--color-plasma-orange)]" />
                            ) : isSorted === "desc" ? (
                              <ArrowDown className="w-3 h-3 text-[var(--color-plasma-orange)]" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 opacity-40 group-hover:opacity-100" />
                            )}
                          </span>
                        </button>
                      ) : (
                        <div
                          className={
                            header.id === "actions"
                              ? "flex justify-end"
                              : "flex items-center"
                          }
                        >
                          <table.FlexRender header={header} />
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-white/5 hover:bg-white/[0.03] transition-colors"
              >
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className="py-3 px-4 align-top">
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}

            {/* Empty or Loading State */}
            {table.getRowModel().rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="py-16 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    {isLoading ? (
                      <>
                        <RefreshCw className="w-6 h-6 text-[var(--color-plasma-orange)] animate-spin" />
                        <span className="text-xs uppercase text-zinc-400 tracking-widest">
                          Loading user directory from Firebase...
                        </span>
                      </>
                    ) : (
                      <>
                        <div className="text-zinc-500 text-xs uppercase tracking-widest">
                          No user records match the selected criteria
                        </div>
                        {(globalFilter || statusFilter !== "all") && (
                          <button
                            type="button"
                            onClick={() => {
                              setGlobalFilter("");
                              setStatusFilter("all");
                            }}
                            className="mt-2 px-3 py-1 text-[11px] uppercase border border-white/20 text-zinc-300 hover:text-white hover:border-white transition-colors cursor-pointer"
                          >
                            Reset Search & Filters
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ==================================================== */}
      {/* PAGINATION TOOLBAR                                   */}
      {/* ==================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-white/10 p-3 bg-white/[0.02] text-xs text-zinc-400">
        {/* Record count indicator */}
        <div className="text-[11px] tracking-wider uppercase">
          Showing{" "}
          <span className="text-white font-bold tabular-nums">
            {startRow}
          </span>{" "}
          –{" "}
          <span className="text-white font-bold tabular-nums">
            {endRow}
          </span>{" "}
          of{" "}
          <span className="text-white font-bold tabular-nums">
            {totalFilteredRows}
          </span>{" "}
          records
          {totalFilteredRows !== users.length && (
            <span className="text-zinc-500 ml-1.5">
              (filtered from {users.length} total)
            </span>
          )}
        </div>

        {/* Page navigation controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Page size dropdown */}
          <div className="flex items-center gap-1.5 text-[11px] uppercase">
            <span className="text-zinc-500">Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              className="bg-black border border-white/20 text-white px-2 py-1 text-xs focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none cursor-pointer"
            >
              {[10, 20, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          {/* Page indicator */}
          <div className="text-[11px] uppercase px-2 text-zinc-400 tracking-wider">
            Page{" "}
            <span className="text-white font-bold tabular-nums">
              {pageIndex + 1}
            </span>{" "}
            of{" "}
            <span className="text-white font-bold tabular-nums">
              {Math.max(pageCount, 1)}
            </span>
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => table.firstPage()}
              disabled={!table.getCanPreviousPage()}
              title="First Page"
              className="p-1.5 border border-white/20 text-white hover:bg-white hover:text-black transition-colors rounded-none disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:bg-black disabled:hover:text-white cursor-pointer"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              title="Previous Page"
              className="p-1.5 border border-white/20 text-white hover:bg-white hover:text-black transition-colors rounded-none disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:bg-black disabled:hover:text-white cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              title="Next Page"
              className="p-1.5 border border-white/20 text-white hover:bg-white hover:text-black transition-colors rounded-none disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:bg-black disabled:hover:text-white cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => table.lastPage()}
              disabled={!table.getCanNextPage()}
              title="Last Page"
              className="p-1.5 border border-white/20 text-white hover:bg-white hover:text-black transition-colors rounded-none disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:bg-black disabled:hover:text-white cursor-pointer"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UsersTable;
