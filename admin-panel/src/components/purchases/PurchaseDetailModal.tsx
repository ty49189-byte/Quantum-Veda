import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Copy,
  Check,
  CreditCard,
  User,
  Layers,
  FileCode,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Clock,
  Sparkles,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Hash
} from 'lucide-react';
import type { PurchaseRecord } from '../../types';

export interface PurchaseDetailModalProps {
  purchase: PurchaseRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export const PurchaseDetailModal: React.FC<PurchaseDetailModalProps> = ({
  purchase,
  isOpen,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showJson, setShowJson] = useState<boolean>(false);

  // Sync native <dialog> state with isOpen prop
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          // Fallback if showModal fails
          dialog.setAttribute('open', '');
        }
      }
    } else {
      if (dialog.open) {
        dialog.close();
      }
    }
  }, [isOpen]);

  // Handle native cancel event (Esc key)
  const handleCancel = (e: React.SyntheticEvent<HTMLDialogElement, Event>) => {
    e.preventDefault();
    onClose();
  };

  // Light dismiss on backdrop click
  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isInDialog =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    if (!isInDialog) {
      onClose();
    }
  };

  const copyToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  if (!purchase && !isOpen) return null;

  // Formatting helpers
  const amount = purchase?.financials?.amountPaid ?? 0;
  const currency = purchase?.financials?.currency || 'INR';
  const isFree = amount === 0 || purchase?.status === 'free';
  const status = purchase?.status || 'completed';

  const formatCurrency = (val: number, cur: string) => {
    if (val === 0) return '₹0 Free';
    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: cur,
        maximumFractionDigits: 2,
      }).format(val);
    } catch {
      return `₹${val} ${cur}`;
    }
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'N/A';
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(d);
    } catch {
      return isoString;
    }
  };

  const getStatusBadge = (st: string) => {
    switch (st.toLowerCase()) {
      case 'completed':
      case 'paid':
      case 'captured':
      case 'success':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm shadow-emerald-500/10">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Completed
          </span>
        );
      case 'free':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shadow-sm shadow-cyan-500/10">
            <Sparkles className="w-3.5 h-3.5" />
            Free Registration
          </span>
        );
      case 'refunded':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-sm shadow-amber-500/10">
            <AlertTriangle className="w-3.5 h-3.5" />
            Refunded
          </span>
        );
      case 'failed':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-sm shadow-rose-500/10">
            <AlertCircle className="w-3.5 h-3.5" />
            Failed
          </span>
        );
    }
  };

  const fullPayload = purchase?.raw ? purchase.raw : purchase;

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      aria-labelledby="purchase-detail-modal-title"
      aria-describedby="purchase-detail-modal-description"
      className="backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm bg-transparent p-0 m-auto max-w-2xl w-[92vw] sm:w-full rounded-2xl border border-slate-800 shadow-2xl shadow-cyan-950/40 text-slate-100 overscroll-contain focus:outline-none transition-all duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900/95 border border-slate-800/80 rounded-2xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="purchase-detail-modal-title"
                  className="text-base sm:text-lg font-bold text-slate-100"
                >
                  Transaction Receipt & Audit
                </h2>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  Receipt #{purchase?.orderId?.slice(-6) || 'N/A'}
                </span>
              </div>
              <p
                id="purchase-detail-modal-description"
                className="text-xs text-slate-400"
              >
                Quantum Veda Financial Ledger & Settlement Record
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction receipt modal"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm">
          {/* Top Key Financial Summary Card */}
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Settled Amount
              </span>
              <div className="text-2xl sm:text-3xl font-black text-slate-50 mt-1 font-mono tracking-tight flex items-baseline gap-2">
                <span>{formatCurrency(amount, currency)}</span>
                {isFree && (
                  <span className="text-xs font-normal text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/50">
                    Complimentary Access
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-1.5">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Payment Status
              </span>
              <div>{getStatusBadge(status)}</div>
            </div>
          </div>

          {/* Core Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Order ID */}
            <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80 flex flex-col justify-between">
              <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mb-1.5">
                <Hash className="w-3.5 h-3.5 text-cyan-400" />
                Order ID
              </span>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="font-mono text-xs sm:text-sm text-slate-200 break-all select-all font-semibold">
                  {purchase?.orderId || 'N/A'}
                </span>
                {purchase?.orderId && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(purchase.orderId, 'orderId')}
                    title="Copy Order ID"
                    className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-cyan-400 transition-colors shrink-0"
                  >
                    {copiedKey === 'orderId' ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Payment ID / Method */}
            <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80 flex flex-col justify-between">
              <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mb-1.5">
                <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
                Payment Reference ID
              </span>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="font-mono text-xs sm:text-sm text-slate-200 break-all select-all font-semibold">
                  {purchase?.paymentId || (isFree ? 'FREE_PASS' : 'Pending')}
                </span>
                {purchase?.paymentId && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(purchase.paymentId!, 'paymentId')}
                    title="Copy Payment ID"
                    className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-indigo-400 transition-colors shrink-0"
                  >
                    {copiedKey === 'paymentId' ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Item Details */}
            <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80">
              <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mb-1.5">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                Purchased Item
              </span>
              <div className="font-medium text-slate-200 mt-1">
                {purchase?.itemName || 'Quantum Veda Access'}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span
                  className={`text-[11px] font-mono uppercase px-2 py-0.5 rounded font-medium border ${
                    purchase?.itemType === 'plan'
                      ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                      : 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                  }`}
                >
                  Type: {purchase?.itemType || 'Plan'}
                </span>
                {(purchase?.planId || purchase?.eventId) && (
                  <span className="text-[11px] font-mono text-slate-400">
                    ID: {purchase?.planId || purchase?.eventId}
                  </span>
                )}
              </div>
            </div>

            {/* Buyer / User ID */}
            <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80 flex flex-col justify-between">
              <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mb-1.5">
                <User className="w-3.5 h-3.5 text-emerald-400" />
                Buyer / User Details
              </span>
              <div className="space-y-1 mt-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs text-slate-300 truncate max-w-[200px]" title={purchase?.userId}>
                    {purchase?.userId || 'Guest User'}
                  </span>
                  {purchase?.userId && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(purchase.userId, 'userId')}
                      title="Copy User ID"
                      className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-emerald-400 transition-colors"
                    >
                      {copiedKey === 'userId' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
                {(purchase?.userEmail || purchase?.customer?.email) && (
                  <div className="text-xs text-slate-400 truncate">
                    {purchase.userEmail || purchase.customer?.email}
                  </div>
                )}
                {(purchase?.userName || purchase?.customer?.name) && (
                  <div className="text-xs text-slate-300 font-medium">
                    {purchase.userName || purchase.customer?.name}
                  </div>
                )}
              </div>
            </div>

            {/* Timestamp */}
            <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80 sm:col-span-2">
              <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mb-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                Transaction Timestamp
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                <span className="font-mono text-xs sm:text-sm text-slate-200">
                  {formatDate(purchase?.purchasedAt)}
                </span>
                {purchase?.purchasedAt && (
                  <span className="text-[11px] font-mono text-slate-500">
                    ISO: {purchase.purchasedAt}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* JSON Payload Accordion */}
          <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowJson(!showJson)}
              className="w-full px-4 py-3 flex items-center justify-between text-left text-xs font-mono uppercase tracking-wider text-slate-300 hover:text-cyan-400 hover:bg-slate-900/60 transition-colors"
            >
              <span className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-cyan-400" />
                Raw Transaction Payload (JSON)
              </span>
              <span className="flex items-center gap-1 text-slate-400">
                {showJson ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </span>
            </button>

            {showJson && (
              <div className="border-t border-slate-800 p-4 bg-slate-950">
                <div className="flex justify-end mb-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(
                        JSON.stringify(fullPayload, null, 2),
                        'jsonPayload'
                      )
                    }
                    className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                  >
                    {copiedKey === 'jsonPayload' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-cyan-200/90 overflow-x-auto p-3 rounded-lg bg-slate-900 border border-slate-800/80 max-h-56 leading-relaxed select-all">
                  {JSON.stringify(fullPayload, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-800/80 bg-slate-950/60 flex items-center justify-between">
          <div className="text-xs text-slate-400 font-mono hidden sm:block">
            Esc to dismiss • Press outside to close
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-xs sm:text-sm border border-slate-700 hover:border-slate-600 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500"
          >
            Close Receipt
          </button>
        </div>
      </div>
    </dialog>
  );
};
