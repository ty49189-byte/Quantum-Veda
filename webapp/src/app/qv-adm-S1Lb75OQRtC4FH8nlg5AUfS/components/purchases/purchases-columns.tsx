"use client";

import React, { useMemo } from "react";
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
  CreditCard,
  Copy,
  Check,
  User,
  Tag,
  Calendar,
  CheckCircle,
  RotateCcw,
  AlertCircle,
  Eye,
} from "lucide-react";
import {
  LivePurchase,
  PurchaseRow,
  PurchasesColumnsOptions,
  getPurchaseAmount,
  getPurchaseCurrency,
  getNormalizedStatus,
  formatDateTime,
} from "./purchases-types";

// Re-export helpers for consumers of purchases-columns
export {
  getPurchaseAmount,
  getPurchaseCurrency,
  getNormalizedStatus,
  formatDateTime,
};

// ============================================================================
// CELL RENDERER COMPONENTS
// ============================================================================

export interface OrderIdCellProps {
  purchase: LivePurchase;
  copiedKey?: string | null;
  onCopy?: (text: string, key: string) => void;
}

export function OrderIdCell({ purchase: p, copiedKey, onCopy }: OrderIdCellProps) {
  const orderId = p.orderId || p.id;
  const paymentId = p.paymentId || "—";
  const isCopied = copiedKey === `order_${p.id}`;

  return (
    <div className="space-y-1 font-mono">
      <div className="flex items-center gap-1.5">
        <span className="font-bold text-white text-xs tracking-tight">
          {orderId}
        </span>
        {onCopy && (
          <button
            type="button"
            onClick={() => onCopy(orderId, `order_${p.id}`)}
            title="Copy Order ID"
            className="text-zinc-500 hover:text-white transition-colors cursor-pointer p-0.5"
          >
            {isCopied ? (
              <Check className="w-3 h-3 text-emerald-400" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
          </button>
        )}
      </div>
      <div className="text-[10px] text-zinc-500 flex items-center gap-1">
        <CreditCard className="w-2.5 h-2.5 text-zinc-600" />
        <span className="truncate max-w-[180px]">{paymentId}</span>
      </div>
    </div>
  );
}

export interface UserIdCellProps {
  purchase: LivePurchase;
  copiedKey?: string | null;
  onCopy?: (text: string, key: string) => void;
  onFilterUser?: (userId: string) => void;
}

/**
 * Monospace cyan User ID badge with one-click filter and copy-to-clipboard functionality.
 */
export function UserIdCell({
  purchase: p,
  copiedKey,
  onCopy,
  onFilterUser,
}: UserIdCellProps) {
  const uid = p.userId || p.customer?.userId || (p.raw?.userId as string) || "";
  const isCopied = copiedKey === `uid_${p.id}`;

  return (
    <div className="space-y-1 font-mono">
      {uid ? (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onFilterUser?.(uid)}
            title={`User ID: ${uid}\nClick to filter all records by this UID`}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border border-cyan-500/40 bg-cyan-950/30 text-cyan-300 font-mono text-[11px] font-bold tracking-tight hover:border-cyan-400 hover:bg-cyan-950/60 transition-colors cursor-pointer group text-left"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 group-hover:animate-ping shrink-0" />
            <span className="truncate max-w-[125px]">{uid}</span>
          </button>
          {onCopy && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCopy(uid, `uid_${p.id}`);
              }}
              title="Copy full User ID"
              className="p-1 border border-white/10 hover:border-cyan-400 text-zinc-500 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              {isCopied ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          )}
        </div>
      ) : (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] text-zinc-500 border border-zinc-800 bg-zinc-900/60">
          Guest / Unbound
        </span>
      )}
      <div className="text-[9px] text-zinc-500 flex items-center gap-1">
        <span>Owner Account</span>
      </div>
    </div>
  );
}

export interface CustomerCellProps {
  purchase: LivePurchase;
}

