"use client";

import React from "react";
import type { DashboardTab } from "../hooks/use-dashboard-data";
import { FilterRail, FilterItem } from "@/components/ui/filter-rail";

export interface DashboardTabBarProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  availableCount: number;
  registeredCount: number;
  historyCount: number;
}

export function DashboardTabBar({
  activeTab,
  onTabChange,
  availableCount,
  registeredCount,
  historyCount,
}: DashboardTabBarProps) {
  const items: FilterItem[] = [
    { id: "available", label: "Available Events", count: availableCount },
    { id: "registered", label: "My Registrations", count: registeredCount },
    { id: "history", label: "Payment History", count: historyCount },
  ];

  return (
    <div className="border-b border-white/10 font-mono">
      <FilterRail
        items={items}
        activeId={activeTab}
        onSelect={(id) => onTabChange(id as DashboardTab)}
        variant="underline"
      />
    </div>
  );
}
