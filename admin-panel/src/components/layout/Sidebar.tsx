import React from 'react';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  ShoppingBag,
  Calendar,
  Activity,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Radio,
  X,
  LogOut,
} from 'lucide-react';
import type { TabType } from '../../types';

export interface SidebarProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  badges?: Partial<Record<TabType, number | string>>;
  isMobileDrawer?: boolean;
  onCloseMobileDrawer?: () => void;
  onSignOut?: () => void;
}

interface NavItem {
  id: TabType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    description: 'Metrics & telemetry',
  },
  {
    id: 'users',
    label: 'Users',
    icon: Users,
    description: 'Registered disciples & explorers',
  },
  {
    id: 'plans',
    label: 'Plans',
    icon: CreditCard,
    description: 'Vedic flight courses & tiers',
  },
  {
    id: 'purchases',
    label: 'Purchases',
    icon: ShoppingBag,
    description: 'Transactions & orders',
  },
  {
    id: 'events',
    label: 'Events',
    icon: Calendar,
    description: 'Space lectures & summits',
  },
  {
    id: 'diagnostics',
    label: 'Diagnostics',
    icon: Activity,
    description: 'System health & logs',
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  badges = {},
  isMobileDrawer = false,
  onCloseMobileDrawer,
  onSignOut,
}) => {
  const sidebarWidth = isMobileDrawer
    ? 'w-72 max-w-[85vw]'
    : isCollapsed
    ? 'w-20'
    : 'w-64';

  return (
    <aside
      aria-label="Quantum Veda Navigation Sidebar"
      className={`relative flex flex-col h-full ${sidebarWidth} bg-slate-950/95 border-r border-slate-800/90 backdrop-blur-xl text-slate-200 transition-all duration-300 ease-in-out select-none z-30`}
    >
      {/* Branding / Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-slate-800/80">
        <div className="flex items-center gap-3 overflow-hidden">
          {/* Aerospace Quantum Logo Badge */}
          <div className="relative shrink-0 flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 via-blue-600/30 to-purple-600/20 border border-cyan-500/50 shadow-md shadow-cyan-500/10">
            <span className="text-cyan-400 font-mono text-base font-black tracking-widest">
              QV
            </span>
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping opacity-75" />
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 border border-slate-950" />
          </div>

          {(!isCollapsed || isMobileDrawer) && (
            <div className="flex flex-col min-w-0 transition-opacity duration-200">
              <span className="font-mono text-xs font-black tracking-widest uppercase text-cyan-400 truncate">
                QUANTUM VEDA
              </span>
              <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase truncate">
                ADMIN CONSOLE
              </span>
            </div>
          )}
        </div>

        {/* Action button: Close for Mobile Drawer, or Collapse for Desktop */}
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            aria-label="Close menu drawer"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-850 active:scale-95 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden md:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-900 active:scale-95 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500"
          >
            {isCollapsed ? (
              <ChevronRight className="w-5 h-5" />
            ) : (
              <ChevronLeft className="w-5 h-5" />
            )}
          </button>
        )}
      </div>

      {/* Sub-header Aerospace status badge (visible when expanded) */}
      {(!isCollapsed || isMobileDrawer) && (
        <div className="px-4 py-2.5 bg-slate-900/40 border-b border-slate-800/60 flex items-center justify-between text-[11px] font-mono text-slate-400">
          <div className="flex items-center gap-1.5">
            <Radio className="w-3 h-3 text-cyan-400 animate-pulse" />
            <span className="tracking-wider uppercase">ORBITAL MATRIX</span>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-cyan-950/70 border border-cyan-800/50 text-[10px] text-cyan-300 font-bold">
            v2.4
          </span>
        </div>
      )}

      {/* Navigation Links */}
      <nav
        role="navigation"
        aria-label="Main tabs"
        className="flex-1 overflow-y-auto px-2 py-4 space-y-1.5 focus:outline-none"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badgeValue = badges[item.id];

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                if (isMobileDrawer && onCloseMobileDrawer) {
                  onCloseMobileDrawer();
                }
              }}
              aria-current={isActive ? 'page' : undefined}
              aria-label={`${item.label} tab${
                badgeValue ? `, ${badgeValue} items` : ''
              }`}
              title={isCollapsed && !isMobileDrawer ? item.label : undefined}
              className={`relative flex items-center w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-left text-sm font-medium transition-all duration-200 group focus:outline-none focus:ring-2 focus:ring-cyan-400/60 ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/20 via-cyan-950/40 to-transparent text-cyan-300 border-l-4 border-cyan-400 shadow-sm shadow-cyan-950'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/60 border-l-4 border-transparent'
              }`}
            >
              {/* Icon */}
              <div
                className={`flex items-center justify-center shrink-0 w-6 h-6 mr-3 transition-colors ${
                  isActive
                    ? 'text-cyan-400 drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]'
                    : 'text-slate-400 group-hover:text-cyan-300'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>

              {/* Text Labels (when expanded) */}
              {(!isCollapsed || isMobileDrawer) && (
                <div className="flex-1 flex items-center justify-between min-w-0 pr-1">
                  <span className="truncate tracking-wide">{item.label}</span>

                  {/* Badge Counter */}
                  {badgeValue !== undefined && (
                    <span
                      className={`ml-2 px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold shrink-0 transition-colors ${
                        isActive
                          ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                          : 'bg-slate-800 text-slate-300 border border-slate-700/60 group-hover:border-slate-600'
                      }`}
                    >
                      {badgeValue}
                    </span>
                  )}
                </div>
              )}

              {/* Mini collapsed badge dot */}
              {isCollapsed && !isMobileDrawer && badgeValue !== undefined && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(6,182,212,0.8)]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer / Telemetry Status Card & Sign Out */}
      <div className="mt-auto border-t border-slate-800/80">
        {onSignOut && (
          <div className="p-2">
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out from admin panel"
              title={isCollapsed && !isMobileDrawer ? 'Sign Out' : undefined}
              className={`flex items-center w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-left text-xs font-mono font-medium text-rose-400 hover:text-rose-200 hover:bg-rose-950/30 border border-transparent hover:border-rose-800/50 transition-all group focus:outline-none focus:ring-2 focus:ring-rose-500/50 ${
                isCollapsed && !isMobileDrawer ? 'justify-center px-0' : ''
              }`}
            >
              <LogOut className="w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
              {(!isCollapsed || isMobileDrawer) && (
                <span className="ml-3 tracking-wide">Sign Out</span>
              )}
            </button>
          </div>
        )}

        {(!isCollapsed || isMobileDrawer) ? (
          <div className="p-3 m-2 rounded-xl bg-slate-900/60 border border-slate-800/80">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono uppercase text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Vedic Security
              </span>
              <span className="text-[10px] font-mono text-emerald-400">ACTIVE</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              Quantum telemetry encryption online.
            </p>
          </div>
        ) : (
          <div className="p-3 flex justify-center border-t border-slate-800/60">
            <div
              title="System Secured"
              className="w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
            />
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