export function CustomerCell({ purchase: p }: CustomerCellProps) {
  const rawCustomer = (p.raw as Record<string, unknown> | undefined)?.customer as
    | Record<string, unknown>
    | undefined;
  const rawObj = p.raw as Record<string, unknown> | undefined;

  const sanitizeName = (val?: unknown): string => {
    if (typeof val !== "string") return "";
    const trimmed = val.trim();
    const lower = trimmed.toLowerCase();
    if (
      !trimmed ||
      lower === "anonymous disciple" ||
      lower === "unnamed disciple" ||
      lower === "anonymous" ||
      lower === "anonymous user"
    ) {
      return "";
    }
    return trimmed;
  };

  const email = (
    p.userEmail ||
    p.customer?.email ||
    (rawCustomer?.email as string) ||
    (rawObj?.userEmail as string) ||
    (rawObj?.email as string) ||
    ""
  ).trim();

  const resolvedName =
    sanitizeName(p.userName) ||
    sanitizeName(p.customer?.name) ||
    sanitizeName(rawCustomer?.name) ||
    sanitizeName(rawObj?.userName) ||
    sanitizeName(rawObj?.name);

  const name =
    resolvedName ||
    (email && email.includes("@") ? email.split("@")[0] : "");

  const phone = (
    p.customer?.contact ||
    p.customer?.phone ||
    p.userPhone ||
    (rawCustomer?.contact as string) ||
    (rawCustomer?.phone as string) ||
    (rawObj?.userPhone as string) ||
    (rawObj?.phone as string) ||
    ""
  ).trim();

  const hasAnyInfo = Boolean(email || name || (phone && phone !== "—"));

  if (!hasAnyInfo) {
    return (
      <div className="space-y-1 font-mono">
        <div className="text-xs text-zinc-500 italic">Unregistered / Guest</div>
      </div>
    );
  }

  return (
    <div className="space-y-1 font-mono">
      {email ? (
        <div className="text-xs truncate max-w-[190px]">
          <a
            href={`mailto:${email}`}
            className="text-zinc-200 hover:text-[var(--color-plasma-orange)] hover:underline font-semibold transition-colors"
            title={`Send email to ${email}`}
          >
            {email}
          </a>
        </div>
      ) : (
        <div className="text-xs text-zinc-500 italic">
          {name ? "No email recorded" : "Unregistered / Guest"}
        </div>
      )}

      {name && (
        <div className="text-[10px] text-zinc-400 flex items-center gap-1">
          <User className="w-2.5 h-2.5 text-zinc-500 shrink-0" />
          <span className="truncate max-w-[180px]" title={name}>
            {name}
          </span>
        </div>
      )}

      {phone && phone !== "—" && (
        <div className="text-[10px] text-zinc-400">Tel: {phone}</div>
      )}
    </div>
  );
}

export interface ItemCellProps {
  purchase: LivePurchase;
}

export function ItemCell({ purchase: p }: ItemCellProps) {
  const isPlan = p.itemType === "plan" || Boolean(p.planId);
  const isEvent = p.itemType === "event" || Boolean(p.eventId);
  const secondaryId = p.planId || p.eventId;
  const uid = p.userId || p.customer?.userId;

  return (
    <div className="space-y-1.5 max-w-[260px]">
      <div className="font-semibold text-white text-xs leading-snug">
        {p.itemName || "Unnamed Item"}
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        {isPlan ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-[var(--color-plasma-orange)]/40 bg-[var(--color-plasma-orange)]/10 text-[var(--color-plasma-orange)]">
            <Tag className="w-2.5 h-2.5" />
            Plan Enrollment
          </span>
        ) : isEvent ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
            <Calendar className="w-2.5 h-2.5" />
            Event Registration
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-zinc-700 bg-zinc-900 text-zinc-400">
            {p.itemType || "Other"}
          </span>
        )}
        {secondaryId && (
          <span className="text-[10px] text-zinc-400 font-mono">
            #{secondaryId}
          </span>
        )}
      </div>
      {uid && (
        <div className="text-[10px] text-zinc-500 font-mono flex items-center gap-1">
          <span className="text-zinc-600">Owned by:</span>
          <span
            className="text-cyan-400/80 font-bold truncate max-w-[140px]"
            title={uid}
          >
            {uid}
          </span>
        </div>
      )}
    </div>
  );
}

export interface FinancialsCellProps {
  purchase: LivePurchase;
}

