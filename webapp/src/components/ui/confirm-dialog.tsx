"use client";

import React from "react";
import { ModalShell } from "./modal-shell";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  isLoading?: boolean;
  confirmDisabled?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  isDestructive = true,
  isLoading = false,
  confirmDisabled = false,
}: ConfirmDialogProps) {
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-md"
      ariaLabel={title}
    >
      <div className="relative z-10 flex flex-col items-center text-center p-6 sm:p-8 space-y-5 font-mono">
        {/* Destructive Warning Icon */}
        <div
          className={`w-12 h-12 flex items-center justify-center border ${
            isDestructive
              ? "border-red-500/50 bg-red-500/10 text-red-400"
              : "border-orange-500/50 bg-orange-500/10 text-orange-400"
          }`}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
          >
            {isDestructive ? (
              <>
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </>
            ) : (
              <>
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </>
            )}
          </svg>
        </div>

        <div className="space-y-2">
          <h3 className="text-lg sm:text-xl font-bold uppercase tracking-wider text-white">
            {title}
          </h3>
          <p className="text-xs sm:text-sm text-gray-400 leading-relaxed max-w-sm">
            {description}
          </p>
        </div>

        <div className="w-full flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="w-full py-2.5 px-4 bg-transparent border border-white/20 text-gray-300 hover:text-white hover:border-white/40 text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading || confirmDisabled}
            className={`w-full py-2.5 px-4 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 ${
              isDestructive
                ? "bg-red-600 hover:bg-red-500 text-white border border-red-500"
                : "bg-orange-500 hover:bg-orange-400 text-black border border-orange-400"
            }`}
          >
            {isLoading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
