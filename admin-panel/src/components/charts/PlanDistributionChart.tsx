import React, { useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { CreditCard, PieChart as PieIcon, BarChart2 } from 'lucide-react';

export interface PlanDistributionItem {
  id: string;
  name: string;
  shortName: string;
  enrolled: number;
  capacity: number;
  color: string;
  priceFormatted: string;
  trackId: string;
}

export interface PlanDistributionChartProps {
  data?: PlanDistributionItem[];
  totalMembers?: number;
  className?: string;
  onSelectPlan?: (planId: string) => void;
}

const DEFAULT_PLAN_DATA: PlanDistributionItem[] = [
  {
    id: 'learners',
    name: 'Mission Vikram: Learners Program',
    shortName: 'Learners',
    enrolled: 14,
    capacity: 150,
    color: '#10b981', // Emerald
    priceFormatted: '₹149 / ₹299',
    trackId: 'learners',
  },
  {
    id: 'innovators',
    name: 'Mission Vikram: Innovators Program',
    shortName: 'Innovators',
    enrolled: 12,
    capacity: 100,
    color: '#a855f7', // Purple
    priceFormatted: '₹399 / ₹599',
    trackId: 'innovators',
  },
  {
    id: 'builder_no_kit',
    name: 'Builder Program (Digital Track)',
    shortName: 'Builder (Digital)',
    enrolled: 7,
    capacity: 50,
    color: '#06b6d4', // Cyan
    priceFormatted: '₹999 / ₹1,999',
    trackId: 'builder',
  },
  {
    id: 'builder_with_kit',
    name: 'Builder Program (Hardware Kit)',
    shortName: 'Builder (Kit)',
    enrolled: 5,
    capacity: 50,
    color: '#f59e0b', // Amber
    priceFormatted: '₹1,499 / ₹2,299',
    trackId: 'builder',
  },
];

interface TooltipPayloadItem {
  payload?: PlanDistributionItem;
  value?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  const occupancyRate = Math.round((item.enrolled / item.capacity) * 100);

  return (
    <div className="rounded-xl bg-slate-900/95 border border-slate-700/80 p-3 shadow-2xl backdrop-blur-md min-w-[190px] z-50">
      <div className="flex items-center gap-2 border-b border-slate-800 pb-1.5 mb-2">
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-xs font-mono font-bold text-white truncate">
          {item.shortName}
        </span>
      </div>
      <div className="space-y-1 text-xs">
        <div className="flex justify-between text-slate-300">
          <span>Enrolled Disciples:</span>
          <span className="font-mono font-bold text-white">{item.enrolled}</span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span>Cohort Capacity:</span>
          <span className="font-mono text-slate-400">{item.capacity} max</span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span>Cohort Occupancy:</span>
          <span className="font-mono text-cyan-400 font-semibold">{occupancyRate}%</span>
        </div>
        <div className="flex justify-between text-slate-300 pt-1 border-t border-slate-800/80">
          <span>Pricing Tier:</span>
          <span className="font-mono text-amber-400 text-[11px]">{item.priceFormatted}</span>
        </div>
      </div>
    </div>
  );
};

export const PlanDistributionChart: React.FC<PlanDistributionChartProps> = ({
  data = DEFAULT_PLAN_DATA,
  totalMembers,
  className = '',
  onSelectPlan,
}) => {
  const [displayType, setDisplayType] = useState<'donut' | 'bars'>('donut');

  const computedTotal =
    totalMembers !== undefined
      ? totalMembers
      : data.reduce((sum, item) => sum + item.enrolled, 0);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-slate-900/70 border border-slate-800/90 p-4 sm:p-5 backdrop-blur-xl transition-all duration-300 hover:border-slate-700/90 flex flex-col justify-between ${className}`}
    >
      {/* Top subtle glow line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-500/40 via-cyan-500/30 to-purple-500/40" />

      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/30 text-purple-400">
              <CreditCard className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold font-mono tracking-tight text-white uppercase">
              Plan Enrollment Distribution
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Enrolled disciples across Learners, Innovators & Builder tracks
          </p>
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 bg-slate-950/80 border border-slate-800/80 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setDisplayType('donut')}
            aria-label="Donut chart view"
            className={`min-h-[32px] px-2 py-1 rounded-lg text-xs font-mono transition-all ${
              displayType === 'donut'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <PieIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDisplayType('bars')}
            aria-label="Capacity bars view"
            className={`min-h-[32px] px-2 py-1 rounded-lg text-xs font-mono transition-all ${
              displayType === 'bars'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Content: Donut or Capacity Bars */}
      {displayType === 'donut' ? (
        <div className="relative w-full min-w-0 h-[260px] flex items-center justify-center">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Tooltip content={<CustomTooltip />} />
              <Pie
                data={data}
                dataKey="enrolled"
                nameKey="shortName"
                cx="50%"
                cy="50%"
                innerRadius={62}
                outerRadius={88}
                paddingAngle={4}
                cornerRadius={4}
                stroke="#0f172a"
                strokeWidth={3}
              >
                {data.map((entry) => (
                  <Cell
                    key={entry.id}
                    fill={entry.color}
                    className="cursor-pointer transition-opacity hover:opacity-80"
                    onClick={() => onSelectPlan?.(entry.id)}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          {/* Central Donut Counter */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-white tracking-tight">
              {computedTotal}
            </span>
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Enrolled
            </span>
          </div>
        </div>
      ) : (
        <div className="w-full min-w-0 h-[260px] flex flex-col justify-center gap-3.5 px-2">
          {data.map((item) => {
            const pct = Math.round((item.enrolled / item.capacity) * 100);
            const share = computedTotal > 0 ? Math.round((item.enrolled / computedTotal) * 100) : 0;

            return (
              <div
                key={item.id}
                className="space-y-1.5 group cursor-pointer"
                onClick={() => onSelectPlan?.(item.id)}
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-mono text-slate-200 truncate group-hover:text-white font-medium">
                      {item.shortName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono shrink-0">
                    <span className="text-white font-bold">{item.enrolled}</span>
                    <span className="text-slate-500">/ {item.capacity}</span>
                    <span className="text-slate-400 text-[10px]">({share}%)</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 rounded-full bg-slate-950 border border-slate-800/80 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(4, pct))}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Legend & Breakdown Grid */}
      <div className="grid grid-cols-2 gap-2 pt-3 mt-1 border-t border-slate-800/60 text-xs font-mono">
        {data.map((item) => {
          const share = computedTotal > 0 ? Math.round((item.enrolled / computedTotal) * 100) : 0;
          return (
            <div
              key={item.id}
              onClick={() => onSelectPlan?.(item.id)}
              className="flex items-center justify-between gap-1 p-1.5 rounded-lg bg-slate-950/40 border border-slate-800/40 hover:border-slate-700/60 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-1.5 truncate">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-slate-300 truncate text-[11px]">
                  {item.shortName}
                </span>
              </div>
              <span className="font-bold text-white shrink-0 text-[11px]">
                {item.enrolled} <span className="text-slate-500 text-[10px]">({share}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PlanDistributionChart;
