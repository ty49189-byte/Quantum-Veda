import * as React from "react";

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({ title, description, actionLabel, onAction, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 border border-white/10 bg-black text-center">
      {icon && (
        <div className="mb-4 text-gray-500">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-bold text-white uppercase tracking-widest">{title}</h3>
      <p className="mt-2 text-sm text-gray-400 max-w-md font-mono">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 border border-white/10 px-4 py-2 text-xs uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
