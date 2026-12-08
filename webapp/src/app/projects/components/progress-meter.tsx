"use client";

import { motion } from "framer-motion";

export function ProgressMeter({ progress }: { progress: number }) {
  // Validate nonfinite progress values as unavailable; clamp out-of-range display values
  const validProgress = isNaN(progress) ? 0 : Math.min(Math.max(progress, 0), 100);

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-end font-mono text-[10px] uppercase tracking-widest text-orange-500">
        <span>Completion</span>
        <span>{validProgress}%</span>
      </div>
      
      {/* Native progress element for accessibility */}
      <progress max="100" value={validProgress} className="sr-only" aria-label="Project Completion" />

      {/* 0px geometry progress track */}
      <div className="h-1.5 w-full bg-white/10 relative overflow-hidden" aria-hidden="true">
        <motion.div
          className="absolute top-0 bottom-0 left-0 bg-orange-500 origin-left"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: validProgress / 100 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      
      {/* Decorative tick marks (visual texture only) */}
      <div className="flex justify-between px-0.5">
        {[0, 25, 50, 75, 100].map((tick) => (
          <div key={tick} className="flex flex-col items-center">
            <div className="w-[1px] h-1 bg-white/20" />
          </div>
        ))}
      </div>
    </div>
  );
}
