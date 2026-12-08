"use client";

import React, { useState } from "react";
import { auth } from "@/lib/firebase";
import { V3EventItem } from "@/lib/site-data";
import { Purchase, PLAN_TIER_CONFIG, getPlanKey } from "../hooks/use-dashboard-data";

export interface PaymentHistoryTableProps {
  purchases: Purchase[];
  activePlansCount?: number;
  registeredEventsCount?: number;
  allEventsList?: V3EventItem[];
}

export function PaymentHistoryTable({
  purchases,
  allEventsList = [],
}: PaymentHistoryTableProps) {
  const [checkingRefundId, setCheckingRefundId] = useState<string | null>(null);
  const [refundStatusMap, setRefundStatusMap] = useState<
    Record<string, { status: string; refundDetails?: Purchase["refundDetails"]; message?: string }>
  >({});
  const [feedbackMap, setFeedbackMap] = useState<
    Record<string, { type: "success" | "info" | "error"; message: string }>
  >({});

  const handleCheckRefund = async (purchase: Purchase) => {
    const purchaseId = purchase.id;
    setCheckingRefundId(purchaseId);
    setFeedbackMap((prev) => {
      const next = { ...prev };
      delete next[purchaseId];
      return next;
    });

    try {
      const activeUser = auth.currentUser;
      const token = await activeUser?.getIdToken().catch(() => "");
      const backendUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.quzar.in";

      const payload = {
        orderId: purchase.orderId || purchase.id,
        paymentId: purchase.paymentId || undefined,
        userId: activeUser?.uid || purchase.userId,
      };

      let response: Response | null = null;
      try {
        response = await fetch(`${backendUrl}/api/verify-refund`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        });
      } catch (networkErr) {
        console.warn("[verify-refund] Backend fetch error:", networkErr);
      }

      // Fallback check to relative API if primary host is not reachable or 404
      if (!response || response.status === 404) {
        try {
          response = await fetch("/api/verify-refund", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify(payload),
          });
        } catch (localErr) {
          console.warn("[verify-refund] Local route fetch error:", localErr);
        }
      }

      if (response && response.ok) {
        const data = await response.json().catch(() => ({}));
        if (data.status === "refunded") {
          setRefundStatusMap((prev) => ({
            ...prev,
            [purchaseId]: {
              status: "refunded",
              refundDetails: data.refundDetails,
              message: data.message,
            },
          }));
          setFeedbackMap((prev) => ({
            ...prev,
            [purchaseId]: {
              type: "success",
              message:
                data.message ||
                "Refund verified: Razorpay confirmed reversal. Status updated to Refunded.",
            },
          }));
        } else {
          setFeedbackMap((prev) => ({
            ...prev,
            [purchaseId]: {
              type: "info",
              message:
                data.message ||
                "No bank debit detected yet. If funds were debited, your bank and Razorpay will automatically reverse the transaction and refund the full amount within 5 to 7 business days.",
            },
          }));
        }
      } else {
        const errData = response ? await response.json().catch(() => ({})) : null;
        setFeedbackMap((prev) => ({
          ...prev,
          [purchaseId]: {
            type: "info",
            message:
              errData?.error ||
              errData?.message ||
              "Bank reconciliation check in progress. If funds were debited, your bank and Razorpay will automatically reverse the transaction and refund the full amount within 5 to 7 business days.",
          },
        }));
      }
    } catch (err: unknown) {
      console.warn("[verify-refund] Exception checking status:", err);
      setFeedbackMap((prev) => ({
        ...prev,
        [purchaseId]: {
          type: "error",
          message:
            "Reconciliation verification service is synchronizing. If funds were debited, your bank and Razorpay will automatically reverse the transaction and refund the full amount within 5 to 7 business days.",
        },
      }));
    } finally {
      setCheckingRefundId(null);
    }
  };

  // Metrics computation with live overrides
  const completedCount = purchases.filter((p) => {
    const s = (refundStatusMap[p.id]?.status || p.status || "").toLowerCase();
    return s === "completed" || s === "success" || s === "captured" || s === "paid" || (!s && p.paymentId);
  }).length;

  const failedCount = purchases.filter((p) => {
    const s = (refundStatusMap[p.id]?.status || p.status || "").toLowerCase();
    return s === "failed";
  }).length;

  const totalSettled = purchases
    .filter((p) => {
      const s = (refundStatusMap[p.id]?.status || p.status || "").toLowerCase();
      return s === "completed" || s === "success" || s === "captured" || s === "paid" || (!s && p.paymentId);
    })
    .reduce((acc, p) => acc + (p.financials?.amountPaid || 0), 0);

  const renderStatusBadge = (status?: string) => {
    const s = (status || "").toLowerCase();
    if (s === "refunded") {
      return (
        <span className="inline-block px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest border rounded-none bg-violet-500/10 text-violet-300 border-violet-500/30">
          Refunded
        </span>
      );
    }
    if (s === "failed") {
      return (
        <span className="inline-block px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest border rounded-none bg-rose-500/10 text-rose-400 border-rose-500/30">
          Failed
        </span>
      );
    }
    if (s === "pending" || s === "processing") {
      return (
        <span className="inline-block px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest border rounded-none bg-amber-500/10 text-amber-400 border-amber-500/30">
          Processing
        </span>
      );
    }
    return (
      <span className="inline-block px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest border rounded-none bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
        Completed
      </span>
    );
  };

  return (
    <section className="space-y-6 font-mono">
      {/* Metric Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white/5 border border-white/10 p-4 rounded-none">
          <div className="text-[10px] uppercase text-gray-400 tracking-widest">Total Records</div>
          <div className="text-xl md:text-2xl font-bold text-white mt-1">{purchases.length}</div>
        </div>
        <div className="bg-white/5 border border-white/10 p-4 rounded-none">
          <div className="text-[10px] uppercase text-gray-400 tracking-widest">Completed</div>
          <div className="text-xl md:text-2xl font-bold text-emerald-400 mt-1">{completedCount}</div>
        </div>
        <div className="bg-white/5 border border-white/10 p-4 rounded-none">
          <div className="text-[10px] uppercase text-gray-400 tracking-widest">Failed</div>
          <div className="text-xl md:text-2xl font-bold text-rose-400 mt-1">{failedCount}</div>
        </div>
        <div className="bg-white/5 border border-white/10 p-4 rounded-none">
          <div className="text-[10px] uppercase text-gray-400 tracking-widest">Total Settled</div>
          <div className="text-xl md:text-2xl font-bold text-emerald-400 mt-1">
            ₹{totalSettled.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {purchases.length === 0 ? (
        <div className="p-8 border border-white/10 bg-white/5 text-center rounded-none">
          <p className="text-gray-400 text-sm tracking-widest uppercase">
            No purchase history records found.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-white/10 bg-black/40 rounded-none">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 text-[10px] uppercase tracking-widest text-gray-400 border-b border-white/10">
                <th className="p-4">Item Title</th>
                <th className="p-4">Item Type</th>
                <th className="p-4">Order ID</th>
                <th className="p-4">Payment ID</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Date</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="text-xs tracking-wider divide-y divide-white/10">
              {purchases.map((p) => {
                const liveStatus = refundStatusMap[p.id]?.status || p.status;
                const liveRefundDetails =
                  refundStatusMap[p.id]?.refundDetails || p.refundDetails;
                const effectivePurchase: Purchase = {
                  ...p,
                  status: liveStatus,
                  refundDetails: liveRefundDetails,
                };

                const isFailed = (effectivePurchase.status || "").toLowerCase() === "failed";
                const isRefunded = (effectivePurchase.status || "").toLowerCase() === "refunded";

                const isPlan =
                  effectivePurchase.itemType === "plan" ||
                  Boolean(effectivePurchase.planId) ||
                  (effectivePurchase.itemName &&
                    effectivePurchase.itemName.toLowerCase().includes("mission vikram"));

                const displayTitle =
                  effectivePurchase.itemName ||
                  (effectivePurchase.planId
                    ? PLAN_TIER_CONFIG[getPlanKey(effectivePurchase.planId)]?.title
                    : null) ||
                  allEventsList.find((e) => e.id === effectivePurchase.eventId)?.publicMetadata
                    ?.title ||
                  (isPlan ? "Mission Vikram Plan" : "Event Registration");

                const amountDisplay =
                  effectivePurchase.financials?.amountPaid !== undefined
                    ? `₹${effectivePurchase.financials.amountPaid}`
                    : isPlan
                    ? "₹1"
                    : "₹0";

                const rowBg = isFailed
                  ? "bg-rose-950/20 hover:bg-rose-900/30 border-l-2 border-l-rose-500"
                  : isRefunded
                  ? "bg-violet-950/20 hover:bg-violet-900/30 border-l-2 border-l-violet-500"
                  : "hover:bg-white/5";

                return (
                  <React.Fragment key={effectivePurchase.id}>
                    <tr className={`${rowBg} transition-colors`}>
                      {/* Item Title */}
                      <td className="p-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-white max-w-[240px] truncate">
                            {displayTitle}
                          </span>
                          {isPlan && (
                            <span className="text-[9px] text-orange-400 uppercase tracking-widest mt-0.5">
                              Mission Vikram Membership
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Item Type */}
                      <td className="p-4">
                        <span
                          className={`inline-block px-2 py-0.5 text-[9px] uppercase tracking-widest border rounded-none ${
                            isPlan
                              ? "bg-orange-500/10 text-orange-400 border-orange-500/40"
                              : "bg-cyan-500/10 text-cyan-400 border-cyan-500/40"
                          }`}
                        >
                          {isPlan ? "Plan" : "Event"}
                        </span>
                      </td>

                      {/* Order ID */}
                      <td className="p-4 text-gray-300 text-[11px] truncate max-w-[160px]">
                        {effectivePurchase.orderId || effectivePurchase.id}
                      </td>

                      {/* Payment ID */}
                      <td className="p-4 text-gray-400 text-[11px] truncate max-w-[160px]">
                        {effectivePurchase.paymentId ||
                          (effectivePurchase.financials?.amountPaid === 0 ? "FREE" : "-")}
                      </td>

                      {/* Amount */}
                      <td className="p-4 text-orange-400 font-bold">{amountDisplay}</td>

                      {/* Date */}
                      <td className="p-4 text-gray-300 whitespace-nowrap text-[11px]">
                        {effectivePurchase.purchasedAt
                          ? new Date(effectivePurchase.purchasedAt).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "-"}
                      </td>

                      {/* Status */}
                      <td className="p-4">{renderStatusBadge(effectivePurchase.status)}</td>
                    </tr>

                    {/* Failed Row Extension: Auto-Refund Advisory Box & Live Check */}
                    {isFailed && (
                      <tr className="bg-rose-950/15 border-b border-rose-500/20">
                        <td colSpan={7} className="p-4 pt-1">
                          <div className="border border-rose-500/30 bg-rose-950/20 p-3 space-y-3 rounded-none">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-center gap-2">
                                <span className="inline-block w-2 h-2 bg-rose-500 rounded-none animate-pulse" />
                                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                                  Payment Unsuccessful:{" "}
                                  {effectivePurchase.failureDetails?.description ||
                                    effectivePurchase.failureDetails?.reason ||
                                    "Transaction cancelled or failed at bank."}
                                </span>
                                {effectivePurchase.failureDetails?.code && (
                                  <span className="text-[9px] text-rose-300/80 border border-rose-500/40 px-1.5 py-0.5 uppercase tracking-wider rounded-none">
                                    {effectivePurchase.failureDetails.code}
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => handleCheckRefund(effectivePurchase)}
                                disabled={checkingRefundId === effectivePurchase.id}
                                className="inline-flex items-center justify-center gap-2 px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[10px] font-bold uppercase tracking-widest transition-colors rounded-none disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                              >
                                {checkingRefundId === effectivePurchase.id ? (
                                  <>
                                    <span className="w-2.5 h-2.5 border-2 border-rose-300 border-t-transparent animate-spin inline-block rounded-none" />
                                    <span>Verifying Refund...</span>
                                  </>
                                ) : (
                                  <span>Check Refund Status</span>
                                )}
                              </button>
                            </div>

                            {/* Auto-Refund Advisory Box */}
                            <div className="p-3 bg-black/50 border border-rose-500/30 text-[11px] leading-relaxed text-gray-300 rounded-none">
                              <p className="text-rose-200/95 font-medium">
                                If funds were debited from your bank account, your bank and Razorpay will automatically reverse the transaction and refund the full amount within 5 to 7 business days.
                              </p>
                              {effectivePurchase.failureDetails?.failedAt && (
                                <p className="text-[10px] text-gray-500 mt-1.5">
                                  Recorded at:{" "}
                                  {new Date(
                                    effectivePurchase.failureDetails.failedAt
                                  ).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}{" "}
                                  IST
                                </p>
                              )}
                            </div>

                            {/* Live Check Feedback Notification */}
                            {feedbackMap[effectivePurchase.id] && (
                              <div
                                className={`p-2.5 border text-[11px] tracking-wide rounded-none ${
                                  feedbackMap[effectivePurchase.id].type === "success"
                                    ? "bg-emerald-950/40 border-emerald-500/50 text-emerald-300"
                                    : feedbackMap[effectivePurchase.id].type === "info"
                                    ? "bg-amber-950/40 border-amber-500/50 text-amber-300"
                                    : "bg-rose-950/40 border-rose-500/50 text-rose-300"
                                }`}
                              >
                                {feedbackMap[effectivePurchase.id].message}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* Refunded Row Extension: Refund Details Banner */}
                    {isRefunded && (
                      <tr className="bg-violet-950/15 border-b border-violet-500/20">
                        <td colSpan={7} className="p-4 pt-1">
                          <div className="border border-violet-500/30 bg-violet-950/20 p-3 space-y-3 rounded-none">
                            <div className="flex items-center gap-2">
                              <span className="inline-block w-2 h-2 bg-violet-400 rounded-none" />
                              <span className="text-[11px] font-bold uppercase tracking-wider text-violet-300">
                                Refund Reconciled
                              </span>
                            </div>

                            {/* Refund details banner with Refund ID, Amount, ARN, and status */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-black/50 border border-violet-500/30 p-3 text-[11px] rounded-none">
                              <div>
                                <div className="text-[9px] uppercase tracking-widest text-violet-400/80">
                                  Refund ID
                                </div>
                                <div className="text-white font-mono mt-0.5 truncate font-semibold">
                                  {effectivePurchase.refundDetails?.refundId ||
                                    effectivePurchase.paymentId ||
                                    "rfnd_auto_reversed"}
                                </div>
                              </div>
                              <div>
                                <div className="text-[9px] uppercase tracking-widest text-violet-400/80">
                                  Amount
                                </div>
                                <div className="text-violet-300 font-mono mt-0.5 font-bold">
                                  ₹
                                  {effectivePurchase.refundDetails?.amount !== undefined
                                    ? effectivePurchase.refundDetails.amount
                                    : effectivePurchase.financials?.amountPaid || 0}
                                </div>
                              </div>
                              <div>
                                <div className="text-[9px] uppercase tracking-widest text-violet-400/80">
                                  ARN (Acquirer Reference Number)
                                </div>
                                <div className="text-white font-mono mt-0.5 truncate">
                                  {effectivePurchase.refundDetails?.arn ||
                                    "Provided by Issuing Bank"}
                                </div>
                              </div>
                              <div>
                                <div className="text-[9px] uppercase tracking-widest text-violet-400/80">
                                  Status
                                </div>
                                <div className="text-emerald-400 font-mono mt-0.5 uppercase tracking-wider font-semibold">
                                  {effectivePurchase.refundDetails?.status || "Processed"}
                                </div>
                              </div>
                            </div>

                            {effectivePurchase.refundDetails?.note && (
                              <div className="text-[10px] text-gray-400">
                                Note: {effectivePurchase.refundDetails.note}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
