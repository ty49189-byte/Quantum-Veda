"use client";

import React, { useMemo } from "react";
import {
  Search,
  Download,
  RefreshCw,
  X,
  Tag,
  CheckCircle,
  RotateCcw,
  AlertCircle,
  Layers,
} from "lucide-react";

export type PurchasesStatusFilterTab = "all" | "completed" | "free" | "refunded" | "failed";
export type PurchaseStatusFilterTab = PurchasesStatusFilterTab;

export interface PurchasesStatusCounts {
  all: number;
  completed: number;
  free: number;
  refunded: number;
  failed: number;
  totalRevenue?: number;
}

/**
 * Universal TanStack Table instance compatibility interface.
 * Matches TanStack Table v9 (`useTable`), TanStack Table v8 (`useReactTable`),
 * and custom table wrappers.
 */
export interface PurchasesTableInstance {
  setGlobalFilter?: (filter: any) => void;
  setPageIndex?: (pageIndex: number | ((prev: number) => number)) => void;
  setPageSize?: (pageSize: number) => void;
  firstPage?: () => void;
  previousPage?: () => void;
  nextPage?: () => void;
  lastPage?: () => void;
  getCanPreviousPage?: () => boolean;
  getCanNextPage?: () => boolean;
  getPageCount?: () => number;
  getRowCount?: () => number;
  getRowModel?: () => { rows: any[] };
  state?: {
    globalFilter?: any;
    pagination?: {
      pageIndex?: number;
      pageSize?: number;
    };
    [key: string]: any;
  };
  getState?: () => {
    globalFilter?: any;
    pagination?: {
      pageIndex?: number;
      pageSize?: number;
    };
    [key: string]: any;
  };
  [key: string]: any;
}

export interface PurchasesToolbarProps {
  /** Optional TanStack Table instance to bind with directly */
  table?: PurchasesTableInstance;

  /** Active status filter tab */
  statusTab?: PurchaseStatusFilterTab;

  /** Status tab change handler */
  onStatusTabChange?: (tab: PurchaseStatusFilterTab) => void;

  /** Status item count registry for tab badges */
  counts?: PurchasesStatusCounts | Partial<Record<PurchaseStatusFilterTab, number>>;

  /** Current global search filter text */
  globalFilter?: string;

  /** Global search filter change handler */
  onGlobalFilterChange?: (query: string) => void;

  /** Current page size for row count per page */
  pageSize?: number;

  /** Page size change handler */
  onPageSizeChange?: (pageSize: number) => void;

  /** Allowed page size options, defaults to [10, 25, 50, 100] */
  pageSizeOptions?: number[];

  /** Export CSV callback */
  onExportCsv?: () => void;

  /** Whether the CSV export button is disabled */
  isExportDisabled?: boolean;

  /** Refresh data callback */
  onRefresh?: () => void;

  /** Loading state for refresh spinner */
  isLoading?: boolean;

  /** Total filtered count (optional, can be inferred from table) */
  totalCount?: number;

  /** Search input placeholder */
  searchPlaceholder?: string;