export function FinancialsCell({ purchase: p }: FinancialsCellProps) {
  const amt = getPurchaseAmount(p);
  const currency = getPurchaseCurrency(p);
  const symbol = currency === "INR" ? "₹" : currency;

  return (
    <div className="space-y-0.5 font-mono">
      <div className="flex items-baseline gap-1">
        <span className="text-sm font-bold text-white tabular-nums">
          {symbol}
          {amt.toLocaleString("en-IN")}
        </span>
        <span className="text-[9px] text-zinc-500 uppercase">{currency}</span>
      </div>
      <div>
        {amt > 0 ? (
          <span className="text-[9px] uppercase tracking-wider text-emerald-400 font-bold">
            Settled
          </span>
        ) : (
          <span className="text-[9px] uppercase tracking-wider text-cyan-400 font-bold">
            Complimentary
          </span>
        )}
      </div>
    </div>
  );
}

export interface StatusCellProps {
  purchase: LivePurchase;
}

export function StatusCell({ purchase: p }: StatusCellProps) {
  const norm = getNormalizedStatus(p);

  switch (norm) {
    case "completed":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
          <CheckCircle className="w-3 h-3 text-emerald-400" />
          Completed
        </span>
      );
    case "free":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
          <CheckCircle className="w-3 h-3 text-cyan-400" />
          Free Unlocked
        </span>
      );
    case "refunded":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border border-purple-500/40 bg-purple-500/10 text-purple-300">
          <RotateCcw className="w-3 h-3 text-purple-400" />
          Refunded
        </span>
      );
    case "failed":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border border-rose-500/40 bg-rose-500/10 text-rose-400">
          <AlertCircle className="w-3 h-3 text-rose-400" />
          Failed
        </span>
      );
  }
}

export interface PurchasedAtCellProps {
  purchase: LivePurchase;
}

export function PurchasedAtCell({ purchase: p }: PurchasedAtCellProps) {
  const { date, time } = formatDateTime(p.purchasedAt || p.createdAt);

  return (
    <div className="font-mono text-[11px] tabular-nums">
      <div className="text-zinc-200">{date}</div>
      {time && <div className="text-[10px] text-zinc-500">{time} IST</div>}
    </div>
  );
}

export interface ActionsCellProps {
  purchase: LivePurchase;
  onInspect?: (purchase: LivePurchase) => void;
}

export function ActionsCell({ purchase, onInspect }: ActionsCellProps) {
  return (
    <div className="text-right">
      <button
        type="button"
        onClick={() => onInspect?.(purchase)}
        className="px-2.5 py-1 border border-white/20 text-[10px] uppercase font-bold tracking-wider hover:border-white hover:bg-white hover:text-black text-zinc-300 transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-none font-mono"
      >
        <Eye className="w-3 h-3" />
        Inspect
      </button>
    </div>
  );
}

// ============================================================================
// TANSTACK TABLE FEATURES & COLUMN HELPER
// ============================================================================

export const purchasesFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});

export const purchaseColumnHelper = createColumnHelper<typeof purchasesFeatures, LivePurchase>();

// ============================================================================
// COLUMN DEFINITIONS FACTORY
// ============================================================================

/**
 * Returns TanStack column definitions for Purchases table:
 * orderId, userId, customer, item, financials, status, purchasedAt, actions
 */
