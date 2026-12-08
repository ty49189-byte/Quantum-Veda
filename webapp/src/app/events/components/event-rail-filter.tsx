"use client";

import React from "react";
import { FilterRail, FilterItem } from "@/components/ui/filter-rail";

export interface EventRailFilterProps {
  activeStatus: string;
  onStatusChange: (status: string) => void;
  counts: {
    all: number;
    upcoming: number;
    past: number;
  };
}

export function EventRailFilter({
  activeStatus,
  onStatusChange,
  counts,
}: EventRailFilterProps) {
  const items: FilterItem[] = [
    { id: "All", label: "All Events", count: counts.all },
    { id: "Upcoming", label: "Upcoming Events", count: counts.upcoming },
    { id: "Past", label: "Past Events", count: counts.past },
  ];

  const activeId = activeStatus === "" ? "All" : activeStatus;

  return (
    <FilterRail
      items={items}
      activeId={activeId}
      onSelect={onStatusChange}
      variant="cyber"
    />
  );
}