  /** Optional additional CSS classes */
  className?: string;
}

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export function PurchasesToolbar({
  table,
  statusTab: propStatusTab,
  onStatusTabChange,
  counts = { all: 0, completed: 0, free: 0, refunded: 0, failed: 0 },
  globalFilter: propGlobalFilter,
  onGlobalFilterChange,
  pageSize: propPageSize,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onExportCsv,
  isExportDisabled: propIsExportDisabled,
  onRefresh,
  isLoading = false,
  totalCount: propTotalCount,
  searchPlaceholder = "Search by UID, email, order, plan, event...",
  className = "",
}: PurchasesToolbarProps) {
  // Resolve effective global filter value from props or table state
  const effectiveGlobalFilter: string = useMemo(() => {
    if (propGlobalFilter !== undefined) return propGlobalFilter;
    const t = table as any;
    if (t?.state?.globalFilter !== undefined) {
      return String(t.state.globalFilter || "");
    }
    if (typeof t?.getState === "function") {
      return String(t.getState().globalFilter || "");
    }
    return "";
  }, [propGlobalFilter, table]);

  // Resolve effective page size from props or table state
  const effectivePageSize: number = useMemo(() => {
    if (propPageSize !== undefined) return propPageSize;
    const t = table as any;
    if (t?.state?.pagination?.pageSize !== undefined) {
      return t.state.pagination.pageSize;
    }
    if (typeof t?.getState === "function") {
      return t.getState().pagination?.pageSize || 10;
    }
    return 10;
  }, [propPageSize, table]);

  // Handle global filter input change
  const handleFilterChange = (newValue: string) => {
    if (onGlobalFilterChange) {
      onGlobalFilterChange(newValue);
    }
    if (table?.setGlobalFilter) {
      table.setGlobalFilter(newValue);
    }
    // Auto reset page index to 0 when search query changes
    if (table?.setPageIndex) {
      table.setPageIndex(0);
    } else if (table?.firstPage) {
      table.firstPage();
    }
  };

  // Handle clearing filter
  const handleClearFilter = () => {
    handleFilterChange("");
  };

  // Handle status tab change
  const handleTabSelect = (tab: PurchaseStatusFilterTab) => {
    if (onStatusTabChange) {
      onStatusTabChange(tab);
    }
    // Tanstack table page reset
    if (table?.setPageIndex) {
      table.setPageIndex(0);
    } else if (table?.firstPage) {
      table.firstPage();
    }
  };

  // Handle page size change
  const handlePageSizeSelect = (newSize: number) => {
    if (onPageSizeChange) {
      onPageSizeChange(newSize);
    }
    if (table?.setPageSize) {
      table.setPageSize(newSize);
    }
    if (table?.setPageIndex) {
      table.setPageIndex(0);
    } else if (table?.firstPage) {
      table.firstPage();
    }
  };

  // Determine export disabled state
  const isExportDisabled = useMemo(() => {
    if (propIsExportDisabled !== undefined) return propIsExportDisabled;
    if (propTotalCount !== undefined) return propTotalCount === 0;
    if (table && typeof table.getRowCount === "function") {
      return table.getRowCount() === 0;
    }
    return false;
  }, [propIsExportDisabled, propTotalCount, table]);

  // Tab definitions with count badges and semantic icons
  const tabs: Array<{
    id: PurchaseStatusFilterTab;
    label: string;
    count: number;
    icon: React.ReactNode;
    badgeStyle: string;
    activeStyle: string;
  }> = [
    {
      id: "all",
      label: "All",
      count: counts.all ?? 0,
      icon: <Layers className="w-3 h-3 shrink-0" />,
      badgeStyle: "bg-white/10 text-zinc-300 border-white/20",
      activeStyle: "border-[var(--color-plasma-orange)] bg-[var(--color-plasma-orange)]/15 text-white font-bold",
    },
    {
      id: "completed",
      label: "Completed",
      count: counts.completed ?? 0,
      icon: <CheckCircle className="w-3 h-3 text-emerald-400 shrink-0" />,
      badgeStyle: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
      activeStyle: "border-emerald-500 bg-emerald-950/40 text-emerald-200 font-bold",
    },
    {
      id: "free",
      label: "Free Unlocked",
      count: counts.free ?? 0,
      icon: <Tag className="w-3 h-3 text-cyan-400 shrink-0" />,
      badgeStyle: "bg-cyan-500/10 text-cyan-300 border-cyan-500/30",
      activeStyle: "border-cyan-500 bg-cyan-950/40 text-cyan-200 font-bold",
    },
    {
      id: "refunded",
      label: "Refunded",
      count: counts.refunded ?? 0,
      icon: <RotateCcw className="w-3 h-3 text-purple-400 shrink-0" />,
      badgeStyle: "bg-purple-500/10 text-purple-300 border-purple-500/30",
      activeStyle: "border-purple-500 bg-purple-950/40 text-purple-200 font-bold",
    },
    {
      id: "failed",
      label: "Failed",
      count: counts.failed ?? 0,
      icon: <AlertCircle className="w-3 h-3 text-rose-400 shrink-0" />,
      badgeStyle: "bg-rose-500/10 text-rose-300 border-rose-500/30",
      activeStyle: "border-rose-500 bg-rose-950/40 text-rose-200 font-bold",
    },
  ];

  return (
    <div
      className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 border border-white/10 p-3 bg-white/[0.02] relative font-mono select-none ${className}`}
    >
      {/* Machined corner notch decoration */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-[var(--color-plasma-orange)]" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-white/20" />

      {/* 1. Status Filter Tabs with Count Badges */}
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Purchase status filter tabs">
        {tabs.map((tab) => {
          const isActive = (propStatusTab || "all") === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabSelect(tab.id)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-wider border rounded-none cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                isActive
                  ? tab.activeStyle
                  : "border-white/15 text-zinc-400 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {/* Count Badge */}
              <span
                className={`ml-1 px-1.5 py-0.5 text-[10px] tabular-nums font-mono border font-semibold ${
                  isActive ? "bg-black/60 border-white/30 text-white" : tab.badgeStyle
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 2. Global Search, Active Query Badge, Page Size, CSV Export, and Refresh */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Active Query Badge */}
        {effectiveGlobalFilter && (
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 bg-cyan-950/60 border border-cyan-500/50 text-cyan-300 text-[10px] font-mono animate-in fade-in duration-150"
            role="status"
            aria-live="polite"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0 animate-pulse" />
            <span className="text-zinc-400 uppercase text-[9px] tracking-wider">UID / Query:</span>
            <span className="font-bold truncate max-w-[160px] text-white">
              &quot;{effectiveGlobalFilter}&quot;
            </span>
            <button
              type="button"
              onClick={handleClearFilter}
              className="text-cyan-400 hover:text-white ml-0.5 p-0.5 cursor-pointer transition-colors"
              title="Clear active search filter"
              aria-label="Clear active search filter"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Global Search Input with Search Icon and Clear Button */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={effectiveGlobalFilter}
            onChange={(e) => handleFilterChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Search purchases"
            className="bg-black border border-white/20 pl-8 pr-7 py-1.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none w-56 sm:w-64 md:w-72 font-mono transition-colors"
          />
          {effectiveGlobalFilter && (
            <button
              type="button"
              onClick={handleClearFilter}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-0.5 cursor-pointer transition-colors"
              title="Clear search input"
              aria-label="Clear search input"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Page Size Selector */}
        <div className="flex items-center gap-1.5 text-[11px] font-mono border border-white/10 px-2 py-1 bg-black/40">
          <span className="text-zinc-500 uppercase text-[10px] tracking-wider">Rows:</span>
          <select
            value={effectivePageSize}
            onChange={(e) => handlePageSizeSelect(Number(e.target.value))}
            aria-label="Rows per page"
            className="bg-black border border-white/20 px-1.5 py-0.5 text-white text-[11px] rounded-none focus:outline-none focus:border-[var(--color-plasma-orange)] font-mono cursor-pointer"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        {/* CSV Export Button */}
        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            disabled={isExportDisabled}
            className="px-3 py-1.5 border border-white/20 text-xs uppercase hover:bg-white hover:text-black transition-colors rounded-none cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed font-mono"
            title="Export filtered records to CSV"
            aria-label="Export filtered records to CSV"
          >
            <Download className="w-3 h-3" />
            <span>Export CSV</span>
          </button>
        )}

        {/* Refresh Button */}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="p-1.5 border border-white/20 text-zinc-400 hover:text-white hover:border-white transition-colors cursor-pointer rounded-none disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center"
            title="Refresh purchases data"
            aria-label="Refresh purchases data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[var(--color-plasma-orange)]" : ""}`} />
          </button>
        )}
      </div>
    </div>
  );
}

export default PurchasesToolbar;
