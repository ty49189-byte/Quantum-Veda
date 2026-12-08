"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service in production
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center py-32 px-6 text-center border border-red-500/30 bg-black min-h-[50vh]">
      <h2 className="text-4xl md:text-5xl font-bold tracking-tighter text-white uppercase">Application System Error</h2>
      <p className="mt-4 text-xs uppercase tracking-[0.2em] text-red-500 font-mono">
        Runtime Exception
      </p>
      <p className="mt-6 text-sm text-gray-400 max-w-md mx-auto font-mono bg-white/5 p-4 border border-white/10 text-left overflow-hidden text-ellipsis">
        {error.message || "An unexpected error occurred while loading this interface."}
      </p>
      {error.digest && (
        <p className="mt-2 text-[11px] font-mono text-zinc-500">
          Ref: <span className="text-zinc-400">{error.digest}</span>
        </p>
      )}
      <div className="mt-8 flex flex-wrap gap-4 justify-center font-mono">
        <button
          onClick={() => reset()}
          className="border border-white/20 bg-white/5 hover:bg-white hover:text-black transition-colors px-6 py-3 text-xs uppercase tracking-[0.2em] font-bold rounded-none"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
