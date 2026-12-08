import React from 'react';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  ShoppingBag,
  Calendar,
} from 'lucide-react';
import type { TabType } from '../../types';

export interface MobileNavProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  badges?: Partial<Record<TabType, number | string>>;
}

interface MobileNavItem {
  id: TabType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MOBILE_ITEMS: MobileNavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'plans', label: 'Plans', icon: CreditCard },
  { id: 'purchases', label: 'Purchases', icon: ShoppingBag },
  { id: 'events', label: 'Events', icon: Calendar },
];

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  onSelectTab,
  badges = {},
}) => {
  return (
    <nav
      role="navigation"
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-xl border-t border-slate-800/90 px-2 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.5)] transition-transform duration-200"
    >
      <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badgeValue = badges[item.id];

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={`${item.label} tab${
                badgeValue ? `, ${badgeValue} items` : ''
              }`}
              className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl py-1 px-1 transition-all duration-150 relative active:scale-95 focus:outline-none focus:ring-1 focus:ring-cyan-400 ${
                isActive
                  ? 'text-cyan-400 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
              }`}
            >
              {/* Active Glow Pill Indicator */}
              {isActive && (
                <span className="absolute -top-1 w-8 h-1 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
              )}

              {/* Icon with potential badge */}
              <div className="relative flex items-center justify-center">
                <Icon
                  className={`w-5 h-5 transition-transform duration-150 ${
                    isActive
                      ? 'scale-110 drop-shadow-[0_0_6px_rgba(6,182,212,0.6)]'
                      : ''
                  }`}
                />
                {badgeValue !== undefined && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-mono font-bold flex items-center justify-center shadow-sm">
                    {badgeValue}
                  </span>
                )}
              </div>

              {/* Label */}
              <span
                className={`text-[10px] tracking-tight mt-1 truncate max-w-full font-mono ${
                  isActive ? 'text-cyan-300 font-bold' : 'text-slate-400'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileNav;
