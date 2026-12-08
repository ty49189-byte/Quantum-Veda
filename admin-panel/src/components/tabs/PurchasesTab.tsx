import React, { useState, useMemo, useEffect } from 'react';
import {
  ShoppingBag,
  IndianRupee,
  Sparkles,
  AlertTriangle,
  Search,
  Download,
  Copy,
  Check,
  Eye,
  RefreshCw,
  ArrowUpDown,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';
import type { PurchaseRecord } from '../../types';
import { PurchaseDetailModal } from '../purchases/PurchaseDetailModal';

export interface PurchasesTabProps {
  purchases?: PurchaseRecord[];
  isLoading?: boolean;
  onRefresh?: () => void;
  error?: string | null;
}

export const PurchasesTab: React.FC<PurchasesTabProps> = ({
  purchases: propPurchases,
  isLoading: propLoading = false,
  onRefresh: propRefresh,
  error: propError = null,
}) => {
  // State
  const [internalPurchases, setInternalPurchases] = useState<PurchaseRecord[]>([]);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Search & Filtering State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<'date' | 'amount'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  // Selected purchase for detailed receipt modal
  const [selectedPurchase, setSelectedPurchase] = useState<PurchaseRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Connect to /api/purchases if not provided as props
  useEffect(() => {
    if (propPurchases && propPurchases.length > 0) {
      setInternalPurchases(propPurchases);
      return;
    }

    let isMounted = true;
    const fetchPurchases = async () => {
      setIsFetching(true);
      setFetchError(null);
      try {
        const response = await fetch('/api/admin-purchases', {
          headers: { 'x-admin-key': 'eventupdate@quantumveda' }
        }).catch(() => fetch('/api/purchases', {
          headers: { 'x-admin-key': 'eventupdate@quantumveda' }
        }));
        if (!response.ok) {
          throw new Error(`Server returned ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();
        const records = Array.isArray(data) ? data : data.purchases || [];
        if (isMounted) {
          setInternalPurchases(records);
        }
      } catch {
        if (isMounted) {
          setInternalPurchases([]);
        }
      } finally {
        if (isMounted) {
          setIsFetching(false);
        }
      }
    };

    fetchPurchases();
    return () => {
      isMounted = false;
    };
  }, [propPurchases]);

  const activePurchases = useMemo(() => {
    return propPurchases && propPurchases.length > 0 ? propPurchases : internalPurchases;
  }, [propPurchases, internalPurchases]);

  // Financial KPI Calculations
  const kpis = useMemo(() => {
    let totalTransactions = activePurchases.length;
    let grossPaidRevenue = 0;
    let freeRegistrations = 0;
    let refundedOrFailed = 0;

    for (const p of activePurchases) {
      const amt = p.financials?.amountPaid ?? 0;
      const st = (p.status || '').toLowerCase();

      if (st === 'completed' || st === 'paid' || st === 'captured' || st === 'success') {
        if (amt > 0) {
          grossPaidRevenue += amt;
        } else {
          freeRegistrations += 1;
        }
      } else if (st === 'free' || amt === 0) {
        freeRegistrations += 1;
      } else if (st === 'refunded' || st === 'failed') {
        refundedOrFailed += 1;
      }
    }

    return {
      totalTransactions,
      grossPaidRevenue,
      freeRegistrations,
      refundedOrFailed,
    };
  }, [activePurchases]);

  // Filtered & Sorted Purchases
  const filteredPurchases = useMemo(() => {
    return activePurchases
      .filter((p) => {
        // Search Filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchOrder = p.orderId?.toLowerCase().includes(q);
          const matchPayment = p.paymentId?.toLowerCase().includes(q);
          const matchUser = p.userId?.toLowerCase().includes(q) || p.userEmail?.toLowerCase().includes(q) || p.userName?.toLowerCase().includes(q);
          const matchItem = p.itemName?.toLowerCase().includes(q);
          if (!matchOrder && !matchPayment && !matchUser && !matchItem) {
            return false;
          }
        }

        // Status Filter
        if (statusFilter !== 'all') {
          const st = (p.status || '').toLowerCase();
          if (statusFilter === 'completed' && !(st === 'completed' || st === 'paid' || st === 'captured' || st === 'success')) {
            return false;
          }
          if (statusFilter === 'free' && !(st === 'free' || (p.financials?.amountPaid === 0 && st !== 'failed' && st !== 'refunded'))) {
            return false;
          }
          if (statusFilter === 'failed' && st !== 'failed') {
            return false;
          }
          if (statusFilter === 'refunded' && st !== 'refunded') {
            return false;
          }
        }

        // Type Filter
        if (typeFilter !== 'all') {
          const itemType = (p.itemType || '').toLowerCase();
          if (typeFilter === 'plan' && !itemType.includes('plan')) {
            return false;
          }
          if (typeFilter === 'event' && !itemType.includes('event')) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortField === 'date') {
          const dateA = new Date(a.purchasedAt || 0).getTime();
          const dateB = new Date(b.purchasedAt || 0).getTime();
          return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
        } else {
          const amtA = a.financials?.amountPaid ?? 0;
          const amtB = b.financials?.amountPaid ?? 0;
          return sortOrder === 'asc' ? amtA - amtB : amtB - amtA;
        }
      });
  }, [activePurchases, searchQuery, statusFilter, typeFilter, sortField, sortOrder]);

  // Paginated Purchases
  const totalPages = Math.max(1, Math.ceil(filteredPurchases.length / pageSize));
  const paginatedPurchases = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPurchases.slice(start, start + pageSize);
  }, [filteredPurchases, currentPage, pageSize]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, typeFilter]);

  // Export Filtered Purchases as CSV
  const handleExportCSV = () => {
    if (filteredPurchases.length === 0) return;

    const headers = [
      'Order ID',
      'Payment ID',
      'User ID',
      'User Email',
      'User Name',
      'Item Name',
      'Item Type',
      'Amount Paid',
      'Currency',
      'Status',
      'Purchased Date',
    ];

    const escapeCsv = (str?: string | number | null) => {
      if (str === undefined || str === null) return '""';
      const s = String(str).replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = filteredPurchases.map((p) => [
      escapeCsv(p.orderId),
      escapeCsv(p.paymentId || (p.status === 'free' ? 'FREE' : '')),
      escapeCsv(p.userId),
      escapeCsv(p.userEmail || p.customer?.email || ''),
      escapeCsv(p.userName || p.customer?.name || ''),
      escapeCsv(p.itemName),
      escapeCsv(p.itemType),
      escapeCsv(p.financials?.amountPaid ?? 0),
      escapeCsv(p.financials?.currency || 'INR'),
      escapeCsv(p.status),
      escapeCsv(p.purchasedAt),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateTag = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `quantum_veda_purchases_${dateTag}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
    }
  };

  const formatCurrency = (amount: number, currency: string = 'INR') => {
    if (amount === 0) return '₹0 Free';
    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: currency,
        maximumFractionDigits: 0,
      }).format(amount);
    } catch {
      return `₹${amount.toLocaleString('en-IN')}`;
    }
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(d);
    } catch {
      return isoString;
    }
  };

  const renderStatusBadge = (status: string, amount: number) => {
    const isFree = amount === 0 || status === 'free';
    const s = status.toLowerCase();

    if (s === 'completed' || s === 'paid' || s === 'captured' || s === 'success') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Completed
        </span>
      );
    }

    if (isFree) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
          <Sparkles className="w-3.5 h-3.5" />
          Free
        </span>
      );
    }

    if (s === 'refunded') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
          <AlertTriangle className="w-3.5 h-3.5" />
          Refunded
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">
        <AlertCircle className="w-3.5 h-3.5" />
        Failed
      </span>
    );
  };

  const handleInspect = (purchase: PurchaseRecord) => {
    setSelectedPurchase(purchase);
    setIsModalOpen(true);
  };

  const isLoading = propLoading || isFetching;

  const activeError = propError || fetchError;

  return (
    <div className="space-y-6 pb-12">
      {/* Error Banner if active */}
      {activeError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-rose-300 text-xs sm:text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span className="flex-1">{activeError}</span>
          <button
            type="button"
            onClick={() => setFetchError(null)}
            className="text-rose-400 hover:text-rose-200 p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight">
              Purchases & Financial Ledger
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
              Live Settlement
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time Razorpay settlements, cohort course enrollments & Vedic event registrations
          </p>
        </div>

        <div className="flex items-center gap-2">
          {propRefresh && (
            <button
              type="button"
              onClick={propRefresh}
              disabled={isLoading}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-cyan-400 hover:bg-slate-800 text-xs sm:text-sm font-medium transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
              <span>Sync Ledger</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredPurchases.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-slate-950 font-semibold text-xs sm:text-sm shadow-lg shadow-cyan-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 1. Financial KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Transactions */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800/80 shadow-md backdrop-blur-sm relative overflow-hidden group hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-medium text-slate-400 uppercase tracking-wider">
              Total Transactions
            </span>
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-slate-100 font-mono">
              {kpis.totalTransactions.toLocaleString()}
            </div>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
              <span>All recorded ledger entries</span>
            </p>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-cyan-500 to-blue-500 opacity-60" />
        </div>

        {/* Gross Paid Revenue */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800/80 shadow-md backdrop-blur-sm relative overflow-hidden group hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-medium text-slate-400 uppercase tracking-wider">
              Gross Paid Revenue
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">
              {formatCurrency(kpis.grossPaidRevenue)}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Completed purchases in INR
            </p>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500 opacity-60" />
        </div>

        {/* Free Registrations */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800/80 shadow-md backdrop-blur-sm relative overflow-hidden group hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-medium text-slate-400 uppercase tracking-wider">
              Free Registrations
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-blue-400 font-mono">
              {kpis.freeRegistrations.toLocaleString()}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Complimentary passes (₹0)
            </p>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500 opacity-60" />
        </div>

        {/* Refunded / Failed Transactions */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800/80 shadow-md backdrop-blur-sm relative overflow-hidden group hover:border-slate-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-medium text-slate-400 uppercase tracking-wider">
              Refunds & Failures
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-amber-400 font-mono">
              {kpis.refundedOrFailed.toLocaleString()}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Revoked or failed transactions
            </p>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-amber-500 to-rose-500 opacity-60" />
        </div>
      </div>

      {/* 2. Filters & Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800/80 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter search query..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-100 placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <label htmlFor="purchases-status-filter" className="text-xs text-slate-400 font-medium whitespace-nowrap">
              Status:
            </label>
            <select
              id="purchases-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-200 text-xs sm:text-sm focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="free">Free Passes</option>
              <option value="refunded">Refunded</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-2">
            <label htmlFor="purchases-type-filter" className="text-xs text-slate-400 font-medium whitespace-nowrap">
              Type:
            </label>
            <select
              id="purchases-type-filter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-200 text-xs sm:text-sm focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Types</option>
              <option value="plan">Plans Only</option>
              <option value="event">Events Only</option>
            </select>
          </div>

          {/* Sort By Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (sortField === 'date') {
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                  setSortField('date');
                  setSortOrder('desc');
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                sortField === 'date'
                  ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300'
                  : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Date {sortField === 'date' ? (sortOrder === 'desc' ? '↓' : '↑') : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (sortField === 'amount') {
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                  setSortField('amount');
                  setSortOrder('desc');
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                sortField === 'amount'
                  ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300'
                  : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <IndianRupee className="w-3.5 h-3.5" />
              <span>Amount {sortField === 'amount' ? (sortOrder === 'desc' ? '↓' : '↑') : ''}</span>
            </button>
          </div>
        </div>

        {/* Results metadata row */}
        <div className="flex items-center justify-between text-xs text-slate-400 px-1 pt-1 border-t border-slate-800/60">
          <span>
            Showing <strong className="text-slate-200">{filteredPurchases.length}</strong> matching transaction
            {filteredPurchases.length === 1 ? '' : 's'}
          </span>
          {(searchQuery || statusFilter !== 'all' || typeFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setTypeFilter('all');
              }}
              className="text-cyan-400 hover:underline flex items-center gap-1"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* 3. Responsive Purchases Table & Mobile Card View */}
      {/* Modern Web Guidance: Semantic table with sticky header on desktop, mobile cards on small viewports */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-sm overflow-hidden shadow-xl">
        {/* Desktop View: Semantic Table with sticky header */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Purchases directory data table"
          className="hidden md:block overflow-x-auto max-h-[640px] focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
        >
          <table className="w-full text-left text-xs border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-950 text-slate-400 border-b border-slate-800 uppercase font-mono tracking-wider">
              <tr>
                <th scope="col" className="py-3.5 px-4 font-semibold">Order ID</th>
                <th scope="col" className="py-3.5 px-4 font-semibold">Item & Type</th>
                <th scope="col" className="py-3.5 px-4 font-semibold">Amount</th>
                <th scope="col" className="py-3.5 px-4 font-semibold">Payment Reference</th>
                <th scope="col" className="py-3.5 px-4 font-semibold">Status</th>
                <th scope="col" className="py-3.5 px-4 font-semibold">User</th>
                <th scope="col" className="py-3.5 px-4 font-semibold">Date</th>
                <th scope="col" className="py-3.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              {paginatedPurchases.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 font-mono">
                    No transactions match the selected filters.
                  </td>
                </tr>
              ) : (
                paginatedPurchases.map((purchase) => {
                  const amount = purchase.financials?.amountPaid ?? 0;
                  const currency = purchase.financials?.currency || 'INR';

                  return (
                    <tr
                      key={purchase.orderId || purchase.id}
                      className="hover:bg-slate-800/40 transition-colors group"
                    >
                      {/* Order ID */}
                      <td className="py-3 px-4 font-mono font-medium text-slate-200">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate max-w-[130px]" title={purchase.orderId}>
                            {purchase.orderId}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(purchase.orderId, `order_${purchase.orderId}`)}
                            title="Copy Order ID"
                            className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-cyan-400 transition-colors"
                          >
                            {copiedKey === `order_${purchase.orderId}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Item & Type */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1 max-w-[220px]">
                          <span className="font-medium text-slate-200 truncate" title={purchase.itemName}>
                            {purchase.itemName}
                          </span>
                          <span
                            className={`w-fit text-[10px] font-mono uppercase px-2 py-0.5 rounded font-medium border ${
                              purchase.itemType === 'plan'
                                ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                                : 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                            }`}
                          >
                            {purchase.itemType || 'Plan'}
                          </span>
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-4 font-mono font-bold text-slate-100">
                        {formatCurrency(amount, currency)}
                      </td>

                      {/* Payment ID / Method */}
                      <td className="py-3 px-4 font-mono text-slate-400">
                        <span className="truncate max-w-[140px] block" title={purchase.paymentId || 'Free'}>
                          {purchase.paymentId || (amount === 0 ? 'free_pass' : '—')}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {renderStatusBadge(purchase.status, amount)}
                      </td>

                      {/* User ID */}
                      <td className="py-3 px-4 font-mono text-slate-300">
                        <div className="flex items-center gap-1">
                          <span
                            className="truncate max-w-[110px]"
                            title={purchase.userEmail || purchase.userId}
                          >
                            {purchase.userEmail || purchase.userId}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(purchase.userId, `user_${purchase.orderId}`)}
                            title="Copy User ID"
                            className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-cyan-400 transition-colors"
                          >
                            {copiedKey === `user_${purchase.orderId}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {formatDate(purchase.purchasedAt)}
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleInspect(purchase)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600/20 text-slate-200 hover:text-cyan-300 border border-slate-700 hover:border-cyan-500/50 transition-all font-medium active:scale-95 text-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View: Stacked Card Layout (< md viewport) with Clear Semantic Labels */}
        <div className="md:hidden divide-y divide-slate-800/80 p-3 space-y-3">
          {paginatedPurchases.length === 0 ? (
            <div className="py-12 text-center text-slate-500 font-mono text-xs">
              No transactions match the selected filters.
            </div>
          ) : (
            paginatedPurchases.map((purchase) => {
              const amount = purchase.financials?.amountPaid ?? 0;
              const currency = purchase.financials?.currency || 'INR';

              return (
                <div
                  key={purchase.orderId || purchase.id}
                  className="pt-3 first:pt-0 bg-slate-950/40 rounded-xl p-4 border border-slate-800/80 space-y-3"
                >
                  {/* Top line: Item & Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`inline-block text-[10px] font-mono uppercase px-2 py-0.5 rounded font-medium border mb-1.5 ${
                          purchase.itemType === 'plan'
                            ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                            : 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                        }`}
                      >
                        {purchase.itemType || 'Plan'}
                      </span>
                      <h3 className="font-semibold text-slate-100 text-sm leading-tight">
                        {purchase.itemName}
                      </h3>
                    </div>
                    <div>{renderStatusBadge(purchase.status, amount)}</div>
                  </div>

                  {/* Labeled Card Details */}
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {/* Amount */}
                    <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/60">
                      <span className="text-[10px] font-mono text-slate-400 uppercase block">
                        Amount
                      </span>
                      <span className="font-mono font-bold text-slate-100 text-sm">
                        {formatCurrency(amount, currency)}
                      </span>
                    </div>

                    {/* Date */}
                    <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/60">
                      <span className="text-[10px] font-mono text-slate-400 uppercase block">
                        Date
                      </span>
                      <span className="font-mono text-slate-300 text-xs truncate block">
                        {formatDate(purchase.purchasedAt)}
                      </span>
                    </div>

                    {/* Order ID */}
                    <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/60 col-span-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-slate-400 uppercase">
                          Order ID
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(purchase.orderId, `mob_order_${purchase.orderId}`)}
                          className="text-slate-400 hover:text-cyan-400"
                        >
                          {copiedKey === `mob_order_${purchase.orderId}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <span className="font-mono text-slate-200 text-xs break-all block mt-0.5">
                        {purchase.orderId}
                      </span>
                    </div>

                    {/* User ID */}
                    <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/60 col-span-2">
                      <span className="text-[10px] font-mono text-slate-400 uppercase block">
                        User / Buyer
                      </span>
                      <span className="font-mono text-slate-300 text-xs truncate block mt-0.5">
                        {purchase.userEmail || purchase.userId}
                      </span>
                    </div>
                  </div>

                  {/* Mobile Card Action */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => handleInspect(purchase)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs border border-slate-700 active:scale-98 transition-all"
                    >
                      <Eye className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Inspect Receipt & JSON</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="px-4 py-3 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-mono">
              Page <strong className="text-slate-200">{currentPage}</strong> of{' '}
              <strong className="text-slate-200">{totalPages}</strong>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4. Purchase Detail Modal */}
      <PurchaseDetailModal
        purchase={selectedPurchase}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedPurchase(null);
        }}
      />
    </div>
  );
};

export default PurchasesTab;

