"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Copy,
  Check,
  User,
  ShieldAlert,
  RotateCcw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  CreditCard,
  Calendar,
  Layers,
  Database,
  Tag,
  Clock,
  Sparkles,
} from "lucide-react";
import {
  LivePurchase,
  getNormalizedStatus,
  getPurchaseAmount,
  getPurchaseCurrency,
  formatDateTime,
} from "./purchases-types";

export type PurchaseInspectTab = "overview" | "customer" | "financials" | "raw";

export interface PurchaseInspectModalProps {
  purchase: LivePurchase | null;
  isOpen?: boolean;
  onClose: () => void;
  onFilterByUserId?: (userId: string) => void;
}

export function PurchaseInspectModal({
  purchase,
  isOpen = true,
  onClose,
  onFilterByUserId,
}: PurchaseInspectModalProps) {
  const [activeTab, setActiveTab] = useState<PurchaseInspectTab>("overview");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Close modal on Escape key press
  useEffect(() => {
    if (!purchase || !isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [purchase, isOpen, onClose]);

  // Reset tab to overview when opened for a new purchase
  useEffect(() => {
    if (purchase) {
      setActiveTab("overview");
      setCopiedKey(null);
    }
  }, [purchase?.id]);

  const handleCopy = useCallback((text: string, key: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 2000);
  }, []);

  if (!isOpen || !purchase) {
    return null;
  }

  const normalizedStatus = getNormalizedStatus(purchase);
  const effectiveAmount = getPurchaseAmount(purchase);
  const currency = getPurchaseCurrency(purchase);
  const formattedDate = formatDateTime(purchase.purchasedAt || purchase.createdAt);

  const rawCustomer = (purchase.raw as Record<string, unknown> | undefined)
    ?.customer as Record<string, unknown> | undefined;
  const rawObj = purchase.raw as Record<string, unknown> | undefined;

  const resolvedEmail = (
    purchase.userEmail ||
    purchase.customer?.email ||
    (rawCustomer?.email as string) ||
    (rawObj?.userEmail as string) ||
    (rawObj?.email as string) ||
    ""
  ).trim();

  const cleanName = (val?: unknown): string => {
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

  const resolvedName =
    cleanName(purchase.userName) ||
    cleanName(purchase.customer?.name) ||
    cleanName(rawCustomer?.name) ||
    cleanName(rawObj?.userName) ||
    cleanName(rawObj?.name) ||
    (resolvedEmail && resolvedEmail.includes("@") ? resolvedEmail.split("@")[0] : "");

  const resolvedPhone = (
    purchase.customer?.contact ||
    purchase.customer?.phone ||
    purchase.userPhone ||
    (rawCustomer?.contact as string) ||
    (rawCustomer?.phone as string) ||
    (rawObj?.userPhone as string) ||
    (rawObj?.phone as string) ||
    ""
  ).trim();

  const refundData =
    purchase.refundDetails ||
    (purchase.raw as Record<string, unknown> | undefined)?.refundDetails;

  const failureData =
    purchase.failureDetails ||
    (purchase.raw as Record<string, unknown> | undefined)?.failureDetails;

  // Status badge styling
  const getStatusBadge = () => {
    switch (normalizedStatus) {
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3.5 h-3.5" />
            COMPLETED
          </span>
        );
      case "free":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            FREE / UNLOCKED
          </span>
        );
      case "refunded":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-purple-500/10 text-purple-400 border border-purple-500/30">
            <RotateCcw className="w-3.5 h-3.5" />
            REFUNDED
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <ShieldAlert className="w-3.5 h-3.5" />
            FAILED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-zinc-500/10 text-zinc-400 border border-zinc-500/30">
            {purchase.status || "UNKNOWN"}
          </span>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-black border border-white/20 p-6 w-full max-w-3xl max-h-[88vh] flex flex-col relative shadow-2xl">
        {/* Plasma Orange Corner Accents */}
        <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[var(--color-plasma-orange)]" />
        <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[var(--color-plasma-orange)]" />
        <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[var(--color-plasma-orange)]" />
        <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[var(--color-plasma-orange)]" />

        {/* Modal Header */}
        <div className="flex justify-between items-start border-b border-white/10 pb-4 mb-4">
          <div>
            <div className="text-[10px] text-[var(--color-plasma-orange)] uppercase tracking-widest font-bold flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" />
              TRANSACTION AUDIT INSPECTOR
            </div>
            <h3 className="text-sm font-bold text-white uppercase tracking-tight mt-0.5">
              Order: {purchase.orderId || purchase.id}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {/* Multi-Tab Navigation */}
            <div className="flex border border-white/15 text-[10px] uppercase font-mono">
              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className={`px-3 py-1 cursor-pointer transition-colors ${
                  activeTab === "overview"
                    ? "bg-white text-black font-bold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("customer")}
                className={`px-3 py-1 cursor-pointer transition-colors ${
                  activeTab === "customer"
                    ? "bg-white text-black font-bold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Customer
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("financials")}
                className={`px-3 py-1 cursor-pointer transition-colors ${
                  activeTab === "financials"
                    ? "bg-white text-black font-bold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Financials
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("raw")}
                className={`px-3 py-1 cursor-pointer transition-colors ${
                  activeTab === "raw"
                    ? "bg-white text-black font-bold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Raw Payload
              </button>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1 border border-white/20 text-zinc-400 hover:text-white hover:border-white transition-colors cursor-pointer"
              title="Close Inspector (Escape)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-auto pr-1">
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-4 text-xs">
              {/* Status & Settlement Banner */}
              <div className="border border-white/10 p-3 bg-white/[0.02] flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Normalized Status</div>
                  <div className="mt-1">{getStatusBadge()}</div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500 uppercase tracking-wider text-right">Settled Amount</div>
                  <div className="font-bold text-sm text-emerald-400 tabular-nums mt-0.5 text-right font-mono">
                    ₹{effectiveAmount.toLocaleString("en-IN")} {currency}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-500 uppercase tracking-wider text-right">Transaction Date</div>
                  <div className="text-zinc-300 text-xs mt-0.5 text-right font-mono flex items-center gap-1 justify-end">
                    <Calendar className="w-3 h-3 text-zinc-500" />
                    <span>{formattedDate.date}</span>
                    {formattedDate.time && <span className="text-zinc-500">{formattedDate.time}</span>}
                  </div>
                </div>
              </div>

              {/* Customer Account Ownership & Binding Card */}
              <div className="border border-cyan-500/40 bg-cyan-950/20 p-4 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-[10px] text-cyan-400 uppercase font-bold tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>Customer Account Ownership & Details</span>
                  </div>
                  {purchase.userId && (
                    <div className="flex items-center gap-2">
                      {onFilterByUserId && (
                        <button
                          type="button"
                          onClick={() => {
                            onFilterByUserId(purchase.userId);
                            onClose();
                          }}
                          className="px-2.5 py-1 border border-cyan-500/40 text-[10px] text-cyan-300 hover:bg-cyan-500/20 transition-colors inline-flex items-center gap-1 cursor-pointer font-mono"
                          title="Filter table by this User ID"
                        >
                          <Search className="w-2.5 h-2.5" />
                          <span>Filter by UID</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopy(purchase.userId, "overview_uid")}
                        className="px-2.5 py-1 border border-cyan-500/40 text-[10px] text-cyan-300 hover:bg-cyan-500/20 transition-colors inline-flex items-center gap-1 cursor-pointer font-mono"
                      >
                        {copiedKey === "overview_uid" ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Copied UID</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy UID</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                  <div className="border border-white/10 p-3 bg-black/60 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-zinc-400 uppercase font-bold">Customer User ID</span>
                      {purchase.userId ? (
                        <span className="text-[9px] uppercase px-1.5 py-0.2 text-emerald-400 bg-emerald-500/10 border border-emerald-500/30">
                          Bound
                        </span>
                      ) : (
                        <span className="text-[9px] uppercase px-1.5 py-0.2 text-amber-400 bg-amber-500/10 border border-amber-500/30">
                          Unbound
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-cyan-300 font-bold text-xs break-all flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                      <span>{purchase.userId || "— (No UID bound)"}</span>
                    </div>
                    <div className="text-[9px] text-zinc-500 leading-normal">
                      {purchase.userId
                        ? "Verified user account holding entitlement to this curriculum or event."
                        : "Anonymous checkout — payment was made without an authenticated user session bound."}
                    </div>
                  </div>

                  <div className="border border-white/10 p-3 bg-black/60 space-y-1.5">
                    <div className="text-[10px] text-zinc-400 uppercase font-bold">Customer Contact</div>
                    <div className="text-zinc-200 font-mono text-xs break-all">
                      {resolvedEmail || "—"}
                    </div>
                    {resolvedName && (
                      <div className="text-[11px] text-zinc-300">
                        Name: {resolvedName}
                      </div>
                    )}
                    {resolvedPhone && resolvedPhone !== "—" && (
                      <div className="text-[10px] text-zinc-400 font-mono">
                        Phone: {resolvedPhone}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Order & Payment Identifiers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="border border-white/10 p-3 bg-white/[0.02] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Order ID</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(purchase.orderId || purchase.id, "ov_order")}
                      className="text-zinc-400 hover:text-white transition-colors"
                      title="Copy Order ID"
                    >
                      {copiedKey === "ov_order" ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                  <div className="font-mono text-white text-xs font-bold break-all">
                    {purchase.orderId || purchase.id}
                  </div>
                </div>

                <div className="border border-white/10 p-3 bg-white/[0.02] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Payment ID</span>
                    {purchase.paymentId && (
                      <button
                        type="button"
                        onClick={() => handleCopy(purchase.paymentId, "ov_payment")}
                        className="text-zinc-400 hover:text-white transition-colors"
                        title="Copy Payment ID"
                      >
                        {copiedKey === "ov_payment" ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                  <div className="font-mono text-zinc-300 text-xs break-all">
                    {purchase.paymentId || "—"}
                  </div>
                </div>
              </div>

              {/* Item Purchased Card */}
              <div className="border border-white/10 p-3 bg-white/[0.02] space-y-2">
                <div className="text-[10px] text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3 h-3" />
                  <span>Item Purchased</span>
                </div>
                <div className="text-white font-bold text-sm">
                  {purchase.itemName || "Unnamed Item"}
                </div>
                <div className="flex items-center gap-4 text-zinc-400 text-[11px] flex-wrap">
                  <span>
                    Type: <strong className="text-white uppercase font-mono">{purchase.itemType}</strong>
                  </span>
                  {purchase.planId && (
                    <span>
                      Plan ID: <strong className="text-white font-mono">{purchase.planId}</strong>
                    </span>
                  )}
                  {purchase.eventId && (
                    <span>
                      Event ID: <strong className="text-white font-mono">{purchase.eventId}</strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Diagnostics preview if Refunded or Failed */}
              {Boolean(refundData) && (
                <div className="border border-purple-500/40 p-3 bg-purple-950/20 space-y-1.5">
                  <div className="text-[10px] text-purple-400 uppercase font-bold flex items-center gap-1.5">
                    <RotateCcw className="w-3 h-3" />
                    Refund Processed Record Detected
                  </div>
                  <div className="text-purple-200 text-xs">
                    See the Financials or Raw Payload tab for full refund transaction receipts.
                  </div>
                </div>
              )}

              {Boolean(failureData) && (
                <div className="border border-rose-500/40 p-3 bg-rose-950/20 space-y-1.5">
                  <div className="text-[10px] text-rose-400 uppercase font-bold flex items-center gap-1.5">
                    <ShieldAlert className="w-3 h-3" />
                    Bank Gateway Failure Diagnostics Available
                  </div>
                  <div className="text-rose-200 text-xs">
                    See the Financials tab for raw error codes and bank response status.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CUSTOMER & ACCOUNT DETAILS */}
          {activeTab === "customer" && (
            <div className="space-y-4 text-xs">
              {/* Account Ownership & Entitlements */}
              <div className="border border-cyan-500/40 bg-cyan-950/20 p-4 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-[10px] text-cyan-400 uppercase font-bold tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>Account Identity & Authentication Details</span>
                  </div>
                  {purchase.userId && onFilterByUserId && (
                    <button
                      type="button"
                      onClick={() => {
                        onFilterByUserId(purchase.userId);
                        onClose();
                      }}
                      className="px-2.5 py-1 border border-cyan-500/40 text-[10px] text-cyan-300 hover:bg-cyan-500/20 transition-colors inline-flex items-center gap-1 cursor-pointer font-mono"
                    >
                      <Search className="w-2.5 h-2.5" />
                      <span>Filter Purchases by UID</span>
                    </button>
                  )}
                </div>

                <div className="border border-white/10 p-3.5 bg-black/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-400 uppercase font-mono">Bound User ID</span>
                    {purchase.userId && (
                      <button
                        type="button"
                        onClick={() => handleCopy(purchase.userId, "cust_uid")}
                        className="text-cyan-400 hover:text-cyan-300 text-[10px] font-mono flex items-center gap-1"
                      >
                        {copiedKey === "cust_uid" ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy UID</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <div className="font-mono text-cyan-300 font-bold text-sm break-all">
                    {purchase.userId || "— (No UID bound)"}
                  </div>
                  <p className="text-[10px] text-zinc-400">
                    {purchase.userId
                      ? "This order has been successfully attached to a registered user account. The user has access to all related curricula and content entitlements."
                      : "No user ID is associated with this record. If this customer registered later, reconciliation or email matching can be performed."}
                  </p>
                </div>
              </div>

              {/* Profile Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="border border-white/10 p-3 bg-white/[0.02] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Email Address</span>
                    {resolvedEmail && (
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            resolvedEmail,
                            "cust_email"
                          )
                        }
                        className="text-zinc-400 hover:text-white"
                      >
                        {copiedKey === "cust_email" ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                  <div className="font-mono text-white text-xs break-all">
                    {resolvedEmail ? (
                      <a
                        href={`mailto:${resolvedEmail}`}
                        className="text-zinc-200 hover:text-[var(--color-plasma-orange)] hover:underline transition-colors"
                      >
                        {resolvedEmail}
                      </a>
                    ) : (
                      "—"
                    )}
                  </div>
                </div>

                <div className="border border-white/10 p-3 bg-white/[0.02] space-y-2">
                  <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Full Name</div>
                  <div className="text-white text-xs font-semibold">
                    {resolvedName || "— (Not Provided)"}
                  </div>
                </div>

                <div className="border border-white/10 p-3 bg-white/[0.02] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Contact Phone</span>
                    {resolvedPhone && resolvedPhone !== "—" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            resolvedPhone,
                            "cust_phone"
                          )
                        }
                        className="text-zinc-400 hover:text-white"
                      >
                        {copiedKey === "cust_phone" ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                  <div className="font-mono text-white text-xs">
                    {resolvedPhone || "—"}
                  </div>
                </div>

                <div className="border border-white/10 p-3 bg-white/[0.02] space-y-2">
                  <div className="text-[10px] text-zinc-500 uppercase tracking-wider">Customer Object UID</div>
                  <div className="font-mono text-zinc-300 text-xs break-all">
                    {purchase.customer?.userId || "— (Same as root)"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FINANCIALS & GATEWAY */}
          {activeTab === "financials" && (
            <div className="space-y-4 text-xs">
              {/* Financial Metrics Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="border border-white/10 p-3 bg-white/[0.02] space-y-1">
                  <div className="text-[10px] text-zinc-500 uppercase">Settled Gross</div>
                  <div className="font-bold text-sm text-emerald-400 font-mono">
                    ₹{effectiveAmount.toLocaleString("en-IN")}
                  </div>
                </div>

                <div className="border border-white/10 p-3 bg-white/[0.02] space-y-1">
                  <div className="text-[10px] text-zinc-500 uppercase">Currency</div>
                  <div className="font-bold text-sm text-white font-mono">{currency}</div>
                </div>

                <div className="border border-white/10 p-3 bg-white/[0.02] space-y-1">
                  <div className="text-[10px] text-zinc-500 uppercase">Subunits</div>
                  <div className="font-mono text-zinc-300 text-xs">
                    {purchase.financials?.amountPaidSubunits ?? effectiveAmount * 100}
                  </div>
                </div>

                <div className="border border-white/10 p-3 bg-white/[0.02] space-y-1">
                  <div className="text-[10px] text-zinc-500 uppercase">Payment Channel</div>
                  <div className="text-zinc-200 text-xs font-mono">
                    {effectiveAmount === 0 ? "Free Grant" : "Razorpay"}
                  </div>
                </div>
              </div>

              {/* Identifiers & Signatures */}
              <div className="border border-white/10 p-3 bg-white/[0.02] space-y-2">
                <div className="text-[10px] text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Gateway References</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div className="border border-white/10 p-2.5 bg-black/50 space-y-1 font-mono">
                    <div className="text-[10px] text-zinc-500">PAYMENT_ID</div>
                    <div className="text-xs text-white break-all">{purchase.paymentId || "—"}</div>
                  </div>
                  <div className="border border-white/10 p-2.5 bg-black/50 space-y-1 font-mono">
                    <div className="text-[10px] text-zinc-500">ORDER_ID</div>
                    <div className="text-xs text-white break-all">{purchase.orderId || purchase.id}</div>
                  </div>
                </div>
              </div>

              {/* Refund Audit Section if present */}
              {Boolean(refundData) && (
                <div className="border border-purple-500/40 p-3.5 bg-purple-950/20 space-y-2">
                  <div className="text-[10px] text-purple-400 uppercase font-bold flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Refund Record Details</span>
                  </div>
                  <pre className="text-[11px] text-purple-200 font-mono overflow-auto max-h-40 p-2 bg-black/40 border border-purple-500/30">
                    {JSON.stringify(refundData, null, 2)}
                  </pre>
                </div>
              )}

              {/* Bank Failure Diagnostics if present */}
              {Boolean(failureData) && (
                <div className="border border-rose-500/40 p-3.5 bg-rose-950/20 space-y-2">
                  <div className="text-[10px] text-rose-400 uppercase font-bold flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Bank Failure Diagnostics</span>
                  </div>
                  <pre className="text-[11px] text-rose-200 font-mono overflow-auto max-h-40 p-2 bg-black/40 border border-rose-500/30">
                    {JSON.stringify(failureData, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: RAW PAYLOAD */}
          {activeTab === "raw" && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">
                  FIRESTORE DIRECT DOCUMENT DUMP
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      JSON.stringify(purchase.raw || purchase, null, 2),
                      "raw_json"
                    )
                  }
                  className="px-2.5 py-1 border border-white/20 text-[10px] uppercase hover:bg-white hover:text-black transition-colors cursor-pointer inline-flex items-center gap-1.5 font-mono"
                >
                  {copiedKey === "raw_json" ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span>Copied JSON</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy Raw JSON</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="bg-zinc-950 border border-white/10 p-3 text-[11px] text-emerald-400 font-mono leading-relaxed overflow-auto max-h-[50vh]">
                {JSON.stringify(purchase.raw || purchase, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="mt-4 pt-3 border-t border-white/10 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">
              FIRESTORE DOC ID: {purchase.id}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(purchase.id, "footer_doc_id")}
              className="text-zinc-500 hover:text-zinc-300"
              title="Copy Firestore Doc ID"
            >
              {copiedKey === "footer_doc_id" ? (
                <Check className="w-2.5 h-2.5 text-emerald-400" />
              ) : (
                <Copy className="w-2.5 h-2.5" />
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white text-black font-bold text-xs uppercase hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors cursor-pointer rounded-none"
          >
            DISMISS
          </button>
        </div>
      </div>
    </div>
  );
}
