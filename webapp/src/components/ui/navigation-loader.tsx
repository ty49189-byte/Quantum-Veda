"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  Suspense,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { forceResetScrollLock } from "@/hooks/use-scroll-lock";

interface NavigationContextType {
  isNavigating: boolean;
  targetPath: string | null;
  startNavigation: (href: string) => void;
  stopNavigation: () => void;
}

const NavigationContext = createContext<NavigationContextType>({
  isNavigating: false,
  targetPath: null,
  startNavigation: () => {},
  stopNavigation: () => {},
});

export const useNavigationState = () => useContext(NavigationContext);

/**
 * Global Navigation Provider & Between-State Controller.
 * Guarantees zero-latency visual feedback (0ms) upon clicking any route link.
 */
function SearchParamsListener({ onStop }: { onStop: () => void }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    onStop();
  }, [searchParams, onStop]);
  return null;
}

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [isNavigating, setIsNavigating] = useState(false);
  const [targetPath, setTargetPath] = useState<string | null>(null);
  const pathname = usePathname();

  const startNavigation = useCallback((href: string) => {
    if (!href) return;
    // Strip query parameters and hash anchors, normalize trailing slashes
    const cleanDestination = href.split("?")[0].split("#")[0].replace(/\/$/, "") || "/";
    const currentClean = window.location.pathname.replace(/\/$/, "") || "/";
    if (cleanDestination && cleanDestination !== currentClean) {
      setTargetPath(href);
      setIsNavigating(true);
    }
  }, []);

  const stopNavigation = useCallback(() => {
    setIsNavigating(false);
    setTargetPath(null);
  }, []);

  // Instantly dismiss loader and release any leftover scroll locks when route arrives
  useEffect(() => {
    setIsNavigating(false);
    setTargetPath(null);
    forceResetScrollLock();
  }, [pathname]);

  // Safety failsafe: never allow between-state loader to hang indefinitely
  useEffect(() => {
    if (!isNavigating) return;
    const safetyTimer = setTimeout(() => {
      setIsNavigating(false);
      setTargetPath(null);
    }, 2500);
    return () => clearTimeout(safetyTimer);
  }, [isNavigating]);

  return (
    <NavigationContext.Provider
      value={{ isNavigating, targetPath, startNavigation, stopNavigation }}
    >
      <Suspense fallback={null}>
        <SearchParamsListener onStop={stopNavigation} />
      </Suspense>
      {children}
      <BetweenStateOverlay isNavigating={isNavigating} targetPath={targetPath} />
    </NavigationContext.Provider>
  );
}

/**
 * Navigation Progress Bar & Feedback Overlay.
 * Rendered outside of smooth-scroll to prevent transform clipping.
 */
function BetweenStateOverlay({
  isNavigating,
  targetPath,
}: {
  isNavigating: boolean;
  targetPath: string | null;
}) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isNavigating) {
      setProgress(15);
      timer = setTimeout(() => {
        setProgress(65);
      }, 80);
    } else {
      setProgress(100);
      timer = setTimeout(() => {
        setProgress(0);
      }, 250);
    }
    return () => clearTimeout(timer);
  }, [isNavigating]);

  if (!isNavigating && progress === 0) return null;

  const displayTarget = targetPath
    ? targetPath.replace(/^\//, "").split("?")[0].toUpperCase() || "ROOT"
    : "ROUTE";

  return (
    <div
      className="fixed inset-x-0 top-0 z-[999999] pointer-events-none select-none font-mono"
      aria-hidden="true"
    >
      {/* 1. Hardware-accelerated Plasma Orange Top Progress Bar */}
      <div className="h-[2.5px] w-full bg-black/40 backdrop-blur-sm overflow-hidden">
        <div
          className="h-full bg-[var(--color-plasma-orange)] transition-all duration-300 ease-out"
          style={{
            width: `${progress}%`,
            opacity: progress === 100 ? 0 : 1,
          }}
        />
      </div>

      {/* 2. Navigation Status Indicator (Displays instant feedback badge) */}
      {isNavigating && (
        <div className="fixed top-4 right-4 z-[999999] flex items-center gap-2 px-3 py-1.5 bg-black border border-white/20 rounded-none animate-in fade-in slide-in-from-top-2 duration-150">
          <span className="w-2 h-2 rounded-none bg-[var(--color-plasma-orange)]" />
          <span className="text-[10px] uppercase tracking-widest text-[var(--color-plasma-orange)] font-bold">
            Loading {displayTarget}...
          </span>
        </div>
      )}
    </div>
  );
}

// Standalone component wrapper for root layout
export function NavigationLoader() {
  return null; // Functionality rendered via NavigationProvider in layout
}
