import React, { useState } from 'react';
import {
  Users,
  Activity,
  Zap,
  Award,
  ShoppingBag,
  IndianRupee,
  Rocket,
  Calendar,
  ArrowRight,
  Download,
  CreditCard,
  CheckCircle2,
  Sparkles,
  XCircle,
  RotateCcw,
  RefreshCw,
  FileSpreadsheet,
} from 'lucide-react';
import type {
  MetricsData,
  UserProfile,
  PurchaseRecord,
  PlanItem,
  EventItem,
} from '../../types';
import { KpiCard } from '../common/KpiCard';
import { RevenueTrendChart } from '../charts/RevenueTrendChart';
import { PlanDistributionChart } from '../charts/PlanDistributionChart';
import { UserActivityChart } from '../charts/UserActivityChart';

export interface OverviewTabProps {
  onNavigate?: (tab: string) => void;
  metrics?: MetricsData | null;
  users?: UserProfile[];
  purchases?: PurchaseRecord[];
  plans?: PlanItem[];
  events?: EventItem[];
  isLoading?: boolean;
  onRefresh?: () => void;
  onExportDb?: () => void;
}

function formatRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  } catch {
    return dateString;
  }
}

function getUserInitials(name?: string, email?: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  }
  if (email) {
    return email.substring(0, 2).toUpperCase();
  }
  return 'QV';
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  onNavigate,
  metrics,
  users,
  purchases,
  plans,
  events,
  isLoading = false,
  onRefresh,
  onExportDb,
}) => {
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // 1. Metric Calculations
  const totalUsers = metrics?.totalUsers ?? users?.length ?? 0;
  const activeUsers = metrics?.activeUsers ?? 0;
  const currentUsers = metrics?.currentUsers ?? 0;
  const paidPlanUsers = metrics?.paidPlanUsers ?? 0;

  const activePct = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;
  const currentPct = totalUsers > 0 ? Math.round((currentUsers / totalUsers) * 100) : 0;
  const conversionRate =
    totalUsers > 0 ? ((paidPlanUsers / totalUsers) * 100).toFixed(1) : '0.0';

  const purchaseList = purchases && purchases.length > 0 ? purchases : [];
  const totalPurchases = metrics?.totalPurchases ?? (purchases ? purchases.length : 0);

  // Completed vs Free count
  let completedCount = 0;
  let freeCount = 0;
  if (purchases && purchases.length > 0) {
    completedCount = purchases.filter((p) => p.status === 'completed').length;
    freeCount = purchases.filter((p) => p.status === 'free' || p.financials?.amountPaid === 0).length;
  }

  const grossRevenue =
    metrics?.totalRevenue ??
    (purchases && purchases.length > 0
      ? purchases.reduce(
          (acc, p) => (p.status === 'completed' ? acc + (p.financials?.amountPaid || 0) : acc),
          0
        )
      : 0);

  const totalPlans = metrics?.totalPlans ?? plans?.length ?? 0;
  const totalEvents = metrics?.totalEvents ?? events?.length ?? 0;

  // Latest 5 transactions
  const latestTransactions = purchaseList.slice(0, 5);

  // Quick Action: Export Database
  const handleExport = () => {
    if (onExportDb) {
      onExportDb();
    } else {
      // Trigger client-side JSON snapshot download
      const snapshot = {
        exportedAt: new Date().toISOString(),
        system: 'Quantum Veda Mission Control',
        kpiMetrics: {
          totalUsers,
          activeUsers,
          currentUsers,
          paidPlanUsers,
          totalPurchases,
          grossRevenue,
          totalPlans,
          totalEvents,
        },
        transactions: purchaseList,
      };

      const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `quantum-veda-telemetry-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }

    setExportNotice('Telemetry snapshot exported successfully');
    setTimeout(() => setExportNotice(null), 4000);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Export notification toast */}
      {exportNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900/95 border border-emerald-500/50 shadow-2xl backdrop-blur-xl text-emerald-300 text-xs font-mono font-medium animate-in slide-in-from-top-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* Top Mission Status & Action Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-slate-950/90 border border-slate-800/80 backdrop-blur-xl">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0 shadow-sm shadow-cyan-500/10">
            <Rocket className="w-5 h-5 animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold font-mono tracking-tight text-white uppercase truncate">
                Mission Telemetry Overview
              </h2>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-950/80 border border-cyan-800/70 text-cyan-300">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                LIVE
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 truncate font-sans">
              Real-time platform metrics, enrollment trajectories & financial health
            </p>
          </div>
        </div>

        {/* Quick Actions Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Refresh telemetry data"
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-mono font-medium flex items-center gap-2 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-cyan-400 ${
                  isLoading ? 'animate-spin' : ''
                }`}
              />
              <span className="hidden sm:inline">Sync</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate?.('users')}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-slate-200 text-xs font-mono font-medium flex items-center gap-2 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          >
            <Award className="w-3.5 h-3.5 text-purple-400" />
            <span>View Paid Users</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('plans')}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-slate-200 text-xs font-mono font-medium flex items-center gap-2 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          >
            <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
            <span>Manage Plans</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('purchases')}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-slate-200 text-xs font-mono font-medium flex items-center gap-2 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-blue-400" />
            <span>View Transactions</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold flex items-center gap-2 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export DB</span>
          </button>
        </div>
      </div>

      {/* 1. KPI Metrics Grid (1 col on mobile, 2 col on tablet, 4 col on desktop) */}
      <section aria-label="Core Key Performance Indicators">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {/* Card 1: Total Users */}
          <KpiCard
            title="Total Users"
            value={totalUsers.toLocaleString('en-IN')}
            subValue="Registered disciples & explorers"
            icon={Users}
            accentColor="cyan"
            badgeText="All accounts"
            onClick={() => onNavigate?.('users')}
          />

          {/* Card 2: Active Users (30 days) */}
          <KpiCard
            title="Active Users (30d)"
            value={activeUsers.toLocaleString('en-IN')}
            subValue={`${activePct}% of total disciples`}
            icon={Activity}
            accentColor="emerald"
            badgeText="30-day window"
            onClick={() => onNavigate?.('users')}
          />

          {/* Card 3: Current Users (7 days) */}
          <KpiCard
            title="Current Users (7d)"
            value={currentUsers.toLocaleString('en-IN')}
            subValue={`${currentPct}% weekly active engagement`}
            icon={Zap}
            accentColor="amber"
            badgeText="Past 7 days"
            onClick={() => onNavigate?.('users')}
          />

          {/* Card 4: Paid Plan Users */}
          <KpiCard
            title="Paid Plan Users"
            value={paidPlanUsers.toLocaleString('en-IN')}
            subValue={`${conversionRate}% conversion rate`}
            icon={Award}
            accentColor="purple"
            badgeText="Enrolled"
            onClick={() => onNavigate?.('users')}
          />

          {/* Card 5: Total Purchases */}
          <KpiCard
            title="Total Purchases"
            value={totalPurchases.toLocaleString('en-IN')}
            subValue={`${completedCount} completed · ${freeCount} free`}
            icon={ShoppingBag}
            accentColor="blue"
            badgeText="Ledger items"
            onClick={() => onNavigate?.('purchases')}
          />

          {/* Card 6: Gross Revenue */}
          <KpiCard
            title="Gross Revenue"
            value={`₹${grossRevenue.toLocaleString('en-IN')}`}
            subValue={completedCount > 0 ? `Avg ₹${Math.round(grossRevenue / completedCount).toLocaleString('en-IN')} / paid order` : '0 paid orders'}
            icon={IndianRupee}
            accentColor="emerald"
            badgeText="Gross INR"
            onClick={() => onNavigate?.('purchases')}
          />

          {/* Card 7: Active Plans */}
          <KpiCard
            title="Active Plans"
            value={`${totalPlans} plans`}
            subValue={totalPlans > 0 ? `${totalPlans} cohort tracks configured` : 'No plans configured'}
            icon={Rocket}
            accentColor="cyan"
            badgeText={totalPlans > 0 ? `${totalPlans} Tiers` : 'Tiers'}
            onClick={() => onNavigate?.('plans')}
          />

          {/* Card 8: Total Events */}
          <KpiCard
            title="Total Events"
            value={`${totalEvents} events`}
            subValue={totalEvents > 0 ? `${totalEvents} platform events registered` : 'No events scheduled'}
            icon={Calendar}
            accentColor="amber"
            badgeText="Summits & Labs"
            onClick={() => onNavigate?.('events')}
          />
        </div>
      </section>

      {/* 2. Responsive Recharts Visualizations Grid */}
      <section aria-label="Visualizations and Telemetry Analytics">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          {/* Top Row: Revenue Trend Chart (7 cols on desktop) */}
          <div className="lg:col-span-7 min-w-0">
            <RevenueTrendChart
              totalRevenue={grossRevenue}
              totalOrders={totalPurchases}
              className="h-full"
            />
          </div>

          {/* Top Row: User Activity vs Total Signups (5 cols on desktop) */}
          <div className="lg:col-span-5 min-w-0">
            <UserActivityChart
              totalUsers={totalUsers}
              activeUsers={activeUsers}
              currentUsers={currentUsers}
              className="h-full"
              onNavigateUsers={() => onNavigate?.('users')}
            />
          </div>

          {/* Bottom Row: Plan Enrollment Distribution (6 cols on desktop) */}
          <div className="lg:col-span-6 min-w-0">
            <PlanDistributionChart
              totalMembers={paidPlanUsers}
              className="h-full"
              onSelectPlan={() => onNavigate?.('plans')}
            />
          </div>

          {/* Bottom Row: Recent Activity & Purchases (6 cols on desktop) */}
          <div className="lg:col-span-6 min-w-0">
            <div className="relative overflow-hidden rounded-2xl bg-slate-900/70 border border-slate-800/90 p-4 sm:p-5 backdrop-blur-xl transition-all duration-300 hover:border-slate-700/90 flex flex-col justify-between h-full">
              {/* Top subtle glow line */}
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-blue-500/40 via-purple-500/30 to-cyan-500/40" />

              <div>
                {/* Header */}
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                      <h2 className="text-sm font-bold font-mono tracking-tight text-white uppercase">
                        Recent Activity & Purchases
                      </h2>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Latest 5 transactions across Vedic plans & space workshops
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate?.('purchases')}
                    className="flex items-center gap-1 text-xs font-mono text-cyan-400 hover:text-cyan-300 font-medium shrink-0 group focus:outline-none"
                  >
                    <span>View All</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>

                {/* Transaction Rows */}
                <div className="space-y-2.5">
                  {latestTransactions.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500 font-mono">
                      No recent transactions recorded.
                    </div>
                  ) : (
                    latestTransactions.map((tx) => {
                    const initials = getUserInitials(tx.userName, tx.userEmail);
                    const isCompleted = tx.status === 'completed';
                    const isFree = tx.status === 'free';
                    const isFailed = tx.status === 'failed';
                    const isRefunded = tx.status === 'refunded';

                    return (
                      <div
                        key={tx.id || tx.orderId}
                        onClick={() => onNavigate?.('purchases')}
                        className="group flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800/60 hover:border-slate-700/80 hover:bg-slate-950/90 transition-all cursor-pointer"
                      >
                        {/* User & Item info */}
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Avatar badge */}
                          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-slate-900 border border-slate-700/60 text-cyan-400 font-mono font-bold text-xs shrink-0 group-hover:border-cyan-500/40">
                            {initials}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-white truncate group-hover:text-cyan-300 transition-colors">
                                {tx.userName || 'Disciple'}
                              </span>
                              <span className="text-[10px] font-mono text-slate-500 hidden sm:inline truncate">
                                {tx.orderId}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5 font-mono">
                              {tx.itemName}
                            </p>
                          </div>
                        </div>

                        {/* Status, Amount & Time */}
                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/40">
                          {/* Status Pill */}
                          {isCompleted && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-emerald-950/60 border border-emerald-800/60 text-emerald-300">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              Completed
                            </span>
                          )}
                          {isFree && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-cyan-950/60 border border-cyan-800/60 text-cyan-300">
                              <Sparkles className="w-3 h-3 text-cyan-400" />
                              Free
                            </span>
                          )}
                          {isFailed && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-rose-950/60 border border-rose-800/60 text-rose-300">
                              <XCircle className="w-3 h-3 text-rose-400" />
                              Failed
                            </span>
                          )}
                          {isRefunded && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-amber-950/60 border border-amber-800/60 text-amber-300">
                              <RotateCcw className="w-3 h-3 text-amber-400" />
                              Refunded
                            </span>
                          )}

                          {/* Price */}
                          <span className="font-mono text-xs font-bold text-white min-w-[60px] text-right">
                            {isFree || tx.financials?.amountPaid === 0
                              ? '₹0'
                              : `₹${(tx.financials?.amountPaid || 0).toLocaleString('en-IN')}`}
                          </span>

                          {/* Timestamp */}
                          <span className="text-[10px] font-mono text-slate-500 min-w-[65px] text-right">
                            {formatRelativeTime(tx.purchasedAt)}
                          </span>
                        </div>
                      </div>
                    );
                  }))}
                </div>
              </div>

              {/* Card Footer */}
              <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-800/60 text-[11px] font-mono text-slate-400">
                <span className="text-slate-500">
                  Showing {latestTransactions.length} of {totalPurchases} total
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate?.('purchases')}
                  className="flex items-center gap-1 text-slate-400 hover:text-cyan-300 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Audit Ledger</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default OverviewTab;
