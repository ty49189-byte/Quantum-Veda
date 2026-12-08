"use client";

import { motion } from "framer-motion";
import { Project } from "@/lib/site-data";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { ProgressMeter } from "./progress-meter";
import { ScrollTrace } from "@/components/ui/scroll-trace";
import { FilterRail } from "@/components/ui/filter-rail";

interface WorkbenchProps {
  projects: Project[];
  categories: string[];
  activeCategory: string;
  selectedProject: Project;
}

export function ProjectWorkbench({ projects, categories, activeCategory, selectedProject }: WorkbenchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleCategoryChange = (cat: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (cat === "All") params.delete("category");
    else params.set("category", cat);
    
    // Changing category resets the selected project to the first one in that category
    params.delete("project");
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleProjectSelect = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("project", id);
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="space-y-8">
      {/* Category Filter Rail */}
      <FilterRail
        items={categories.map((cat) => ({ id: cat, label: cat }))}
        activeId={activeCategory}
        onSelect={handleCategoryChange}
        variant="filled"
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Project Index (Left Panel) */}
        <nav aria-label="Projects" className="xl:col-span-4 flex flex-col gap-2">
          {projects.map((p) => {
            const isActive = selectedProject.id === p.id;
            return (
              <button
                key={p.id}
                onClick={() => handleProjectSelect(p.id)}
                className="relative text-left group border-b border-white/5 pb-4 last:border-0"
              >
                {isActive && (
                  <motion.div
                    layoutId="active-project-rail"
                    className="absolute left-0 top-0 bottom-4 w-[2px] bg-orange-500"
                    transition={{ type: "spring", stiffness: 310, damping: 32, mass: 0.8 }}
                  />
                )}
                <div className={`pl-4 transition-colors ${isActive ? "text-white" : "text-gray-500 group-hover:text-gray-300"}`}>
                  <p className="text-[10px] font-mono tracking-widest uppercase mb-1 flex items-center gap-2">
                    {p.status} 
                    <span className="w-1 h-1 bg-current opacity-50 block rounded-none" />
                    {p.category}
                  </p>
                  <p className={`font-bold uppercase tracking-wide ${isActive ? "text-orange-400" : ""}`}>
                    {p.title}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Project Dossier (Right Panel) */}
        <article
          aria-labelledby="project-title"
          className="xl:col-span-8 bg-[rgba(12,17,23,0.76)] backdrop-blur-md rounded-none p-6 md:p-10 border border-white/10"
        >
          <motion.div
            key={selectedProject.id}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 230, damping: 30, mass: 1 }}
            className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-10"
          >
            {/* Dossier Content */}
            <div className="space-y-10">
              <header className="space-y-4">
                <div className="flex items-end justify-between flex-wrap gap-4 border-b border-white/10 pb-6">
                  <div>
                    <h2 id="project-title" className="text-3xl font-bold uppercase tracking-tight text-white mb-2">
                      {selectedProject.title}
                    </h2>
                    <p className="text-xs text-gray-500 font-mono tracking-widest uppercase">
                      ID: {selectedProject.id.replace("project-", "")} • {selectedProject.category}
                    </p>
                  </div>
                  <div className="border border-white/20 px-3 py-1 text-[10px] uppercase tracking-widest text-gray-300 bg-white/5 rounded-none">
                    {selectedProject.status}
                  </div>
                </div>
              </header>

              <ProgressMeter progress={selectedProject.progress} />

              <div className="space-y-8 text-sm text-gray-300 leading-relaxed font-light">
                <p className="text-lg text-white max-w-xl">{selectedProject.summary}</p>
                <p>{selectedProject.detail}</p>
                
                {selectedProject.researchFocus && (
                  <div className="bg-black border border-white/10 p-5 rounded-none">
                    <p className="text-[10px] font-mono text-orange-500 uppercase tracking-widest mb-2">Primary Research Focus</p>
                    <p>{selectedProject.researchFocus}</p>
                  </div>
                )}
              </div>

              {selectedProject.milestones && selectedProject.milestones.length > 0 && (
                <div className="space-y-6 pt-6">
                  <p className="text-[10px] font-mono text-orange-500 uppercase tracking-widest">Milestones</p>
                  <ScrollTrace>
                    <ol className="space-y-4 relative">
                      {selectedProject.milestones.map((m, idx) => (
                        <li key={idx} className="flex gap-4 items-start group">
                          <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-white/5 border border-white/10 text-[10px] font-mono text-gray-400 group-hover:border-orange-500/50 group-hover:text-orange-400 transition-colors">
                            {(idx + 1).toString().padStart(2, '0')}
                          </span>
                          <span className="pt-0.5 text-sm text-gray-300 group-hover:text-white transition-colors">
                            {m}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </ScrollTrace>
                </div>
              )}
            </div>

            {/* Readouts & Schematic */}
            <aside className="space-y-8 order-first lg:order-none mb-10 lg:mb-0">
              {/* Visual or SVG Schematic Placeholder */}
              <div className="aspect-square bg-black border border-white/10 relative overflow-hidden flex items-center justify-center p-4">
                 {selectedProject.image ? (
                   <img src={selectedProject.image} alt={selectedProject.title} className="absolute inset-0 w-full h-full object-cover transition-all duration-500" />
                 ) : (
                   <svg viewBox="0 0 100 100" className="w-full h-full text-orange-500/20 stroke-current" fill="none">
                     {/* Generic Geometry for now */}
                     <circle cx="50" cy="50" r="40" strokeWidth="1" strokeDasharray="4 4" />
                     <rect x="25" y="25" width="50" height="50" strokeWidth="1" />
                     <path d="M 0 50 L 100 50 M 50 0 L 50 100" strokeWidth="0.5" />
                   </svg>
                 )}
                 <p className="absolute bottom-2 left-2 text-[8px] font-mono text-gray-400 tracking-widest bg-black/80 px-2 py-1 border border-white/10 z-10">
                   {selectedProject.image ? "PROJECT VISUAL" : "PROJECT DIAGRAM"}
                 </p>
              </div>

              {selectedProject.metrics && selectedProject.metrics.length > 0 && (
                <div className="space-y-4">
                  <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest border-b border-white/10 pb-2">Technical Metrics</p>
                  <ul className="space-y-3 font-mono text-[10px] text-gray-400 tracking-wide uppercase">
                    {selectedProject.metrics.map((metric, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[var(--plasma-orange)] mt-0.5">›</span>
                        <span className="leading-relaxed">{metric}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </motion.div>
        </article>
      </div>
    </div>
  );
}

