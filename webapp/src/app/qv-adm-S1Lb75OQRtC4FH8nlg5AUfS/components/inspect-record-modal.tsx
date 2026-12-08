"use client";

import React, { useEffect } from "react";

export interface InspectRecordModalProps {
  title: string;
  data: Record<string, unknown> | null;
  onClose: () => void;
}

export function InspectRecordModal({
  title,
  data,
  onClose,
}: InspectRecordModalProps) {
  useEffect(() => {
    if (!data) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [data, onClose]);

  if (!data) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm select-none"
      onClick={onClose}
    >
      <div
        className="bg-black border border-white/20 p-6 w-full max-w-2xl max-h-[85vh] flex flex-col relative select-text"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center border-b border-white/10 pb-3 mb-4">
          <h3 className="text-xs font-bold text-white uppercase">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            title="Close dialog (Escape)"
            className="text-zinc-400 hover:text-white text-xs uppercase font-bold cursor-pointer"
          >
            CLOSE
          </button>
        </div>

        <pre className="flex-1 overflow-auto bg-black border border-white/10 p-3 text-[11px] text-emerald-400 font-mono leading-relaxed select-text">
          {JSON.stringify(data, null, 2)}
        </pre>

        <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white text-black font-bold text-xs uppercase hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors cursor-pointer"
          >
            DISMISS
          </button>
        </div>
      </div>
    </div>
  );
}
