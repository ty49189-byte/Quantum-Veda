import React from 'react';
import {
  Menu,
  RefreshCw,
  Search,
  Database,
  X,
  LogOut,
} from 'lucide-react';
import type { TabType } from '../../types';

export interface NavbarProps {
  activeTab: TabType;
  onOpenMobileDrawer: () => void;
  isDbLive?: boolean;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  onOpenSearch?: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onSignOut?: () => void;
}

const TAB_TITLES: Record<TabType, { title: string; subtitle: string }> = {
  overview: {
    title: 'Mission Overview',
    subtitle: 'Real-time telemetry, revenue & Vedic community metrics',
  },
  users: {
    title: 'Disciples & Users',
    subtitle: 'Registered accounts, flight readiness & role management',
  },
  plans: {
    title: 'Flight Plans & Tracks',
    subtitle: 'Aerospace curriculum, cohort capacities & pricing tiers',
  },
  purchases: {
    title: 'Transactions & Orders',
    subtitle: 'Financial ledger, payment verification & order audit',
  },
  events: {
    title: 'Vedic Summits & Events',
    subtitle: 'Keynotes, deep-space workshops & participant registration',
  },
  diagnostics: {
    title: 'System Diagnostics',
    subtitle: 'Live health status, database connection & latency telemetry',
  },
};

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onOpenMobileDrawer,
  isDbLive = true,
  isRefreshing = false,
  onRefresh,
  onOpenSearch,
  searchQuery,
  onSearchChange,
  onSignOut,
}) => {
  const currentTabInfo = TAB_TITLES[activeTab] || {
    title: activeTab.toUpperCase(),
    subtitle: 'Control Matrix Panel',
  };

  return (
    <header
      role="banner"
      className="sticky top-0 z-20 w-full h-16 bg-slate-950/85 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-6 flex items-center justify-between transition-colors"
    >
      {/* Left side: Hamburger button (mobile) + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile Hamburger Button (>= 44px touch target) */}
        <button
          type="button"
          onClick={onOpenMobileDrawer}
          aria-label="Open mobile navigation menu"
          className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-cyan-400 hover:bg-slate-800 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Page Title & Breadcrumb */}
        <div className="flex flex-col justify-center min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline-block text-[11px] font-mono uppercase tracking-wider text-cyan-400/80">
              QV //
            </span>
            <h1 className="text-base sm:text-lg font-bold text-slate-100 tracking-tight truncate">
              {currentTabInfo.title}
            </h1>
          </div>
          <p className="hidden md:block text-xs text-slate-400 truncate max-w-md">
            {currentTabInfo.subtitle}
          </p>
        </div>
      </div>

      {/* Right side: Live DB Status Pill + Search + Refresh */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Live system status pill (green pulse "DB Live") */}
        <div
          role="status"
          aria-live="polite"
          title={isDbLive ? 'Database online and synchronized' : 'Database reconnecting...'}
          className={`flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-full border transition-all text-xs font-mono font-medium ${
            isDbLive
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.15)]'
              : 'bg-amber-950/60 border-amber-500/40 text-amber-300'
          }`}
        >
          <span className="relative flex h-2 w-2">
            {isDbLive && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isDbLive ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </span>
          <span className="text-[11px] tracking-wide uppercase flex items-center gap-1">
            <Database className="w-3 h-3 opacity-80 hidden xs:inline" />
            {isDbLive ? 'DB Live' : 'Reconnecting'}
          </span>
        </div>

        {/* Quick Search Button / Input */}
        {onSearchChange !== undefined ? (
          <div className="hidden sm:flex items-center relative min-h-[44px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery || ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Enter search query..."
              aria-label="Quick search query"
              className="min-h-[44px] pl-9 pr-8 py-2 w-44 md:w-56 text-xs bg-slate-900/90 border border-slate-800 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all font-mono"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 text-slate-400 hover:text-slate-200 p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open search dialog"
            title="Search records (Ctrl+K)"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center gap-2 px-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-cyan-400 hover:bg-slate-800 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          >
            <Search className="w-4 h-4" />
            <span className="hidden lg:inline text-xs font-mono text-slate-400">Search...</span>
            <kbd className="hidden lg:inline text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
              ⌘K
            </kbd>
          </button>
        )}

        {/* Manual Refresh Data Button (>= 44px touch target) */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label={isRefreshing ? 'Refreshing data...' : 'Refresh data'}
          title="Manual Refresh Telemetry"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center gap-2 px-3 rounded-xl bg-cyan-950/40 border border-cyan-800/50 text-cyan-300 hover:bg-cyan-900/40 hover:border-cyan-500 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
        >
          <RefreshCw
            className={`w-4 h-4 text-cyan-400 ${isRefreshing ? 'animate-spin' : ''}`}
          />
          <span className="hidden sm:inline text-xs font-mono font-medium">
            {isRefreshing ? 'Syncing...' : 'Refresh'}
          </span>
        </button>

        {/* Quick Sign Out Button */}
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out from admin panel"
            title="Sign out from admin panel"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 px-3 rounded-xl bg-rose-950/40 border border-rose-800/50 text-rose-300 hover:bg-rose-900/40 hover:border-rose-500 active:scale-95 transition-all text-xs font-mono font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/50"
          >
            <LogOut className="w-4 h-4 text-rose-400" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        )}
      </div>
    </header>
  );
};

export default Navbar;
