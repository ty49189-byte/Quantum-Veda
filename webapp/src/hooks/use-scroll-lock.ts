"use client";

import { useEffect } from "react";
import type Lenis from "lenis";

/**
 * Universal Scroll Lock Manager with Desktop Lenis Integration
 * & Boundary Wheel Isolation.
 *
 * 1. Locks BOTH document.documentElement.style.overflow = 'hidden'
 *    AND document.body.style.overflow = 'hidden'.
 * 2. Pauses Lenis smooth scrolling (lenis.stop()) so the background page
 *    cannot be scrolled virtually or animated by wheel events.
 * 3. Attaches a non-passive capture wheel listener to prevent background
 *    scroll propagation while allowing smooth scrolling inside elements
 *    with [data-lenis-prevent] until hitting scroll boundaries.
 * 4. Reference-counted to safely handle multiple, stacked, or nested modals.
 */

export type LenisInstance = Lenis | {
  stop: () => void;
  start: () => void;
  scrollTo?: (target: HTMLElement | string | number, options?: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    __lenis?: LenisInstance;
  }
}

let activeLockCount = 0;
let originalHtmlOverflow = "";
let originalBodyOverflow = "";
let registeredLenis: LenisInstance | null = null;
let isListenersAttached = false;

export function registerLenis(lenis: LenisInstance | null | undefined) {
  if (!lenis) return;
  registeredLenis = lenis;
  if (typeof window !== "undefined") {
    window.__lenis = lenis;
  }
  // If a modal is already active when Lenis initializes, stop it immediately
  if (activeLockCount > 0 && typeof lenis.stop === "function") {
    lenis.stop();
  }
}

export function unregisterLenis(lenis?: LenisInstance | null) {
  if (!lenis || registeredLenis === lenis) {
    registeredLenis = null;
  }
  if (typeof window !== "undefined" && (!lenis || window.__lenis === lenis)) {
    delete window.__lenis;
  }
}

export function getLenis(): LenisInstance | null {
  if (registeredLenis) return registeredLenis;
  if (typeof window !== "undefined" && window.__lenis) {
    return window.__lenis;
  }
  return null;
}

function handleBoundaryWheel(e: WheelEvent) {
  const target = e.target as HTMLElement | null;
  if (!target) {
    if (e.cancelable) e.preventDefault();
    return;
  }

  // Check if target is inside an element designated for modal scroll
  const preventContainer = target.closest?.("[data-lenis-prevent]");
  if (!preventContainer) {
    // Wheel occurred over backdrop or background; prevent scrolling
    if (e.cancelable) e.preventDefault();
    return;
  }

  // Locate the actual scrollable element (overflow auto/scroll with scrollHeight > clientHeight)
  let scrollContainer: HTMLElement | null = null;
  let curr: HTMLElement | null = target;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    const style = window.getComputedStyle(curr);
    const overflowY = style.overflowY;
    const isScrollableStyle = overflowY === "auto" || overflowY === "scroll";
    if (isScrollableStyle && curr.scrollHeight > curr.clientHeight) {
      scrollContainer = curr;
      break;
    }
    if (curr === preventContainer) break;
    curr = curr.parentElement;
  }

  // If no child container is scrollable, check if the preventContainer itself is scrollable
  if (!scrollContainer) {
    const style = window.getComputedStyle(preventContainer);
    const overflowY = style.overflowY;
    const isScrollableStyle = overflowY === "auto" || overflowY === "scroll";
    if (isScrollableStyle && preventContainer.scrollHeight > preventContainer.clientHeight) {
      scrollContainer = preventContainer as HTMLElement;
    } else {
      // Content is not scrollable (e.g. small modal, header, or fixed backdrop)
      // Prevent background page scroll
      if (e.cancelable) e.preventDefault();
      return;
    }
  }

  // We have a scrollable container; isolate boundaries to prevent chain scrolling
  const { scrollTop, scrollHeight, clientHeight } = scrollContainer;
  const isAtTop = scrollTop <= 0;
  const isAtBottom = Math.ceil(scrollTop + clientHeight) >= scrollHeight - 1;

  if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
    if ((e.deltaY < 0 && isAtTop) || (e.deltaY > 0 && isAtBottom)) {
      if (e.cancelable) {
        e.preventDefault();
      }
    }
  }
}

function handleBoundaryTouchMove(e: TouchEvent) {
  const target = e.target as HTMLElement | null;
  if (!target) {
    if (e.cancelable) e.preventDefault();
    return;
  }
  const preventContainer = target.closest?.("[data-lenis-prevent]");
  if (!preventContainer) {
    if (e.cancelable) e.preventDefault();
  }
}

function attachBoundaryListeners() {
  if (isListenersAttached || typeof window === "undefined") return;
  window.addEventListener("wheel", handleBoundaryWheel, { passive: false, capture: true });
  window.addEventListener("touchmove", handleBoundaryTouchMove, { passive: false, capture: true });
  isListenersAttached = true;
}

function detachBoundaryListeners() {
  if (!isListenersAttached || typeof window === "undefined") return;
  window.removeEventListener("wheel", handleBoundaryWheel, { capture: true });
  window.removeEventListener("touchmove", handleBoundaryTouchMove, { capture: true });
  isListenersAttached = false;
}

export function lockScroll() {
  if (typeof document === "undefined") return;

  if (activeLockCount === 0) {
    originalHtmlOverflow = document.documentElement.style.overflow;
    originalBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.documentElement.classList.add("no-scrollbar");
    document.body.classList.add("no-scrollbar");

    // Pause Lenis smooth scroll engine
    const lenis = getLenis();
    if (lenis && typeof lenis.stop === "function") {
      lenis.stop();
    }

    // Attach non-passive boundary isolation
    attachBoundaryListeners();
  }
  activeLockCount += 1;
}

export function unlockScroll() {
  if (typeof document === "undefined") return;

  activeLockCount = Math.max(0, activeLockCount - 1);
  if (activeLockCount === 0) {
    document.documentElement.style.overflow = originalHtmlOverflow;
    document.body.style.overflow = originalBodyOverflow;
    document.documentElement.classList.remove("no-scrollbar");
    document.body.classList.remove("no-scrollbar");

    // Detach non-passive boundary isolation
    detachBoundaryListeners();

    // Resume Lenis smooth scroll engine
    const lenis = getLenis();
    if (lenis && typeof lenis.start === "function") {
      lenis.start();
    }
  }
}

export function forceResetScrollLock() {
  if (typeof document === "undefined") return;
  activeLockCount = 0;
  document.documentElement.style.overflow = originalHtmlOverflow;
  document.body.style.overflow = originalBodyOverflow;
  document.documentElement.classList.remove("no-scrollbar");
  document.body.classList.remove("no-scrollbar");

  detachBoundaryListeners();

  const lenis = getLenis();
  if (lenis && typeof lenis.start === "function") {
    lenis.start();
  }
}

export function useScrollLock(isLocked: boolean = true) {
  useEffect(() => {
    if (!isLocked) return;

    lockScroll();
    return () => {
      unlockScroll();
    };
  }, [isLocked]);
}

