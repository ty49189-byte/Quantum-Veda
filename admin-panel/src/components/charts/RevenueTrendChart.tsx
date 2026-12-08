import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp, BarChart3, Layers } from 'lucide-react';

export interface RevenueTrendPoint {
  period: string;
  revenue: number;
  orders: number;
  freeOrders?: number;
}

export interface RevenueTrendChartProps {
  data?: RevenueTrendPoint[];
  totalRevenue?: number;
  totalOrders?: number;
  className?: string;
}

const DEFAULT_TREND_DATA: RevenueTrendPoint[] = [
  { period: 'May', revenue: 6400, orders: 7, freeOrders: 2 },
  { period: 'Jun', revenue: 11900, orders: 13, freeOrders: 4 },
  { period: 'Jul', revenue: 19800, orders: 21, freeOrders: 6 },
  { period: 'Aug', revenue: 28400, orders: 30, freeOrders: 10 },
  { period: 'Sep', revenue: 39500, orders: 42, freeOrders: 14 },
  { period: 'Oct', revenue: 48650, orders: 52, freeOrders: 18 },
];

const formatINR = (val: number): string => {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
  return `₹${val}`;
};

interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-xl bg-slate-900/95 border border-slate-700/80 p-3 shadow-2xl backdrop-blur-md min-w-[170px] z-50">
      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-1.5 mb-2">
        Cohort Month: <span className="text-white font-bold">{label}</span>
      </div>
      <div className="space-y-1.5">
        {payload.map((item, index) => {
          const isRev = item.dataKey === 'revenue';
          const isOrd = item.dataKey === 'orders';
          const numVal = Number(item.value) || 0;

          return (
            <div key={index} className="flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: item.color || (isRev ? '#06b6d4' : '#a855f7') }}
                />
                {isRev ? 'Revenue' : isOrd ? 'Transactions' : item.name || 'Value'}:
              </span>
              <span className="font-mono font-bold text-white">
                {isRev ? `₹${numVal.toLocaleString('en-IN')}` : `${numVal} orders`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const RevenueTrendChart: React.FC<RevenueTrendChartProps> = ({
  data = DEFAULT_TREND_DATA,
  totalRevenue,
  totalOrders,
  className = '',
}) => {
  const [viewMode, setViewMode] = useState<'combined' | 'revenue' | 'orders'>('combined');

  const computedTotalRevenue =
    totalRevenue !== undefined
      ? totalRevenue
      : data[data.length - 1]?.revenue ?? 48650;

  const computedTotalOrders =
    totalOrders !== undefined
      ? totalOrders
      : data[data.length - 1]?.orders ?? 52;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-slate-900/70 border border-slate-800/90 p-4 sm:p-5 backdrop-blur-xl transition-all duration-300 hover:border-slate-700/90 flex flex-col justify-between ${className}`}
    >
      {/* Top subtle glow line */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-cyan-500/40 via-blue-500/30 to-purple-500/40" />

      {/* Header with Title and Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold font-mono tracking-tight text-white uppercase">
              Revenue & Purchase Velocity
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Cumulative financial velocity & confirmed transactions across cohorts
          </p>
        </div>

        {/* View Mode Pill Switcher */}
        <div className="flex items-center gap-1 bg-slate-950/80 border border-slate-800/80 p-1 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('combined')}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-all ${
              viewMode === 'combined'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <span className="flex items-center gap-1">
              <Layers className="w-3 h-3" />
              Dual
            </span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('revenue')}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-all ${
              viewMode === 'revenue'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <span className="flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              INR
            </span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('orders')}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-all ${
              viewMode === 'orders'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <span className="flex items-center gap-1">
              <BarChart3 className="w-3 h-3" />
              Orders
            </span>
          </button>
        </div>
      </div>

      {/* Summary KPI stats banner */}
      <div className="grid grid-cols-2 gap-2 mb-3 px-3 py-2 rounded-xl bg-slate-950/50 border border-slate-800/60 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(6,182,212,0.8)]" />
          <span className="text-slate-400">Gross Total:</span>
          <span className="text-cyan-300 font-bold">
            ₹{computedTotalRevenue.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="flex items-center gap-2 justify-end">
          <span className="w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_6px_rgba(168,85,247,0.8)]" />
          <span className="text-slate-400">Transactions:</span>
          <span className="text-purple-300 font-bold">
            {computedTotalOrders} orders
          </span>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="w-full min-w-0 h-[260px]">
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart
            data={data}
            margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
          >
            <defs>
              <linearGradient id="qvRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="qvOrdersGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#a855f7" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#a855f7" stopOpacity={0.2} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#1e293b"
              vertical={false}
            />

            <XAxis
              dataKey="period"
              stroke="#64748b"
              fontSize={11}
              fontFamily="monospace"
              tickLine={false}
              axisLine={{ stroke: '#334155' }}
            />

            {(viewMode === 'combined' || viewMode === 'revenue') && (
              <YAxis
                yAxisId="left"
                stroke="#06b6d4"
                fontSize={10}
                fontFamily="monospace"
                tickLine={false}
                axisLine={{ stroke: '#1e293b' }}
                tickFormatter={(val) => formatINR(val)}
              />
            )}

            {(viewMode === 'combined' || viewMode === 'orders') && (
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="#a855f7"
                fontSize={10}
                fontFamily="monospace"
                tickLine={false}
                axisLine={{ stroke: '#1e293b' }}
                tickFormatter={(val) => `${val}`}
              />
            )}

            <Tooltip content={<CustomTooltip />} />

            {/* Orders Bar (rendered first so area overlay is sleek) */}
            {(viewMode === 'combined' || viewMode === 'orders') && (
              <Bar
                yAxisId={viewMode === 'orders' ? 'right' : 'right'}
                dataKey="orders"
                name="Transactions"
                fill="url(#qvOrdersGrad)"
                radius={[4, 4, 0, 0]}
                barSize={viewMode === 'orders' ? 24 : 14}
              />
            )}

            {/* Revenue Area */}
            {(viewMode === 'combined' || viewMode === 'revenue') && (
              <Area
                yAxisId={viewMode === 'revenue' ? 'left' : 'left'}
                type="monotone"
                dataKey="revenue"
                name="Revenue (INR)"
                stroke="#22d3ee"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#qvRevenueGrad)"
                dot={{ r: 3, fill: '#06b6d4', stroke: '#083344', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#22d3ee', stroke: '#ffffff', strokeWidth: 2 }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Chart Footer Legend */}
      <div className="flex items-center justify-between pt-3 mt-1 border-t border-slate-800/60 text-[11px] font-mono text-slate-400">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 rounded-full bg-cyan-400" />
            Revenue Velocity (INR)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded bg-purple-500" />
            Confirmed Orders
          </span>
        </div>
        <span className="hidden sm:inline-block text-slate-500">
          Sync: Real-time Ledger
        </span>
      </div>
    </div>
  );
};

export default RevenueTrendChart;
