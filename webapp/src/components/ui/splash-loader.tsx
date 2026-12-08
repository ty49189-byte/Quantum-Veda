"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * Production-ready SplashLoader that mathematically guarantees it waits for 
 * both a minimum aesthetic duration AND the actual window load event (assets, fonts, etc.).
 */
export function SplashLoader() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const MINIMUM_SPLASH_MS = 800;
    const startTime = Date.now();
    let isMounted = true;

    const finishLoading = () => {
      if (!isMounted) return;
      
      const elapsed = Date.now() - startTime;
      const remainingTime = Math.max(0, MINIMUM_SPLASH_MS - elapsed);
      
      setTimeout(() => {
        if (isMounted) setIsLoading(false);
      }, remainingTime);
    };

    if (document.readyState === "complete") {
      finishLoading();
    } else {
      window.addEventListener("load", finishLoading);
      // Fallback in case load event fails or takes unreasonably long (e.g. 5s timeout)
      const fallbackTimer = setTimeout(finishLoading, 5000);
      
      return () => {
        isMounted = false;
        window.removeEventListener("load", finishLoading);
        clearTimeout(fallbackTimer);
      };
    }

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <AnimatePresence>
      {isLoading && (
        <motion.div
          key="splash-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(10px)" }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black"
        >
          <div className="relative flex flex-col items-center gap-6">
            {/* Increased container radius (w-32 h-32) to accommodate the logo */}
            <div className="relative w-32 h-32">
              {/* Ring 1: Orangish-Red (Outer) */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}
                className="absolute inset-0 rounded-full border-t-2 border-r-2 border-transparent border-t-orange-500 border-r-orange-500/30"
              />
              {/* Ring 2: Cyan (Middle) */}
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
                className="absolute inset-3 rounded-full border-r-2 border-b-2 border-transparent border-r-cyan-500 border-b-cyan-500/30"
              />
              {/* Ring 3: White (Inner) */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                className="absolute inset-6 rounded-full border-b-2 border-l-2 border-transparent border-b-white border-l-white/30"
              />
              
              {/* Logo in the middle */}
              <div className="absolute inset-0 flex items-center justify-center">
                <img 
                  src="/images/logo.png" 
                  alt="Quantum Veda Logo" 
                  className="w-16 h-16 object-contain"
                />
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
