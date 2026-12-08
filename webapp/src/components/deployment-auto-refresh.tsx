"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function isChunkLoadError(target: unknown): boolean {
  if (!target) return false;
  let text = "";
  if (typeof target === "string") {
    text = target;
  } else if (typeof target === "object") {
    const err = target as Record<string, unknown>;
    text = `${err.name || ""} ${err.message || ""} ${String(err)}`;
  }
  return (
    text.includes("ChunkLoadError") ||
    text.includes("Loading chunk") ||
    text.includes("Failed to fetch dynamically imported module")
  );
}

export function DeploymentAutoRefresh() {
  const pathname = usePathname();
  const currentBuildIdRef = useRef<string | null>(
    process.env.NEXT_PUBLIC_APP_BUILD_ID || null
  );
  const isCheckingRef = useRef(false);
  const isReloadingRef = useRef(false);
  const isFirstRender = useRef(true);

  const checkVersion = async () => {
    if (isCheckingRef.current || isReloadingRef.current) return;
    isCheckingRef.current = true;

    try {
      const res = await fetch("/version.json?t=" + Date.now(), {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
      });

      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.buildId) return;

      if (!currentBuildIdRef.current) {
        currentBuildIdRef.current = data.buildId;
        return;
      }

      if (data.buildId !== currentBuildIdRef.current) {
        // Prevent infinite reload loops
        try {
          const lastReloaded = sessionStorage.getItem(
            "qv_last_reloaded_build_id"
          );
          if (lastReloaded === data.buildId) {
            return;
          }
        } catch {
          // Ignore sessionStorage errors
        }

        isReloadingRef.current = true;

        const triggerReload = () => {
          try {
            sessionStorage.setItem("qv_last_reloaded_build_id", data.buildId);
          } catch {
            // Ignore sessionStorage errors
          }
          window.location.reload();
        };

        const activeEl = document.activeElement;
        const isTyping =
          activeEl &&
          (activeEl.tagName === "INPUT" ||
            activeEl.tagName === "TEXTAREA" ||
            (activeEl as HTMLElement).isContentEditable);

        if (isTyping && activeEl) {
          const onBlur = () => {
            activeEl.removeEventListener("blur", onBlur);
            triggerReload();
          };
          activeEl.addEventListener("blur", onBlur, { once: true });
        } else {
          triggerReload();
        }
      }
    } catch {
      // Silently catch fetch or JSON parsing errors
    } finally {
      isCheckingRef.current = false;
    }
  };

  // Mount listeners: visibility, focus, error, unhandledrejection, and 20s interval
  useEffect(() => {
    // If localBuildId is absent, fetch once to set it
    if (!currentBuildIdRef.current) {
      checkVersion();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkVersion();
      }
    };

    const handleFocus = () => {
      checkVersion();
    };

    const handleError = (event: ErrorEvent) => {
      if (isChunkLoadError(event.message) || isChunkLoadError(event.error)) {
        checkVersion();
      }
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (isChunkLoadError(event.reason)) {
        checkVersion();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    const intervalId = setInterval(() => {
      checkVersion();
    }, 20000);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
      clearInterval(intervalId);
    };
  }, []);

  // Pathname changes
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    checkVersion();
  }, [pathname]);

  return null;
}

export default DeploymentAutoRefresh;
