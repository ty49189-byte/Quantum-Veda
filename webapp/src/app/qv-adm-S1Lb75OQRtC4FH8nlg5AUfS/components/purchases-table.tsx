"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  useTable,
  type SortingState,
  type PaginationState,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  AlertCircle,
  Receipt,
  CreditCard,
  Tag,
  RotateCcw,
} from "lucide-react";
import {
  formatInr,
  safeIncludes,
  copyToClipboard,
} from "./shared/admin-utils";
import {
  type LivePurchase,
  type PurchaseRow,
  type PurchasesTableProps,
  type PurchaseStatusFilterTab,
  type NormalizedStatus,
  getPurchaseAmount,
  getPurchaseCurrency,
  getNormalizedStatus,
  formatDateTime,
} from "./purchases/purchases-types";
import {
  purchasesFeatures as features,
  usePurchasesColumns,
  getPurchasesColumns,
  createPurchasesColumns,
} from "./purchases/purchases-columns";
import { PurchasesToolbar } from "./purchases/purchases-toolbar";
import { PurchaseInspectModal } from "./purchases/purchase-inspect-modal";

export type {
  LivePurchase,
  PurchaseRow,
  PurchasesTableProps,
  PurchaseStatusFilterTab,
  NormalizedStatus,
};

export {
  getPurchaseAmount,
  getPurchaseCurrency,
  getNormalizedStatus,
  formatDateTime,
  getPurchasesColumns,
  createPurchasesColumns,
  PurchasesToolbar,
  PurchaseInspectModal,
};

