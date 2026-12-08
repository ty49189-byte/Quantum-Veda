"use client";

import * as React from "react";
import { useState, useEffect, useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Calendar } from "lucide-react";
import type { LiveEvent } from "./types";

export interface EventAttendanceChartProps {
  events?: LiveEvent[];
  className?: string;
}

const COLORS = {
  plasmaOrange: "#ff5722",
  plasmaOrangeGlow: "#ff7043",
  emerald: "#10b981",
  cyan: "#06b6d4",
  purple: "#a855f7",
  rose: "#f43f5e",
  amber: "#f59e0b",
  sky: "#38bdf8",
};

export function EventAttendanceChart({
  events = [],
  className = "",
}: EventAttendanceChartProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const eventAttendanceData = useMemo(() => {
    if (events && events.length > 0) {
      return events.map((ev) => {
        const registered = ev.registrationCount ?? 0;
        const capacity = ev.capacity ?? (registered > 80 ? 120 : 100);
        const fillRate =
          capacity > 0 ? Math.round((registered / capacity) * 100) : 0;
        const titleStr = ev.title || "Masterclass";
        const shortName =
          titleStr.length > 16 ? titleStr.slice(0, 15) + "…" : titleStr;

        return {
          id: ev.id,
          name: shortName,
          fullName: titleStr,
          category: ev.category || "Masterclass",
          date: ev.date || "Scheduled",
          registered,
          capacity,
          fillRate,
        };
      });
    }

    return [
      {
        id: "ev-1",
        name: "Cubesat Design",
        fullName: "Intro to Cubesat Architecture & EPS",
        category: "Hardware",
        date: "Nov 08",
        registered: 86,
        capacity: 100,
        fillRate: 86,
      },
      {
        id: "ev-2",
        name: "Orbital Mechanics",
        fullName: "Orbital Mechanics & Communication Systems",
        category: "Astrodynamics",
        date: "Nov 15",
        registered: 96,
        capacity: 100,
        fillRate: 96,
      },
      {
        id: "ev-3",
        name: "Ground Station",
        fullName: "Ground Station SDR Decoding Live Lab",
        category: "RF Comms",
        date: "Nov 22",
        registered: 64,
        capacity: 80,
        fillRate: 80,
      },
      {
        id: "ev-4",
        name: "Space Propulsion",
        fullName: "Deep Space Electric Propulsion Systems",
        category: "Propulsion",
        date: "Dec 02",
        registered: 48,
        capacity: 75,
        fillRate: 64,
      },
      {
        id: "ev-5",
        name: "Vedic Astronomy",
        fullName: "Vedic Computational Astronomy & Calendrics",
        category: "Core Track",
        date: "Dec 12",
        registered: 112,
        capacity: 120,
        fillRate: 93,
      },
    ];
  }, [events]);

  return (
    <div
      className={`border border-white/10 bg-zinc-950/70 p-4 transition-all duration-200 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              EVENT ATTENDANCE &amp; CAPACITY FILL RATES
            </h3>
          </div>
          <p className="text-[10px] text-zinc-400 mt-0.5 font-mono">
            Comparative analysis of confirmed student registrations versus maximum room/webinar capacity
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-[var(--color-plasma-orange)] inline-block" />
            <span className="text-zinc-300 text-[11px]">Registered Seats</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-zinc-700 inline-block" />
            <span className="text-zinc-400 text-[11px]">Maximum Capacity</span>
          </div>
        </div>
      </div>

      <div className="w-full h-[280px] mt-4 relative">
        {isMounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={eventAttendanceData}
              margin={{ top: 15, right: 15, left: -10, bottom: 20 }}
            >
              <CartesianGrid
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="name"
                stroke="#71717a"
                fontSize={11}
                tickLine={false}
                interval={0}
                dy={5}
              />
              <YAxis stroke="#71717a" fontSize={10} tickLine={false} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const data = payload[0]?.payload;
                  return (
                    <div className="bg-zinc-950/95 border border-white/20 p-3 shadow-2xl backdrop-blur-md text-xs font-mono min-w-[200px]">
                      <div className="font-bold text-white mb-1 uppercase tracking-wider">
                        {data?.fullName || label}
                      </div>
                      <div className="text-[10px] text-zinc-400 mb-2">
                        {data?.category} • {data?.date}
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-zinc-300">
                          <span>Registered:</span>
                          <span className="font-bold text-[var(--color-plasma-orange)] tabular-nums">
                            {data?.registered} seats
                          </span>
                        </div>
                        <div className="flex justify-between text-zinc-300">
                          <span>Total Capacity:</span>
                          <span className="font-bold text-zinc-400 tabular-nums">
                            {data?.capacity} seats
                          </span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-white/10 font-bold">
                          <span>Fill Rate:</span>
                          <span
                            className={`tabular-nums ${
                              data?.fillRate >= 90
                                ? "text-rose-400"
                                : data?.fillRate >= 70
                                ? "text-[var(--color-plasma-orange)]"
                                : "text-emerald-400"
                            }`}
                          >
                            {data?.fillRate}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="registered"
                name="Registered"
                fill={COLORS.plasmaOrange}
                radius={[2, 2, 0, 0]}
              />
              <Bar
                dataKey="capacity"
                name="Capacity"
                fill="#3f3f46"
                radius={[2, 2, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-zinc-600 font-mono text-xs border border-white/5 bg-black/40">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              INITIALIZING EVENT METRICS ENGINE...
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 mt-4 pt-4 border-t border-white/10">
        {eventAttendanceData.map((ev) => (
          <div
            key={ev.id}
            className="p-2 border border-white/5 bg-white/[0.01] font-mono"
          >
            <div
              className="text-[11px] font-bold text-white truncate"
              title={ev.fullName}
            >
              {ev.name}
            </div>
            <div className="flex items-center justify-between mt-1 text-[10px]">
              <span className="text-zinc-500">
                {ev.registered}/{ev.capacity}
              </span>
              <span
                className={`font-bold ${
                  ev.fillRate >= 90
                    ? "text-rose-400"
                    : ev.fillRate >= 75
                    ? "text-[var(--color-plasma-orange)]"
                    : "text-emerald-400"
                }`}
              >
                {ev.fillRate}% Fill
              </span>
            </div>
            <div className="w-full bg-zinc-800 h-1 mt-1.5 overflow-hidden">
              <div
                className={`h-full ${
                  ev.fillRate >= 90
                    ? "bg-rose-500"
                    : ev.fillRate >= 75
                    ? "bg-[var(--color-plasma-orange)]"
                    : "bg-emerald-500"
                }`}
                style={{ width: `${Math.min(100, ev.fillRate)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default EventAttendanceChart;
