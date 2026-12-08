"use client";

import { useEffect } from "react";

/**
 * Client-side cleanup hook/component for isolating the Quantum Veda Control Matrix.
 * Intercepts, hides, and purges any Darpan chat widget, floating buttons, iframes,
 * and resets root layout constraints to ensure a full-screen admin console.
 */
export function AdminCleanup() {
  useEffect(() => {
    // 1. Reset root <main> constraints for full-screen edge-to-edge admin view
    const mainEl = document.querySelector("main");
    if (mainEl) {
      mainEl.style.maxWidth = "100%";
      mainEl.style.padding = "0";
      mainEl.style.margin = "0";
      mainEl.style.width = "100%";
    }

    const purgeDarpanArtifacts = () => {
      // Remove any Darpan or chatbot script elements
      const scripts = document.querySelectorAll(
        'script[src*="darpan"], script[src*="quzar"], script[data-bot-id]'
      );
      scripts.forEach((s) => {
        try {
          s.remove();
        } catch (_) {}
      });

      // Remove / hide widget containers, trigger buttons, and iframes
      const selectors = [
        "#darpan-widget",
        "#darpan-widget-container",
        "#darpan-chat-button",
        '[id*="darpan" i]',
        '[class*="darpan" i]',
        'iframe[src*="darpan" i]',
        'iframe[title*="chat" i]',
        'div[id*="darpan" i]',
        'div[class*="darpan" i]',
        'button[id*="darpan" i]',
        'button[class*="darpan" i]',
      ];

      selectors.forEach((sel) => {
        try {
          const elements = document.querySelectorAll(sel);
          elements.forEach((el) => {
            const htmlEl = el as HTMLElement;
            htmlEl.style.setProperty("display", "none", "important");
            htmlEl.style.setProperty("visibility", "hidden", "important");
            htmlEl.style.setProperty("opacity", "0", "important");
            htmlEl.style.setProperty("pointer-events", "none", "important");
            try {
              htmlEl.remove();
            } catch (_) {}
          });
        } catch (_) {}
      });

      // Clear window global handlers
      if (typeof window !== "undefined") {
        try {
          const win = window as unknown as Record<string, unknown>;
          if (win.darpan) delete win.darpan;
          if (win.Darpan) delete win.Darpan;
          if (win.__darpan) delete win.__darpan;
        } catch (_) {}
      }
    };

    // Execute immediately on mount
    purgeDarpanArtifacts();

    // Continually observe DOM additions to catch delayed afterInteractive script execution
    const observer = new MutationObserver(() => {
      purgeDarpanArtifacts();
    });

    try {
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });
    } catch (_) {}

    // Polling interval safeguard for the initial load phase
    const intervalId = setInterval(purgeDarpanArtifacts, 250);
    const timeoutId = setTimeout(() => {
      clearInterval(intervalId);
    }, 6000);

    return () => {
      observer.disconnect();
      clearInterval(intervalId);
      clearTimeout(timeoutId);
    };
  }, []);

  return null;
}
