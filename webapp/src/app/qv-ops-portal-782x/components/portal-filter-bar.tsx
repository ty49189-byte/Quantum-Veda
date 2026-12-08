"use client";

import React from "react";
import type { PortalTab } from "../hooks/use-ops-events";
import { FilterRail, FilterItem } from "@/components/ui/filter-rail";

export interface PortalFilterBarProps {
  activeTab: PortalTab;
  onTabChange: (tab: PortalTab) => void;
  searchFilter: string;
  onSearchChange: (val: string) => void;
  counts: {
    all: number;
    upcoming: number;
    concluded: number;
    drafts: number;
  };
}

export function PortalFilterBar({
  activeTab,
  onTabChange,
  searchFilter,
  onSearchChange,
  counts,
}: PortalFilterBarProps) {
  const items: FilterItem[] = [
    { id: "ALL", label: "ALL", count: counts.all },
    { id: "UPCOMING", label: "UPCOMING", count: counts.upcoming },
    { id: "CONCLUDED", label: "CONCLUDED", count: counts.concluded },
    { id: "DRAFTS", label: "DRAFTS", count: counts.drafts },
  ];

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4 font-mono">
      {/* Tabs using canonical FilterRail */}
      <div className="w-full md:w-auto">
        <FilterRail
          items={items}
          activeId={activeTab}
          onSelect={(id) => onTabChange(id as PortalTab)}
          variant="cyber"
        />
      </div>

      {/* Search Box */}
      <div className="w-full md:w-72 shrink-0">
        <input
          type="text"
          value={searchFilter}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="SEARCH BY TITLE, ID, SPEAKER..."
          className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
        />
      </div>
    </div>
  );
}