export function PurchasesTable({
  purchases = [],
  isLoading = false,
  onInspectPurchase,
  onRefresh,
}: PurchasesTableProps) {
  // Navigation & Filter state
  const [statusTab, setStatusTab] = useState<PurchaseStatusFilterTab>("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "purchasedAt", desc: true },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // Built-in Inspect Modal State
  const [activeInspectPurchase, setActiveInspectPurchase] = useState<LivePurchase | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Copy to clipboard helper
  const handleCopy = useCallback((text: string, key: string) => {
    copyToClipboard(text, { key, onNotify: setCopiedKey, durationMs: 2000 });
  }, []);

  // Inspect click handler
  const handleInspect = useCallback(
    (purchase: LivePurchase) => {
      if (onInspectPurchase) {
        onInspectPurchase(purchase);
      }
      setActiveInspectPurchase(purchase);
    },
    [onInspectPurchase]
  );

  // Compute status counts for tabs and KPI strip
  const counts = useMemo(() => {
    let completed = 0;
    let free = 0;
    let refunded = 0;
    let failed = 0;
    let totalRevenue = 0;

    for (const p of purchases) {
      const norm = getNormalizedStatus(p);
      const amt = getPurchaseAmount(p);

      if (norm === "completed") {
        completed++;
        totalRevenue += amt;
      } else if (norm === "free") {
        free++;
      } else if (norm === "refunded") {
        refunded++;
      } else if (norm === "failed") {
        failed++;
      }
    }

    return {
      all: purchases.length,
      completed,
      free,
      refunded,
      failed,
      totalRevenue,
    };
  }, [purchases]);

  // Filter purchases by status tab
  const tabFilteredPurchases = useMemo(() => {
    if (statusTab === "all") return purchases;
    return purchases.filter((p) => getNormalizedStatus(p) === statusTab);
  }, [purchases, statusTab]);

  // Define Columns using decomposed hook
  const columns = usePurchasesColumns({
    copiedKey,
    handleCopy,
    handleInspect,
    setGlobalFilter,
  });

  // Global search filter across multiple fields
  const globalFilterFn = useCallback(
    (row: { original: LivePurchase }, _columnId: string, filterValue: unknown) => {
      if (!filterValue) return true;
      const q = String(filterValue);
      const p = row.original;
      const userId = p.userId || p.customer?.userId || (p.raw?.userId as string) || "";
      const userEmail = p.userEmail || p.customer?.email || "";
      const userName = p.userName || p.customer?.name || "";
      const userPhone = p.customer?.contact || p.userPhone || (p.raw?.phone as string) || "";
      const orderId = p.orderId || p.id || "";
      const paymentId = p.paymentId || "";
      const itemName = p.itemName || "";
      const planId = p.planId || (p.raw?.planId as string) || "";
      const eventId = p.eventId || (p.raw?.eventId as string) || "";
      const itemType = p.itemType || "";
      const status = p.status || "";

      return (
        safeIncludes(userId, q) ||
        safeIncludes(userEmail, q) ||
        safeIncludes(userName, q) ||
        safeIncludes(userPhone, q) ||
        safeIncludes(orderId, q) ||
        safeIncludes(paymentId, q) ||
        safeIncludes(itemName, q) ||
        safeIncludes(planId, q) ||
        safeIncludes(eventId, q) ||
        safeIncludes(itemType, q) ||
        safeIncludes(status, q)
      );
    },
    []
  );

  // TanStack Table Instance
  const table = useTable({
    features,
    columns,
    data: tabFilteredPurchases,
    state: {
      sorting,
      globalFilter,
      pagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    globalFilterFn,
    autoResetPageIndex: true,
  });

  // Export current table view as CSV
  const handleExportCsv = useCallback(() => {
    const rows = table.getRowModel().rows;
    if (!rows.length) return;

    const headers = [
      "Order ID",
      "Payment ID",
      "User ID",
      "Customer Email",
      "Customer Name",
      "Customer Phone",
      "Item Name",
      "Item Type",
      "Plan ID",
      "Event ID",
      "Amount",
      "Currency",
      "Status",
      "Purchased At",
    ];

    const csvRows = rows.map((r) => {
      const p = r.original;
      return [
        `"${p.orderId || p.id}"`,
        `"${p.paymentId || ""}"`,
        `"${p.userId || p.customer?.userId || ""}"`,
        `"${p.userEmail || p.customer?.email || ""}"`,
        `"${(p.userName || p.customer?.name || "").replace(/"/g, '""')}"`,
        `"${p.customer?.contact || p.userPhone || ""}"`,
        `"${(p.itemName || "").replace(/"/g, '""')}"`,
        `"${p.itemType || ""}"`,
        `"${p.planId || ""}"`,
        `"${p.eventId || ""}"`,
        getPurchaseAmount(p),
        `"${getPurchaseCurrency(p)}"`,
        `"${getNormalizedStatus(p)}"`,
        `"${p.purchasedAt || p.createdAt || ""}"`,
      ].join(",");
    });

    const csvContent =
      "data:text/csv;charset=utf-8," + [headers.join(","), ...csvRows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `quantum-veda-purchases-${statusTab}-${Date.now()}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [table, statusTab]);

  const totalFilteredCount = table.getRowCount();
  const pageIndex = table.state.pagination.pageIndex;
  const pageSize = table.state.pagination.pageSize;
  const pageCount = table.getPageCount();
  const startRow = totalFilteredCount === 0 ? 0 : pageIndex * pageSize + 1;
  const endRow = Math.min((pageIndex + 1) * pageSize, totalFilteredCount);

  return (
    <div className="space-y-4 font-mono select-none">
      {/* KPI Ribbon Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="border border-white/10 p-3.5 bg-white/[0.02] relative">
          <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-white/40" />
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center justify-between">
            <span>TOTAL ORDERS</span>
            <Receipt className="w-3.5 h-3.5 text-zinc-500" />
          </div>
          <div className="text-xl font-bold text-white mt-1 tabular-nums">
            {counts.all}
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">Database audit registry</div>
        </div>

        <div className="border border-white/10 p-3.5 bg-white/[0.02] relative">
          <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-emerald-400/60" />
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center justify-between">
            <span>GROSS SETTLED</span>
            <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-emerald-400 mt-1 tabular-nums">
            {formatInr(counts.totalRevenue)}
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">
            {counts.completed} paid transactions
          </div>
        </div>

        <div className="border border-white/10 p-3.5 bg-white/[0.02] relative">
          <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-cyan-400/60" />
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center justify-between">
            <span>FREE UNLOCKED</span>
            <Tag className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="text-xl font-bold text-cyan-400 mt-1 tabular-nums">
            {counts.free}
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">Zero-fee enrollments</div>
        </div>

        <div className="border border-white/10 p-3.5 bg-white/[0.02] relative">
          <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-purple-400/60" />
          <div className="text-[10px] text-zinc-400 uppercase tracking-widest flex items-center justify-between">
            <span>REFUNDED / FAILED</span>
            <RotateCcw className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-xl font-bold text-purple-300 mt-1 tabular-nums">
            {counts.refunded + counts.failed}
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">
            {counts.refunded} refunded • {counts.failed} failed
          </div>
        </div>
      </div>

      {/* Control Matrix Toolbar */}
      <PurchasesToolbar
        table={table}
        statusTab={statusTab}
        onStatusTabChange={(tab) => {
          setStatusTab(tab);
          table.setPageIndex(0);
        }}
        counts={counts}
        globalFilter={globalFilter}
        onGlobalFilterChange={setGlobalFilter}
        pageSize={pagination.pageSize}
        onPageSizeChange={(newSize) => {
          setPagination((prev) => ({ ...prev, pageSize: newSize, pageIndex: 0 }));
        }}
        onExportCsv={handleExportCsv}
        isExportDisabled={table.getRowModel().rows.length === 0}
        onRefresh={onRefresh}
        isLoading={isLoading}
      />

      {/* TanStack Table View */}
      <div className="border border-white/10 overflow-x-auto bg-black/40">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-white/10 bg-white/[0.04] text-[10px] text-zinc-400 uppercase font-mono"
              >
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sortDir = header.column.getIsSorted();

                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={`py-3 px-4 tracking-wider select-none ${
                        canSort
                          ? "cursor-pointer hover:bg-white/[0.04] transition-colors"
                          : ""
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <table.FlexRender header={header} />
                        {canSort && (
                          <span className="inline-flex items-center">
                            {sortDir === "asc" ? (
                              <ArrowUp className="w-3 h-3 text-[var(--color-plasma-orange)]" />
                            ) : sortDir === "desc" ? (
                              <ArrowDown className="w-3 h-3 text-[var(--color-plasma-orange)]" />
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-zinc-600 hover:text-zinc-400" />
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
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-white/5 hover:bg-white/[0.03] transition-colors"
              >
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className="py-3 px-4 align-middle">
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}

            {/* Empty State */}
            {table.getRowModel().rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-16 text-center text-zinc-500 text-xs border-b border-white/5"
                >
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <AlertCircle className="w-6 h-6 text-zinc-600 mb-1" />
                    <div className="uppercase tracking-widest text-zinc-400 font-bold">
                      {isLoading
                        ? "SYNCHRONIZING TRANSACTIONS FROM FIRESTORE..."
                        : "NO TRANSACTIONS MATCH QUERY"}
                    </div>
                    {globalFilter && (
                      <p className="text-[11px] text-zinc-600">
                        Try resetting your search query: &ldquo;{globalFilter}&rdquo;
                      </p>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border border-white/10 p-3 bg-white/[0.02] text-xs text-zinc-400">
        <div className="flex items-center gap-2 text-[11px]">
          <span>
            Showing <strong className="text-white font-mono">{startRow}</strong> to{" "}
            <strong className="text-white font-mono">{endRow}</strong> of{" "}
            <strong className="text-white font-mono">{totalFilteredCount}</strong> records
          </span>
          {tabFilteredPurchases.length !== purchases.length && (
            <span className="text-zinc-500">
              (filtered from {purchases.length} total)
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Page size selector */}
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-zinc-500 uppercase">Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              aria-label="Rows per page"
              className="bg-black border border-white/20 px-2 py-1 text-white text-[11px] rounded-none focus:outline-none focus:border-[var(--color-plasma-orange)] font-mono cursor-pointer"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          {/* Page indicator & Navigation buttons */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-zinc-400 mr-2 font-mono">
              Page <strong className="text-white">{pageCount === 0 ? 0 : pageIndex + 1}</strong> of{" "}
              <strong className="text-white">{pageCount}</strong>
            </span>

            <button
              type="button"
              onClick={() => table.firstPage()}
              disabled={!table.getCanPreviousPage()}
              className="p-1 border border-white/15 text-zinc-400 hover:text-white hover:border-white disabled:opacity-25 disabled:cursor-not-allowed transition-colors rounded-none"
              title="First Page"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="p-1 border border-white/15 text-zinc-400 hover:text-white hover:border-white disabled:opacity-25 disabled:cursor-not-allowed transition-colors rounded-none"
              title="Previous Page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="p-1 border border-white/15 text-zinc-400 hover:text-white hover:border-white disabled:opacity-25 disabled:cursor-not-allowed transition-colors rounded-none"
              title="Next Page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => table.lastPage()}
              disabled={!table.getCanLastPage()}
              className="p-1 border border-white/15 text-zinc-400 hover:text-white hover:border-white disabled:opacity-25 disabled:cursor-not-allowed transition-colors rounded-none"
              title="Last Page"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Inspect Modal */}
      <PurchaseInspectModal
        purchase={activeInspectPurchase}
        isOpen={Boolean(activeInspectPurchase)}
        onClose={() => setActiveInspectPurchase(null)}
        onFilterByUserId={(userId) => {
          setGlobalFilter(userId);
          setActiveInspectPurchase(null);
        }}
      />
    </div>
  );
}

export default PurchasesTable;
