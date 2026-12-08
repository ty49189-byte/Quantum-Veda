"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { TransitionLink } from "@/components/ui/transition-link";
import { useConsent } from "@/lib/consent";

export function ConsentBanner() {
  const pathname = usePathname();
  const { isHydrated, hasDecided, acceptAll, acceptEssentialOnly, openModal } =
    useConsent();

  // Suppress cookie banner on secret admin route
  if (pathname?.includes("qv-adm")) {
    return null;
  }

  // If not hydrated or user has already recorded preferences, do not render banner
  if (!isHydrated || hasDecided) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.aside
        role="region"
        aria-label="Cookie consent banner"
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="fixed bottom-0 inset-x-0 z-[2147483646] bg-black/95 border-t border-white/10 p-4 sm:p-5 pr-20 sm:pr-24 lg:pr-28 backdrop-blur-md font-mono pointer-events-auto"
      >
        <div className="max-w-[1600px] mx-auto w-full flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          {/* Disclosure text */}
          <div className="space-y-1 max-w-3xl">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-[var(--color-plasma-orange)] animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--color-plasma-orange)]">
                We value your privacy
              </span>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              We use cookies to enhance your browsing experience, remember your preferences, and analyze website traffic. Read our{" "}
              <TransitionLink
                href="/cookie-policy"
                className="text-white underline underline-offset-4 decoration-orange-500 hover:text-orange-400 transition-colors"
              >
                Cookie Policy
              </TransitionLink>{" "}
              to learn more or customize your choices.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full lg:w-auto">
            <button
              type="button"
              onClick={acceptEssentialOnly}
              className="flex-1 sm:flex-none px-4 py-2 text-xs font-mono uppercase tracking-widest text-gray-400 hover:text-white border border-white/20 hover:border-white/50 transition-colors cursor-pointer text-center rounded-none"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={openModal}
              className="flex-1 sm:flex-none px-4 py-2 text-xs font-mono uppercase tracking-widest text-white border border-white/40 hover:border-[var(--color-plasma-orange)] hover:text-[var(--color-plasma-orange)] transition-colors cursor-pointer text-center rounded-none"
            >
              Customize
            </button>
            <button
              type="button"
              onClick={acceptAll}
              className="flex-1 sm:flex-none px-5 py-2 text-xs font-mono uppercase tracking-widest bg-[var(--color-plasma-orange)] hover:bg-[var(--color-plasma-orange-hover)] text-black font-bold transition-colors cursor-pointer text-center rounded-none"
            >
              Accept All
            </button>
          </div>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
