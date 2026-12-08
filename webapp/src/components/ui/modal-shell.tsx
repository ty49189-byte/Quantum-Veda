"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";

export interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  showCloseButton?: boolean;
  closeOnClickOutside?: boolean;
  cornerAccents?: boolean;
  gridBackground?: boolean;
  className?: string;
  ariaLabel?: string;
  zIndex?: number;
}

export function ModalShell({
  isOpen,
  onClose,
  children,
  maxWidthClass = "max-w-lg",
  showCloseButton = true,
  closeOnClickOutside = true,
  cornerAccents = true,
  gridBackground = true,
  className = "",
  ariaLabel = "Dialog Window",
  zIndex = 2147483647,
}: ModalShellProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle ESC key dismiss
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Lock body scroll when open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          data-lenis-prevent
          style={{ zIndex }}
          className="fixed inset-0 h-[100dvh] w-screen flex items-center justify-center p-3 sm:p-6 pointer-events-auto overscroll-none touch-none"
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
        >
          {/* Backdrop */}
          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/85 backdrop-blur-md"
            onClick={closeOnClickOutside ? onClose : undefined}
          />

          {/* Modal Container */}
          <motion.div
            data-lenis-prevent
            initial={{ scale: 0.95, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 16 }}
            transition={{ type: "spring", stiffness: 350, damping: 30 }}
            className={`relative w-full ${maxWidthClass} max-h-[90dvh] bg-black border border-white/20 overflow-hidden flex flex-col rounded-none ${className}`}
          >
            {/* 20px technical background grid */}
            {gridBackground && (
              <div
                className="absolute inset-0 pointer-events-none opacity-20"
                style={{
                  backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px),
                                    linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)`,
                  backgroundSize: "20px 20px",
                }}
              />
            )}

            {/* Corner accents */}
            {cornerAccents && (
              <>
                <div className="absolute top-0 left-0 w-3 h-3 sm:w-4 sm:h-4 border-t border-l border-[var(--color-plasma-orange)] z-30 pointer-events-none" />
                <div className="absolute top-0 right-0 w-3 h-3 sm:w-4 sm:h-4 border-t border-r border-[var(--color-plasma-orange)] z-30 pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-3 h-3 sm:w-4 sm:h-4 border-b border-l border-[var(--color-plasma-orange)] z-30 pointer-events-none" />
                <div className="absolute bottom-0 right-0 w-3 h-3 sm:w-4 sm:h-4 border-b border-r border-[var(--color-plasma-orange)] z-30 pointer-events-none" />
              </>
            )}

            {/* Optional Close Button */}
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="absolute top-3 right-3 sm:top-4 sm:right-4 text-white hover:text-[var(--color-plasma-orange)] transition-colors z-[130] p-1.5 bg-black/80 backdrop-blur border border-transparent hover:border-white/20 cursor-pointer"
                aria-label="Close dialog"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="square"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}

            {/* Modal Body */}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