export function getPurchasesColumns(options: PurchasesColumnsOptions = {}) {
  const onCopy = options.onCopy || options.handleCopy;
  const onInspect = options.onInspect || options.handleInspect;
  const onFilterUser = options.onFilterUser || options.setGlobalFilter;
  const copiedKey = options.copiedKey;

  return purchaseColumnHelper.columns([
    // 1. Order ID & Payment ID
    purchaseColumnHelper.accessor((row) => row.orderId || row.id, {
      id: "orderId",
      header: "Order / Payment ID",
      enableSorting: true,
      cell: (info) => (
        <OrderIdCell
          purchase={info.row.original}
          copiedKey={copiedKey}
          onCopy={onCopy}
        />
      ),
    }),

    // 2. User ID (Prominent dedicated column)
    purchaseColumnHelper.accessor(
      (row) =>
        row.userId ||
        row.customer?.userId ||
        (row.raw?.userId as string) ||
        "",
      {
        id: "userId",
        header: "User ID",
        enableSorting: true,
        cell: (info) => (
          <UserIdCell
            purchase={info.row.original}
            copiedKey={copiedKey}
            onCopy={onCopy}
            onFilterUser={onFilterUser}
          />
        ),
      }
    ),

    // 3. Customer Identity & Contact
    purchaseColumnHelper.accessor(
      (row) => {
        const rawCustomer = (row.raw as Record<string, unknown> | undefined)
          ?.customer as Record<string, unknown> | undefined;
        const rawObj = row.raw as Record<string, unknown> | undefined;
        return (
          row.userEmail ||
          row.customer?.email ||
          (rawCustomer?.email as string) ||
          (rawObj?.userEmail as string) ||
          (rawObj?.email as string) ||
          row.userName ||
          row.customer?.name ||
          (rawCustomer?.name as string) ||
          (rawObj?.userName as string) ||
          (rawObj?.name as string) ||
          ""
        );
      },
      {
        id: "customer",
        header: "Customer & Contact",
        enableSorting: true,
        cell: (info) => <CustomerCell purchase={info.row.original} />,
      }
    ),

    // 4. Item & Type (Plan badge / Event badge with explicit ownership link)
    purchaseColumnHelper.accessor((row) => row.itemName || "Unnamed Item", {
      id: "item",
      header: "Item & Ownership",
      enableSorting: true,
      sortFn: (rowA, rowB) => {
        const a = (rowA.original.itemName || "").toLowerCase();
        const b = (rowB.original.itemName || "").toLowerCase();
        return a.localeCompare(b);
      },
      cell: (info) => <ItemCell purchase={info.row.original} />,
    }),

    // 5. Financials (Amount Paid with Currency symbol)
    purchaseColumnHelper.accessor((row) => getPurchaseAmount(row), {
      id: "financials",
      header: "Financials",
      enableSorting: true,
      sortFn: (rowA, rowB) => {
        const a = getPurchaseAmount(rowA.original);
        const b = getPurchaseAmount(rowB.original);
        return a - b;
      },
      cell: (info) => <FinancialsCell purchase={info.row.original} />,
    }),

    // 6. Status (Completed, Free, Refunded, Failed)
    purchaseColumnHelper.accessor((row) => getNormalizedStatus(row), {
      id: "status",
      header: "Status",
      enableSorting: true,
      sortFn: (rowA, rowB) => {
        const a = getNormalizedStatus(rowA.original);
        const b = getNormalizedStatus(rowB.original);
        return a.localeCompare(b);
      },
      cell: (info) => <StatusCell purchase={info.row.original} />,
    }),

    // 7. Date
    purchaseColumnHelper.accessor(
      (row) => row.purchasedAt || row.createdAt || "",
      {
        id: "purchasedAt",
        header: "Purchased Date",
        enableSorting: true,
        sortFn: (rowA, rowB) => {
          const tA = new Date(
            rowA.original.purchasedAt || rowA.original.createdAt || 0
          ).getTime();
          const tB = new Date(
            rowB.original.purchasedAt || rowB.original.createdAt || 0
          ).getTime();
          return tA - tB;
        },
        cell: (info) => <PurchasedAtCell purchase={info.row.original} />,
      }
    ),

    // 8. Actions (Inspect modal)
    purchaseColumnHelper.display({
      id: "actions",
      header: "Actions",
      cell: (info) => (
        <ActionsCell
          purchase={info.row.original}
          onInspect={onInspect}
        />
      ),
    }),
  ]);
}

export const createPurchasesColumns = getPurchasesColumns;

/**
 * Hook to memoize purchase columns definition.
 */
export function usePurchasesColumns(options: PurchasesColumnsOptions = {}) {
  const onCopy = options.onCopy || options.handleCopy;
  const onInspect = options.onInspect || options.handleInspect;
  const onFilterUser = options.onFilterUser || options.setGlobalFilter;
  const copiedKey = options.copiedKey;

  return useMemo(
    () =>
      getPurchasesColumns({
        copiedKey,
        onCopy,
        onInspect,
        onFilterUser,
      }),
    [copiedKey, onCopy, onInspect, onFilterUser]
  );
}
