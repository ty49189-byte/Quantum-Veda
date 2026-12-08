"use client";

import { motion } from "framer-motion";
import { TeamMember } from "@/lib/site-data";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { FilterRail, FilterItem } from "@/components/ui/filter-rail";

interface TeamDirectoryProps {
  members: TeamMember[];
  categories: string[];
  categoryCounts: Record<string, number>;
  activeCategory: string;
}

export function TeamDirectory({ members, categories, categoryCounts, activeCategory }: TeamDirectoryProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleCategoryChange = (cat: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (cat === "All") params.delete("category");
    else params.set("category", cat);
    
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-12">
      {/* Category Filter Form */}
      <FilterRail
        items={categories.map((cat) => ({
          id: cat,
          label: cat,
          count:
            cat === "All"
              ? Object.values(categoryCounts).reduce((a, b) => a + b, 0)
              : categoryCounts[cat] ?? 0,
        }))}
        activeId={activeCategory}
        onSelect={handleCategoryChange}
        variant="plasma"
      />

      {/* Team Directory rows */}
      <div className="grid grid-cols-1 gap-2">
        {/* Table Header (Desktop only) */}
        <div className="hidden md:grid grid-cols-[minmax(220px,1.2fr)_minmax(180px,0.8fr)_minmax(240px,1.4fr)_44px] gap-4 pb-4 border-b border-white/20 text-[10px] uppercase tracking-widest font-mono text-gray-600">
          <div>Personnel</div>
          <div>Role • Discipline</div>
          <div>Primary Focus</div>
          <div className="text-center">Ext</div>
        </div>

        {/* Directory List */}
        <div className="space-y-0 relative">
          {members.map((member) => (
            <details 
              key={member.id}
              className="group border-b border-white/5 [&_summary::-webkit-details-marker]:hidden"
            >
              {/* Row Trigger */}
              <summary className="grid grid-cols-1 md:grid-cols-[minmax(220px,1.2fr)_minmax(180px,0.8fr)_minmax(240px,1.4fr)_44px] items-center gap-4 py-6 cursor-pointer list-none focus:outline-none focus:bg-white/5 hover:bg-white/[0.02] transition-colors relative">
                
                {/* Cyan Bracket Hover Affordance */}
                <div className="absolute left-0 top-6 bottom-6 w-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 group-focus:opacity-100 group-focus:translate-x-1 transition-all duration-300 pointer-events-none">
                  <div className="h-full w-[2px] bg-orange-500" />
                </div>

                {/* Column 1: Identity */}
                <div className="pl-4 md:pl-6">
                  <h3 className="text-lg font-bold uppercase tracking-wide text-white group-hover:text-orange-400 transition-colors">
                    {member.name}
                  </h3>
                  <p className="text-[10px] font-mono tracking-widest uppercase text-gray-500 md:hidden mt-1">
                    {member.role}
                  </p>
                </div>

                {/* Column 2: Role / Category */}
                <div className="hidden md:block">
                  <p className="text-xs uppercase tracking-widest text-gray-300">{member.role}</p>
                  <p className="text-[10px] font-mono tracking-widest text-gray-600 mt-1 uppercase">{member.category}</p>
                </div>

                {/* Column 3: Focus summary */}
                <div className="hidden md:block">
                  <p className="text-xs text-gray-400 line-clamp-1">{member.focus}</p>
                </div>

                {/* Column 4: Disclosure icon */}
                <div className="hidden md:flex items-center justify-center text-gray-600 group-hover:text-orange-500 transition-colors">
                  <svg className="w-4 h-4 transform transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </summary>

              {/* Row Detail (Biography and extended focus) */}
              <div className="grid grid-cols-1 md:grid-cols-[minmax(400px,2fr)_minmax(240px,1.4fr)_44px] gap-4 pb-8 pl-4 md:pl-6 overflow-hidden">
                {/* Immediate native expansion, nested motion for inner content per spec */}
                <motion.div 
                  initial={{ y: 6, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true }}
                  className="space-y-4 pt-4 md:border-t md:border-white/5 flex gap-6 items-start"
                >
                  {member.image && (
                    <div className="flex-shrink-0 w-24 h-24 border border-white/10 bg-black overflow-hidden relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={member.image} alt={member.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="space-y-4">
                    <p className="text-[10px] text-orange-500 font-mono tracking-widest uppercase">Personnel Bio</p>
                    <p className="text-sm text-gray-300 leading-relaxed max-w-[66ch]">
                      {member.bio}
                    </p>
                  </div>
                </motion.div>

                <motion.div 
                  initial={{ y: 6, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  viewport={{ once: true }}
                  className="space-y-4 pt-4 md:border-t md:border-white/5"
                >
                  <p className="text-[10px] text-gray-500 font-mono tracking-widest uppercase">Primary Focus</p>
                  <p className="text-sm text-gray-400 leading-relaxed">
                    {member.focus}
                  </p>
                  
                  {member.linkedinUrl && (
                    <div className="pt-4">
                      {/* Separate link outside disclosure trigger */}
                      <a 
                        href={member.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-2 text-[10px] font-mono tracking-widest uppercase text-gray-500 hover:text-orange-400 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                        </svg>
                        LinkedIn Record
                      </a>
                    </div>
                  )}
                </motion.div>
                
                <div className="hidden md:block pt-4 md:border-t md:border-white/5" />
              </div>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
