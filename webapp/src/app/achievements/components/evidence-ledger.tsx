"use client";

import { motion } from "framer-motion";
import { Achievement } from "@/lib/site-data";
import Image from "next/image";

export function EvidenceLedger({ achievements }: { achievements: Achievement[] }) {
  // Group by Year
  const grouped = achievements.reduce((acc, achievement) => {
    const dateObj = new Date(achievement.date);
    const year = isNaN(dateObj.getTime()) ? "Undated" : dateObj.getFullYear().toString();
    if (!acc[year]) acc[year] = [];
    acc[year].push(achievement);
    return acc;
  }, {} as Record<string, Achievement[]>);

  // Sort years descending (Undated goes last)
  const years = Object.keys(grouped).sort((a, b) => {
    if (a === "Undated") return 1;
    if (b === "Undated") return -1;
    return parseInt(b) - parseInt(a);
  });

  return (
    <div className="grid lg:grid-cols-[200px_1fr] gap-12 items-start relative">
      
      {/* Sticky Year Rail */}
      <nav aria-label="Year Navigation" className="hidden lg:block sticky top-32 z-30 space-y-2 border-l border-white/10 pl-6">
        <div className="absolute top-0 bottom-0 left-0 w-[1px] bg-white/5" />
        <p className="text-[10px] font-mono tracking-widest uppercase text-gray-600 mb-6 -ml-6 border-b border-white/10 pb-2 pl-6">Timeline</p>
        
        {years.map((year) => (
          <a
            key={year}
            href={`#year-${year}`}
            className="block text-xs uppercase tracking-widest font-mono text-gray-500 hover:text-white transition-colors py-2 relative group"
          >
            <span className="absolute left-[-24px] top-1/2 -translate-y-1/2 w-2 h-[1px] bg-orange-500 opacity-0 group-hover:opacity-100 transition-opacity" />
            {year}
          </a>
        ))}
      </nav>

      {/* Ledger Stream */}
      <div className="space-y-32 pb-32">
        {years.map((year) => (
          <section key={year} id={`year-${year}`} className="scroll-mt-32 relative">
            
            {/* Year Heading */}
            <h2 className="text-4xl font-bold uppercase tracking-tighter text-white/30 border-b border-white/10 pb-4 mb-8">
              {year}
            </h2>
            
            <div className="relative pl-6 md:pl-10 space-y-16 border-l border-white/10">
              {grouped[year].map((item, idx) => {
                const dateObj = new Date(item.date);
                const isValidDate = !isNaN(dateObj.getTime());
                
                return (
                  <motion.article 
                    key={item.id}
                    initial={{ y: 10, opacity: 0 }}
                    whileInView={{ y: 0, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: Math.min(idx * 0.05, 0.15), type: "spring", stiffness: 230, damping: 30 }}
                    className="relative group"
                  >
                    {/* Square tick identifying record */}
                    <div className="absolute left-[-24px] md:left-[-40px] top-1.5 w-1 h-1 bg-[var(--plasma-orange)]" />
                    
                    <div className="grid md:grid-cols-[1fr_250px] gap-8 items-start">
                      <div className="space-y-6">
                        <div className="space-y-4">
                          <h3 className="text-xl md:text-2xl font-bold uppercase tracking-wide text-white group-hover:text-orange-400 transition-colors">
                            {item.title}
                          </h3>
                          <p className="text-sm md:text-base text-gray-400 leading-relaxed max-w-3xl">
                            {item.description}
                          </p>
                        </div>

                        {item.image && item.image !== "/images/placeholder-cert.jpg" && (
                          <div className="relative w-full max-w-2xl border border-white/10 bg-white/5 overflow-hidden group-hover:border-[var(--plasma-orange)]/50 transition-colors">
                            <Image
                              src={item.image}
                              alt={item.title}
                              width={800}
                              height={600}
                              className="w-full object-contain max-h-[400px] bg-black"
                            />
                          </div>
                        )}
                      </div>
                      
                      {/* Issuer and Date Metadata */}
                      <div className="space-y-2 md:order-last order-first md:border-l md:border-white/10 md:pl-6 pt-1">
                        <p className="text-[10px] font-mono tracking-widest uppercase text-gray-500">Attribution</p>
                        <p className="text-xs uppercase tracking-widest text-white border-b border-white/20 pb-2 inline-block">
                          {item.issuer}
                        </p>
                        {isValidDate && (
                          <time dateTime={item.date} className="block text-[10px] font-mono tracking-widest uppercase text-gray-400 mt-2">
                            {dateObj.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                          </time>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
