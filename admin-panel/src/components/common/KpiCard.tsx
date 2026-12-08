import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export interface KpiCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor?: 'cyan' | 'blue' | 'purple' | 'emerald' | 'amber' | 'rose';
  badgeText?: string;
  badgeVariant?: 'positive' | 'neutral' | 'accent' | 'warning';
  onClick?: () => void;
  className?: string;
}

const ACCENT_STYLES = {
  cyan: {
    borderHover: 'hover:border-cyan-500/50',
    iconBg: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 shadow-cyan-500/20',
    topGlow: 'from-cyan-500/60 via-cyan-400/20 to-transparent',
    badge: 'bg-cyan-950/70 text-cyan-300 border-cyan-800/60',
    accentDot: 'bg-cyan-400',
  },
  emerald: {
    borderHover: 'hover:border-emerald-500/50',
    iconBg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-emerald-500/20',
    topGlow: 'from-emerald-500/60 via-emerald-400/20 to-transparent',
    badge: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60',
    accentDot: 'bg-emerald-400',
  },
  purple: {
    borderHover: 'hover:border-purple-500/50',
    iconBg: 'bg-purple-500/10 border-purple-500/30 text-purple-400 shadow-purple-500/20',
    topGlow: 'from-purple-500/60 via-purple-400/20 to-transparent',
    badge: 'bg-purple-950/70 text-purple-300 border-purple-800/60',
    accentDot: 'bg-purple-400',
  },
  amber: {
    borderHover: 'hover:border-amber-500/50',
    iconBg: 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-amber-500/20',
    topGlow: 'from-amber-500/60 via-amber-400/20 to-transparent',
    badge: 'bg-amber-950/70 text-amber-300 border-amber-800/60',
    accentDot: 'bg-amber-400',
  },
  blue: {
    borderHover: 'hover:border-blue-500/50',
    iconBg: 'bg-blue-500/10 border-blue-500/30 text-blue-400 shadow-blue-500/20',
    topGlow: 'from-blue-500/60 via-blue-400/20 to-transparent',
    badge: 'bg-blue-950/70 text-blue-300 border-blue-800/60',
    accentDot: 'bg-blue-400',
  },
  rose: {
    borderHover: 'hover:border-rose-500/50',
    iconBg: 'bg-rose-500/10 border-rose-500/30 text-rose-400 shadow-rose-500/20',
    topGlow: 'from-rose-500/60 via-rose-400/20 to-transparent',
    badge: 'bg-rose-950/70 text-rose-300 border-rose-800/60',
    accentDot: 'bg-rose-400',
  },
};

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subValue,
  icon: Icon,
  accentColor = 'cyan',
  badgeText,
  onClick,
  className = '',
}) => {
  const styles = ACCENT_STYLES[accentColor];

  const content = (
    <div
      className={`relative group overflow-hidden rounded-2xl bg-slate-900/70 border border-slate-800/90 p-4 sm:p-5 backdrop-blur-xl transition-all duration-300 hover:bg-slate-900/90 hover:shadow-xl ${styles.borderHover} ${
        onClick ? 'cursor-pointer active:scale-[0.99]' : ''
      } ${className}`}
    >
      {/* Top subtle ambient gradient accent line */}
      <div
        className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${styles.topGlow}`}
      />

      {/* Background ambient radial highlight */}
      <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-slate-800/20 blur-2xl pointer-events-none group-hover:bg-slate-700/30 transition-all duration-500" />

      {/* Header: Icon + Badge / Title */}
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex items-center justify-center w-10 h-10 rounded-xl border shadow-sm ${styles.iconBg} transition-transform duration-300 group-hover:scale-105`}
        >
          <Icon className="w-5 h-5" />
        </div>

        {badgeText && (
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border ${styles.badge} shrink-0`}
          >
            {badgeText}
          </span>
        )}

        {onClick && !badgeText && (
          <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition-colors shrink-0" />
        )}
      </div>

      {/* Metric Title & Value */}
      <div className="mt-3.5 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400">
            {title}
          </span>
          {onClick && badgeText && (
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400 transition-colors" />
          )}
        </div>

        <div className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-white group-hover:text-slate-100 transition-colors">
          {value}
        </div>

        {subValue && (
          <p className="text-xs text-slate-400 pt-0.5 truncate flex items-center gap-1.5 font-sans">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${styles.accentDot} shrink-0 opacity-75`} />
            <span className="truncate">{subValue}</span>
          </p>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${title}: ${value}. ${subValue || ''}`}
        className="text-left w-full focus:outline-none focus:ring-2 focus:ring-cyan-500/60 rounded-2xl block"
      >
        {content}
      </button>
    );
  }

  return content;
};

export default KpiCard;
