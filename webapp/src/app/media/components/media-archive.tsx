"use client";

import { motion } from "framer-motion";
import { MediaEntry } from "@/lib/site-data";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { FilterRail } from "@/components/ui/filter-rail";

interface MediaArchiveProps {
  media: MediaEntry[];
  latest: MediaEntry | null;
  types: string[];
  topics: string[];
  activeType: string;
  activeTopic: string;
}

export function MediaArchive({ media, latest, types, topics, activeType, activeTopic }: MediaArchiveProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "All") params.delete(key);
    else params.set(key, value);
    
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-16">
      
      {/* Latest Publication Feature */}
      {latest && (
        <section aria-label="Latest Publication" className="bg-[rgba(12,17,23,0.76)] backdrop-blur-md rounded-none border border-white/10 p-6 md:p-10">
          <div className="grid md:grid-cols-[1.5fr_1fr] gap-10 items-center">
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-3xl font-bold uppercase tracking-tight text-white">{latest.title}</h2>
                <div className="flex flex-wrap gap-3 text-[10px] font-mono tracking-widest uppercase text-gray-500">
                  <span className="text-[var(--plasma-orange)]">{latest.mediaType}</span>
                      <span>•</span>
                  <span>{latest.topic}</span>
                      <span>•</span>
                  <time dateTime={latest.publishedDate}>
                    {new Date(latest.publishedDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                  </time>
                </div>
              </div>
              
              <p className="text-sm text-gray-400 leading-relaxed max-w-xl">
                {latest.excerpt}
              </p>
              
              <a 
                href={latest.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex group items-center gap-3 border border-white/20 px-6 py-3 text-[10px] font-mono tracking-widest uppercase text-white hover:border-orange-500/50 transition-colors"
              >
                <span>Read Publication</span>
                {/* Translated SVG Arrow per spec */}
                <motion.svg 
                  className="w-4 h-4 text-orange-500" 
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                  initial={{ x: 0 }}
                  whileHover={{ x: 4 }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                >
                  <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </motion.svg>
              </a>
            </div>
            
            {/* Feature Artwork / Signal SVG */}
            <div className="aspect-[4/3] bg-black border border-white/10 p-4 relative group flex items-center justify-center overflow-hidden">
              <motion.div 
                className="absolute inset-4 border border-orange-500/30"
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                whileHover={{ rotate: 1, scale: 1.02 }}
              />
              <motion.div 
                className="absolute inset-6 border border-[var(--plasma-orange)]/20"
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                whileHover={{ rotate: -1, scale: 0.98 }}
              />
              <div className="z-10 text-[10px] font-mono text-gray-600 uppercase tracking-widest text-center">
                FEATURED ARTICLE
                <br/>
                <span className="text-[var(--plasma-orange)]">MEDIA ARCHIVE</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-start gap-6 border-b border-white/10 pb-4">
        <div className="space-y-2 w-full md:w-auto">
          <p className="text-[10px] font-mono text-gray-600 uppercase tracking-widest">Media Format</p>
          <FilterRail
            items={types.map((type) => ({ id: type, label: type }))}
            activeId={activeType}
            onSelect={(id) => handleFilterChange("type", id)}
            variant="plasma"
            size="sm"
          />
        </div>
        
        <div className="space-y-2 w-full md:w-auto">
          <p className="text-[10px] font-mono text-gray-600 uppercase tracking-widest">Research Topic</p>
          <FilterRail
            items={topics.map((topic) => ({ id: topic, label: topic }))}
            activeId={activeTopic}
            onSelect={(id) => handleFilterChange("topic", id)}
            variant="plasma"
            size="sm"
          />
        </div>
      </div>

      {/* Archive Index */}
      <div className="space-y-6">
        <ul className="grid gap-4">
          {media.map((item, idx) => (
            <motion.li 
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: Math.min(idx * 0.05, 0.15) }}
            >
              <article className="border border-white/5 bg-black hover:bg-white/[0.02] hover:border-white/20 transition-all p-6 group">
                <div className="grid md:grid-cols-[1fr_auto] gap-6 items-start">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-[10px] font-mono tracking-widest uppercase text-gray-500">
                      <span className="w-4 h-4 border border-white/20 flex items-center justify-center text-orange-500">
                        {item.mediaType === "Video" ? "▶" : "≡"}
                      </span>
                      <span>{item.mediaType}</span>
                          <span>•</span>
                      <time dateTime={item.publishedDate}>
                        {new Date(item.publishedDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                      </time>
                          <span>•</span>
                      <span className="text-[var(--plasma-orange)]">{item.topic}</span>
                    </div>
                    
                    <a href={item.url} target="_blank" rel="noreferrer" className="block outline-none">
                      <h3 className="text-xl font-bold uppercase tracking-wide text-white group-hover:text-orange-400 focus:text-orange-400 transition-colors">
                        {item.title}
                      </h3>
                    </a>
                    
                    <p className="text-sm text-gray-400 max-w-4xl line-clamp-2 leading-relaxed">
                      {item.excerpt}
                    </p>
                  </div>
                  
                  <div className="hidden md:flex">
                    <a 
                      href={item.url} 
                      target="_blank" 
                      rel="noreferrer"
                      aria-label={`Open ${item.title}`}
                      className="w-12 h-12 border border-white/10 flex items-center justify-center text-gray-500 group-hover:text-orange-500 group-hover:border-orange-500/50 transition-colors"
                    >
                      <svg className="w-4 h-4 transform -rotate-45" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </a>
                  </div>
                </div>
              </article>
            </motion.li>
          ))}
        </ul>
        
        {media.length === 0 && (
          <div className="border border-dashed border-white/20 p-12 text-center text-sm text-gray-500 uppercase tracking-widest font-mono">
            No publications matching selected criteria.
          </div>
        )}
      </div>
    </div>
  );
}
