"use client";

import { ReactLenis, useLenis } from "lenis/react";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { registerLenis, unregisterLenis } from "@/hooks/use-scroll-lock";

function SmoothScrollHandler() {
  const lenis = useLenis();
  const pathname = usePathname();

  // Scroll to top immediately when route changes, unless there is a hash
  useEffect(() => {
    if (!lenis) return;
    if (typeof window !== "undefined" && !window.location.hash) {
      lenis.scrollTo(0, { immediate: true });
    }
  }, [pathname, lenis]);

  useEffect(() => {
    if (!lenis) return;

    registerLenis(lenis);

    const scrollToHash = (hash: string) => {
      if (!hash || hash === "#") return;
      const cleanHash = hash.replace(/^#/, "");
      try {
        const targetElement =
          document.getElementById(cleanHash) ||
          document.querySelector(`[name="${cleanHash}"]`) ||
          document.querySelector(hash);

        if (targetElement) {
          lenis.scrollTo(targetElement as HTMLElement, { offset: -90 });
        }
      } catch {
        // Fallback or ignore invalid selector
      }
    };

    // Scroll if URL has a hash on initial page load / direct link sharing
    if (typeof window !== "undefined" && window.location.hash) {
      const timer = setTimeout(() => {
        scrollToHash(window.location.hash);
      }, 350);
      return () => clearTimeout(timer);
    }

    const handleHashChange = () => {
      if (typeof window !== "undefined" && window.location.hash) {
        scrollToHash(window.location.hash);
      }
    };

    // Intercept anchor clicks for centralized smooth scrolling to sections
    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest("a");
      if (!anchor) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref) return;

      let targetHash = "";
      if (rawHref.startsWith("#") && rawHref.length > 1) {
        targetHash = rawHref;
      } else if (rawHref.includes("#")) {
        try {
          const url = new URL(anchor.href, window.location.href);
          if (url.pathname === window.location.pathname && url.hash) {
            targetHash = url.hash;
          }
        } catch {}
      }

      if (targetHash) {
        const cleanHash = targetHash.replace(/^#/, "");
        const targetElement =
          document.getElementById(cleanHash) ||
          document.querySelector(`[name="${cleanHash}"]`) ||
          document.querySelector(targetHash);

        if (targetElement) {
          e.preventDefault();
          if (window.location.hash !== targetHash) {
            window.history.pushState(null, "", targetHash);
          }
          lenis.scrollTo(targetElement as HTMLElement, { offset: -90 });
        }
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    document.addEventListener("click", handleAnchorClick);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      document.removeEventListener("click", handleAnchorClick);
      unregisterLenis(lenis);
    };
  }, [lenis]);

  return null;
}

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.1,
        duration: 1.2,
        smoothWheel: true,
        prevent: (node) => {
          if (!node) return false;
          const el = node instanceof Element ? node : (node as Node).parentElement;
          return Boolean(
            el?.hasAttribute?.("data-lenis-prevent") ||
            el?.closest?.("[data-lenis-prevent]")
          );
        },
      }}
    >
      <SmoothScrollHandler />
      {children}
    </ReactLenis>
  );
}
