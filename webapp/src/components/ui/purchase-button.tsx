"use client";

import React from "react";
import Link from "next/link";
import { PurchaseStatus } from "@/lib/purchase-status";

export type PurchaseVariant = "primary" | "outline" | "minimal";
export type PurchaseSize = "sm" | "md" | "lg";

export function WhatsAppIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      className={`${className} fill-current shrink-0`}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.97.58 3.84 1.63 5.44L2.07 22l4.82-1.63a9.88 9.88 0 0 0 5.15 1.45c5.46 0 9.91-4.45 9.91-9.91 0-5.46-4.45-9.91-9.91-9.91zm0 18.06c-1.64 0-3.18-.46-4.52-1.28l-.32-.2-3.13 1.06 1.07-3.05-.21-.34a7.99 7.99 0 0 1-1.24-4.34c0-4.46 3.63-8.09 8.09-8.09s8.09 3.63 8.09 8.09-3.63 8.09-8.09 8.09z" />
    </svg>
  );
}

export interface PurchaseButtonProps {
  status: PurchaseStatus;
  onAction: (e: React.MouseEvent) => void;
  onRetry?: (e: React.MouseEvent) => void;
  variant?: PurchaseVariant;
  size?: PurchaseSize;
  label?: string;
  processingLabel?: string;
  registeredLabel?: string;
  registeredHref?: string;
  errorMessage?: string | null;
  priceLabel?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  fullWidth?: boolean;
  showWhatsAppIcon?: boolean;
}

