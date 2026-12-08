"use client";

import React from "react";

export interface FilterItem {
  id: string;
  label: string;
  count?: number | string;
}

export interface FilterRailProps {
  items: FilterItem[];
  activeId: string;
  onSelect: (id: string) => void;
  variant?: "plasma" | "filled" | "cyber" | "underline";
  className?: string;
  size?: "sm" | "md";
}

/**
 * FilterRail: Canonical responsive filter / category selector component.
 * - On desktop: Renders in a clean horizontal row.
 * - On mobile: Limits layout to at most two rows (upper/lower split equally, or upper +1 if odd),
 *   contained in a smooth horizontal scroll container so users can swipe through all choices
 *   without vertical screen clutter.
 */
export function FilterRail({
  items,
  activeId,
  onSelect,
  variant = "plasma",
  className = "",
  size = "md",
}: FilterRailProps) {
  // Mobile partitioning: split into at most two rows (upper & lower)
  const shouldSplitMobile = items.length > 2;
  const upperCount = shouldSplitMobile ? Math.ceil(items.length / 2) : items.length;
  const upperItems = items.slice(0, upperCount);
  const lowerItems = shouldSplitMobile ? items.slice(upperCount) : [];

  const getButtonStyles = (isActive: boolean) => {
    const sizeClasses =
      size === "sm"
        ? "px-3 py-1.5 text-[10px]"
        : "px-4 py-2 text-xs";

    switch (variant) {
      case "filled":
        return `${sizeClasses} uppercase tracking-widest font-mono transition-all rounded-none cursor-pointer shrink-0 whitespace-nowrap ${
          isActive
            ? "bg-orange-500 text-black font-bold"
            : "bg-black/50 text-gray-400 hover:text-white border border-white/5 hover:border-white/20"
        }`;
      case "cyber":
        return `${sizeClasses} uppercase tracking-widest font-mono transition-all rounded-none border cursor-pointer shrink-0 whitespace-nowrap flex items-center justify-between ${
          isActive
            ? "bg-white text-black border-white font-bold"
            : "bg-black/60 text-gray-400 border-white/10 hover:text-white hover:border-white/30"
        }`;
      case "underline":
        return `py-3 px-4 sm:px-6 text-xs sm:text-sm uppercase tracking-widest font-mono transition-colors rounded-none flex items-center gap-2 cursor-pointer shrink-0 whitespace-nowrap ${
          isActive
            ? "text-orange-500 border-b-2 border-orange-500 font-bold"
            : "text-gray-500 hover:text-white border-b-2 border-transparent"
        }`;
      case "plasma":
      default:
        return `${sizeClasses} uppercase tracking-widest font-mono transition-all border rounded-none cursor-pointer shrink-0 whitespace-nowrap flex items-center ${
          isActive
            ? "border-orange-500 text-orange-400 bg-orange-500/10 font-bold"
            : "border-white/10 text-gray-400 hover:text-white hover:border-white/25 bg-black/40"
        }`;
    }
  };

  const renderButton = (item: FilterItem) => {
    const isActive = activeId.toLowerCase() === item.id.toLowerCase();
    const btnClasses = getButtonStyles(isActive);

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelect(item.id)}
        className={btnClasses}
      >
        <span>{item.label}</span>

        {item.count !== undefined && (
          <>
            {variant === "cyber" ? (
              <span
                className={`text-[10px] ml-2.5 px-1.5 py-0.5 rounded-none font-bold ${
                  isActive ? "bg-black text-white" : "bg-white/10 text-gray-300"
                }`}
              >
                {item.count}
              </span>
            ) : variant === "plasma" ? (
              <span className="opacity-60 ml-1.5 text-[10px]">
                [{item.count}]
              </span>
            ) : (
              <span className="opacity-60 ml-1.5 text-[10px]">
                ({item.count})
              </span>
            )}
          </>
        )}
      </button>
    );
  };

  return (
    <div className={`w-full overflow-x-auto no-scrollbar scroll-smooth py-1 ${className}`}>
      {/* Mobile view: maximum 2 rows (upper & lower), scrollable horizontally */}
      <div className="flex flex-col gap-2 min-w-max md:hidden">
        <div className="flex flex-row flex-nowrap gap-2 items-center">
          {upperItems.map(renderButton)}
        </div>
        {lowerItems.length > 0 && (
          <div className="flex flex-row flex-nowrap gap-2 items-center">
            {lowerItems.map(renderButton)}
          </div>
        )}
      </div>

      {/* Desktop view: clean single horizontal row (with wrap if desired) */}
      <div className="hidden md:flex md:flex-row md:flex-wrap md:items-center gap-2">
        {items.map(renderButton)}
      </div>
    </div>
  );
}
