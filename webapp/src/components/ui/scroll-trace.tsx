"use client";

import React from "react";

type ScrollTraceProps = {
  children: React.ReactNode;
};

export function ScrollTrace({ children }: ScrollTraceProps) {
  // The user requested to remove the localized multiple progress bars
  // This component now acts as a pass-through, while a GlobalScrollProgress handles it centrally.
  return <div className="relative md:pl-4">{children}</div>;
}