export function PurchaseButton({
  status,
  onAction,
  onRetry,
  variant = "primary",
  size = "md",
  label = "[ REGISTER VIA WHATSAPP ]",
  processingLabel = "[ CONNECTING TO WHATSAPP... ]",
  registeredLabel = "[ REGISTERED • VIEW PASS → ]",
  registeredHref = "/dashboard?tab=registered",
  errorMessage,
  priceLabel,
  disabled = false,
  className = "",
  id,
  fullWidth = false,
  showWhatsAppIcon = true,
}: PurchaseButtonProps) {
  const isProcessing = status === "processing";
  const isFailed = status === "failed";
  const isRegistered = status === "registered";
  const isSoldOut = status === "sold-out";
  const isConcluded = status === "concluded";

  const isButtonDisabled = disabled || isProcessing || isSoldOut;

  // Determine whether to display the WhatsApp glyph
  const displayWhatsApp =
    showWhatsAppIcon &&
    !isProcessing &&
    !isSoldOut &&
    !isConcluded &&
    !isRegistered &&
    (label.toUpperCase().includes("WHATSAPP") || !label.toUpperCase().includes("NOTICE"));

  // Size typography and padding classes
  const sizeClasses = {
    sm: "px-3 py-1.5 text-[10px]",
    md: "px-6 py-3 text-xs",
    lg: "px-8 py-3.5 text-xs sm:text-sm",
  }[size];

  // Base typography and 0px-radius layout
  const baseClasses = `font-mono uppercase tracking-widest transition-all duration-300 rounded-none inline-flex items-center justify-center select-none text-center ${
    fullWidth ? "w-full" : ""
  }`;

  // If already registered and a dashboard destination is provided, render as navigable Link
  if (isRegistered && registeredHref) {
    if (variant === "minimal") {
      return (
        <Link
          href={registeredHref}
          id={id}
          className={`text-[10px] text-emerald-400 hover:text-emerald-300 font-bold uppercase tracking-widest underline underline-offset-4 flex items-center gap-1.5 transition-colors font-mono ${className}`}
        >
          <span>{registeredLabel}</span>
        </Link>
      );
    }

    if (variant === "outline") {
      return (
        <Link
          href={registeredHref}
          id={id}
          className={`${baseClasses} ${sizeClasses} bg-emerald-500/10 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500/20 ${className}`}
        >
          <span>{registeredLabel}</span>
        </Link>
      );
    }

    // Default primary registered
    return (
      <Link
        href={registeredHref}
        id={id}
        className={`${baseClasses} ${sizeClasses} bg-emerald-500 text-black font-bold border border-emerald-400 hover:bg-emerald-400 ${className}`}
      >
        <span>{registeredLabel}</span>
      </Link>
    );
  }

  // Minimal / Text Link Variant (used in compact signal cards)
  if (variant === "minimal") {
    if (isFailed) {
      return (
        <div className="flex flex-col items-start gap-1">
          <button
            type="button"
            id={id}
            onClick={onRetry || onAction}
            aria-live="polite"
            className={`text-[10px] text-red-400 hover:text-red-300 font-bold uppercase tracking-widest underline underline-offset-4 flex items-center gap-1.5 cursor-pointer font-mono ${className}`}
          >
            <span>Failed • Retry</span>
            <span aria-hidden="true">↻</span>
          </button>
          {errorMessage && (
            <span role="alert" className="text-[9px] text-red-500 font-mono tracking-normal">
              {errorMessage}
            </span>
          )}
        </div>
      );
    }

    return (
      <button
        type="button"
        id={id}
        onClick={onAction}
        disabled={isButtonDisabled}
        aria-busy={isProcessing}
        className={`text-[10px] uppercase tracking-widest underline underline-offset-4 flex items-center gap-1.5 transition-colors font-mono ${
          isProcessing
            ? "text-orange-400 opacity-70 cursor-wait"
            : isSoldOut
            ? "text-gray-500 opacity-50 cursor-not-allowed"
            : isConcluded
            ? "text-gray-400 hover:text-white cursor-pointer"
            : "text-orange-500 hover:text-white cursor-pointer"
        } ${className}`}
      >
        {isProcessing && (
          <span className="w-2.5 h-2.5 border-2 border-orange-500 border-t-transparent animate-spin inline-block mr-1" />
        )}
        {displayWhatsApp && <WhatsAppIcon className="w-3 h-3 text-emerald-400" />}
        <span>
          {isProcessing
            ? processingLabel
            : isConcluded
            ? "View Notice"
            : isSoldOut
            ? "Sold Out"
            : label}
        </span>
      </button>
    );
  }

  // Failed State for Primary & Outline: Responsive visual feedback + 1-click retry
  if (isFailed) {
    return (
      <div className={`flex flex-col gap-1.5 ${fullWidth ? "w-full" : "inline-flex"}`}>
        <button
          type="button"
          id={id}
          onClick={onRetry || onAction}
          aria-live="polite"
          className={`${baseClasses} ${sizeClasses} bg-red-950/40 text-red-300 border border-red-500/80 hover:bg-red-900/50 hover:border-red-400 cursor-pointer group ${className}`}
        >
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-red-500 inline-block" />
            <span>Failed • Click to Retry</span>
            <span className="transition-transform group-hover:rotate-180 duration-500" aria-hidden="true">
              ↻
            </span>
          </span>
        </button>
        {errorMessage && (
          <p role="alert" className="text-[10px] text-red-400 font-mono tracking-tight text-center px-1">
            {errorMessage}
          </p>
        )}
      </div>
    );
  }

  // Outline Variant (used in dashboard grids and technical boxes)
  if (variant === "outline") {
    return (
      <button
        type="button"
        id={id}
        onClick={onAction}
        disabled={isButtonDisabled}
        aria-busy={isProcessing}
        className={`${baseClasses} ${sizeClasses} relative overflow-hidden group/btn border ${
          isProcessing
            ? "border-orange-500/50 text-orange-400 bg-orange-950/10 cursor-wait"
            : isSoldOut
            ? "border-white/10 text-gray-500 bg-transparent cursor-not-allowed opacity-50"
            : "border-white/20 hover:border-emerald-500 text-white hover:text-emerald-400 bg-transparent cursor-pointer"
        } ${className}`}
      >
        <span className="relative z-10 flex items-center justify-center gap-2">
          {isProcessing && (
            <span className="w-3 h-3 border-2 border-orange-500 border-t-transparent animate-spin inline-block" />
          )}
          {displayWhatsApp && <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-400" />}
          <span>
            {isProcessing
              ? processingLabel
              : isConcluded
              ? "View Notice"
              : isSoldOut
              ? "Sold Out"
              : label}
          </span>
          {priceLabel && !isProcessing && !isSoldOut && !isConcluded && (
            <span className="text-white/40 text-[10px]">({priceLabel})</span>
          )}
        </span>
        {!isButtonDisabled && (
          <div className="absolute inset-0 bg-emerald-500/10 translate-y-full group-hover/btn:translate-y-0 transition-transform duration-300 pointer-events-none" />
        )}
      </button>
    );
  }

  // Primary Variant (Featured hero, Mission Vikram plan cards, main CTA)
  return (
    <button
      type="button"
      id={id}
      onClick={onAction}
      disabled={isButtonDisabled}
      aria-busy={isProcessing}
      className={`${baseClasses} ${sizeClasses} font-bold border ${
        isProcessing
          ? "bg-orange-500/20 text-orange-300 border-orange-500/50 cursor-wait"
          : isSoldOut
          ? "bg-white/5 text-gray-500 border-white/10 cursor-not-allowed opacity-50"
          : isConcluded
          ? "bg-white/10 text-gray-300 border-white/20 hover:bg-white/20 cursor-pointer"
          : "bg-white text-black border-transparent hover:bg-emerald-500 hover:text-black transition-colors duration-200 cursor-pointer"
      } ${className}`}
    >
      <span className="flex items-center justify-center gap-2">
        {isProcessing && (
          <span className="w-3 h-3 border-2 border-orange-400 border-t-transparent animate-spin inline-block" />
        )}
        {displayWhatsApp && <WhatsAppIcon className="w-4 h-4 text-emerald-600 group-hover:text-black" />}
        <span>
          {isProcessing
            ? processingLabel
            : isConcluded
            ? "View Notice"
            : isSoldOut
            ? "Sold Out"
            : label}
        </span>
        {priceLabel && !isProcessing && !isSoldOut && !isConcluded && (
          <span className="text-black/60 text-[10px]">({priceLabel})</span>
        )}
      </span>
    </button>
  );
}
