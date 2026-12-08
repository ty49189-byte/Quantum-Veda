"use client";

import React from "react";

export type StatusVariant =
  | "upcoming"
  | "live"
  | "concluded"
  | "published"
  | "draft"
  | "free"
  | "paid"
  | "registered"
  | "unlocked"
  | "neutral";

export interface StatusBadgeProps {
  status: string;
  variant?: StatusVariant;
  pulse?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const variantStyles: Record<StatusVariant, { badge: string; dot?: string }> = {
  upcoming: {
    badge: "border-orange-500/40 bg-orange-500/10 text-orange-400",
    dot: "bg-orange-500",
  },
  live: {
    badge: "border-emerald-500/50 bg-emerald-500/15 text-emerald-300",
    dot: "bg-emerald-400",
  },
  concluded: {
    badge: "border-gray-700 bg-gray-900/40 text-gray-400",
    dot: "bg-gray-500",
  },
  published: {
    badge: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
    dot: "bg-emerald-500",
  },
  draft: {
    badge: "border-amber-500/40 bg-amber-500/10 text-amber-400",
    dot: "bg-amber-500",
  },
  free: {
    badge: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
    dot: "bg-cyan-400",
  },
  paid: {
    badge: "border-orange-500/40 bg-orange-500/10 text-orange-400",
  },
  registered: {
    badge: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
    dot: "bg-emerald-400",
  },
  unlocked: {
    badge: "border-purple-500/40 bg-purple-500/10 text-purple-300",
    dot: "bg-purple-400",
  },
  neutral: {
    badge: "border-white/10 bg-white/5 text-gray-400",
  },
};

const sizeStyles = {
  sm: "text-[9px] px-2 py-0.5 tracking-wider",
  md: "text-[10px] sm:text-xs px-2.5 py-1 tracking-widest",
  lg: "text-xs px-3.5 py-1.5 tracking-widest",
};

export function StatusBadge({
  status,
  variant,
  pulse = false,
  className = "",
  size = "md",
}: StatusBadgeProps) {
  // Infer variant if not explicitly passed
  const resolvedVariant: StatusVariant =
    variant ||
    (() => {
      const lower = status.toLowerCase();
      if (lower.includes("live")) return "live";
      if (lower.includes("upcoming")) return "upcoming";
      if (lower.includes("concluded") || lower.includes("past")) return "concluded";
      if (lower.includes("published")) return "published";
      if (lower.includes("draft")) return "draft";
      if (lower.includes("free")) return "free";
      if (lower.includes("unlocked")) return "unlocked";
      if (lower.includes("registered")) return "registered";
      return "neutral";
    })();

  const currentConfig = variantStyles[resolvedVariant] || variantStyles.neutral;
  const isPulsing = false;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono uppercase font-bold border rounded-none shrink-0 ${currentConfig.badge} ${sizeStyles[size]} ${className}`}
    >
      {currentConfig.dot && (
        <span className="relative flex h-1.5 w-1.5 shrink-0">
          {isPulsing && (
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${currentConfig.dot}`}
            />
          )}
          <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${currentConfig.dot}`} />
        </span>
      )}
      <span>{status}</span>
    </span>
  );
}
