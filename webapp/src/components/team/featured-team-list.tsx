"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ScrollReveal } from "@/components/ui/motion-primitives";
import { EmptyState } from "@/components/ui/empty-state";

export function FeaturedTeamList({ featuredTeam }: { featuredTeam: any[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!featuredTeam || featuredTeam.length === 0) {
    return (
      <ScrollReveal delay={0.2}>
        <EmptyState title="No Team Data" description="Team roster is currently empty." />
      </ScrollReveal>
    );
  }

  return (
    <div className="grid gap-4">
      {featuredTeam.map((member, idx) => {
        const isActive = activeIndex === idx;

        return (
          <ScrollReveal delay={0.2 + (idx * 0.15)} key={member.id}>
            <motion.div
              onClick={() => setActiveIndex(isActive ? null : idx)}
              whileHover={!isActive ? { y: -5, scale: 1.01 } : {}}
              animate={{ 
                y: isActive ? -5 : 0, 
                scale: isActive ? 1.01 : 1,
                borderColor: isActive ? "rgba(249, 115, 22, 0.5)" : "rgba(255, 255, 255, 0.1)",
                backgroundColor: isActive ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 1)"
              }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="border p-6 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer relative overflow-hidden group"
            >
              {/* Accent indicator bar that locks in on active state */}
              <div 
                className={`absolute left-0 top-0 bottom-0 w-1 transition-colors duration-300 ${
                  isActive ? "bg-orange-500" : "bg-transparent group-hover:bg-white/20"
                }`} 
              />
              
              <div className="relative z-10 pl-2">
                <h3 className={`text-xl font-bold uppercase tracking-wide transition-colors duration-300 ${isActive ? "text-orange-500" : "group-hover:text-white"}`}>
                  {member.name}
                </h3>
                <p className={`text-xs uppercase tracking-widest mt-2 font-mono transition-colors duration-300 ${isActive ? "text-orange-500/70" : "text-gray-500"}`}>
                  {member.role}
                </p>
              </div>

              <span className={`relative z-10 border px-3 py-1.5 text-[10px] uppercase tracking-widest whitespace-nowrap transition-colors duration-300 ${
                isActive 
                  ? "border-orange-500/50 text-orange-500 bg-orange-500/10" 
                  : "border-white/20 text-gray-300 bg-white/5"
              }`}>
                {member.category}
              </span>
            </motion.div>
          </ScrollReveal>
        );
      })}
    </div>
  );
}
