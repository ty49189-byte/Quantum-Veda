import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { Activity, Zap, Clock } from 'lucide-react';

export interface UserActivityChartProps {
  totalUsers?: number;
  activeUsers?: number; // 30 days
  currentUsers?: number; // 7 days
  className?: string;
  onNavigateUsers?: (filter?: string) => void;
}

interface ActivitySegment {
  id: string;
  label: string;
  shortLabel: string;
  count: number;
  color: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: ActivitySegment;
    value?: number;
  }>;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl bg-slate-900/95 border border-slate-700/80 p-3 shadow-2xl backdrop-blur-md min-w-[180px] z-50">
      <div className="flex items-center gap-2 border-b border-slate-800 pb-1.5 mb-2">
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-xs font-mono font-bold text-white truncate">
          {item.label}
        </span>
      </div>
      <div className="space-y-1 text-xs">
        <div className="flex justify-between text-slate-300">
          <span>Active Accounts:</span>
          <span className="font-mono font-bold text-white">{item.count}</span>
        </div>
        <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
          {item.description}
        </div>
      </div>
    </div>
  );
};

export const UserActivityChart: React.FC<UserActivityChartProps> = ({
  totalUsers = 142,
  activeUsers = 98,
  currentUsers = 47,
  className = '',
  onNavigateUsers,
}) => {
  // Ensure valid math even if props are dynamic
  const safeTotal = Math.max(1, totalUsers);
  const safeCurrent = Math.min(safeTotal, Math.max(0, currentUsers));
  const safeActiveOnly = Math.max(0, Math.min(safeTotal - safeCurrent, activeUsers - safeCurrent));
  const safeInactive = Math.max(0, safeTotal - (safeCurrent + safeActiveOnly));

  const activeRate = Math.round(((safeCurrent + safeActiveOnly) / safeTotal) * 100);

  const segments: ActivitySegment[] = [
    {
      id: 'current',
      label: 'Current Disciples (7d)',
      shortLabel: 'Current (≤ 7d)',
      count: safeCurrent,
      color: '#f59e0b', // Amber
      icon: Zap,
      description: 'Logged in and active during the last 7 days',
    },
    {
      id: 'active_monthly',
      label: 'Active Disciples (8-30d)',
      shortLabel: 'Active (8-30d)',
      count: safeActiveOnly,
      color: '#10b981', // Emerald
      icon: Activity,
      description: 'Logged in between 8 and 30 days ago',
    },
    {
      id: 'dormant',
      label: 'Dormant Accounts (>30d)',
      shortLabel: 'Dormant (> 30d)',
      count: safeInactive,
      color: '#475569', // Slate
      icon: Clock,
      description: 'No session activity recorded in past 30 days',
    },
  ];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-slate-900/70 border border-slate-800/90 p-4 sm:p-5 backdrop-blur-xl transition-all duration-300 hover:border-slate-700/90 flex flex-col justify-between ${className}`}
    >
      {/* Top subtle glow line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-amber-500/40 via-emerald-500/30 to-cyan-500/40" />

      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold font-mono tracking-tight text-white uppercase">
              User Activity vs Signups
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Recency telemetry across 7-day, 30-day and dormant cohorts
          </p>
        </div>

        {/* 30-day health badge */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-950/70 border border-emerald-800/60 text-emerald-300 text-xs font-mono font-bold shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          {activeRate}% Active
        </div>
      </div>

      {/* Donut Chart Canvas */}
      <div className="relative w-full min-w-0 h-[260px] flex items-center justify-center">
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Tooltip content={<CustomTooltip />} />
            <Pie
              data={segments}
              dataKey="count"
              nameKey="shortLabel"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={4}
              cornerRadius={4}
              stroke="#0f172a"
              strokeWidth={3}
            >
              {segments.map((entry) => (
                <Cell
                  key={entry.id}
                  fill={entry.color}
                  className="cursor-pointer transition-opacity hover:opacity-80"
                  onClick={() => onNavigateUsers?.(entry.id)}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* Central Counter Display */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
          <span className="text-2xl sm:text-3xl font-extrabold font-mono text-white tracking-tight">
            {totalUsers}
          </span>
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
            Total Disciples
          </span>
        </div>
      </div>

      {/* Activity Breakdown List */}
      <div className="space-y-2 pt-3 mt-1 border-t border-slate-800/60 text-xs font-mono">
        {segments.map((seg) => {
          const share = Math.round((seg.count / safeTotal) * 100);
          const Icon = seg.icon;

          return (
            <div
              key={seg.id}
              onClick={() => onNavigateUsers?.(seg.id)}
              className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-slate-950/40 border border-slate-800/40 hover:border-slate-700/60 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-slate-300 truncate text-[11px]">
                  {seg.shortLabel}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-white text-[11px]">{seg.count}</span>
                <span className="text-slate-500 text-[10px]">({share}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default UserActivityChart;
