import { Metadata } from "next";
import { PageTransition } from "@/components/ui/motion-primitives";
import { getAchievements } from "@/lib/api";
import { EvidenceLedger } from "./components/evidence-ledger";

export const metadata: Metadata = {
  title: "Achievements | The Quantum Veda",
  description: "A record of our community's excellence, institutional recognition, and engineering milestones.",
};

export default async function AchievementsPage() {
  const achievements = await getAchievements();
  
  // Separate Adani Letter from the rest
  const adaniLetter = achievements.find(a => a.id === "ach-001");
  const otherAchievements = achievements.filter(a => a.id !== "ach-001");

  // Sort descending by date
  const sortedAchievements = [...otherAchievements].sort((a, b) => {
    const timeA = new Date(a.date).getTime();
    const timeB = new Date(b.date).getTime();
    if (isNaN(timeA) && isNaN(timeB)) return 0;
    if (isNaN(timeA)) return 1;
    if (isNaN(timeB)) return -1;
    return timeB - timeA;
  });

  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 relative w-full min-h-screen">
      <div className="absolute top-0 right-0 -z-10 w-[800px] h-[800px] bg-orange-900/10 rounded-full blur-[120px] pointer-events-none opacity-50" />
      
      <div className="space-y-16">
        <header className="space-y-4 max-w-4xl">
          <h1 className="text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-white">
            Achievements & Certificates
          </h1>
          {/* Subheading removed as per user directive */}
        </header>

        {adaniLetter && (
          <section className="relative border border-white/20 bg-black p-8 md:p-12">
            <div className="absolute top-0 left-0 w-2 h-full bg-[var(--plasma-orange)]" />
            <div className="relative z-10 flex flex-col lg:flex-row gap-12 items-start justify-between">
              
              <div className="space-y-6 max-w-2xl w-full">
                <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tighter text-white leading-none">
                  {adaniLetter.title}
                </h2>
                <p className="text-lg md:text-xl text-gray-300 font-mono leading-relaxed">
                  {adaniLetter.description}
                </p>
                <div className="pt-4 border-t border-white/10 mt-6">
                  <p className="text-[10px] font-mono tracking-widest uppercase text-gray-500 mb-1">Issuer</p>
                  <p className="text-sm uppercase tracking-widest text-white">
                    {adaniLetter.issuer}
                  </p>
                </div>
                
                <div className="pt-6">
                  <a 
                    href="/documents/adani-appreciation-letter.pdf" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center px-8 py-4 bg-white hover:bg-[var(--plasma-orange)] text-black hover:text-white font-bold uppercase tracking-widest text-xs transition-colors rounded-none border border-transparent"
                  >
                    View Original PDF &rarr;
                  </a>
                </div>
              </div>

              {/* Inline PDF Preview */}
              <div className="w-full lg:w-[450px] shrink-0 border border-white/20 bg-white/5 relative aspect-[1/1.4] overflow-hidden group">
                <div className="absolute inset-0 bg-transparent z-10 hidden md:block pointer-events-none" />
                <iframe 
                  src="/documents/adani-appreciation-letter.pdf#toolbar=0&navpanes=0&scrollbar=0"
                  className="w-full h-full border-none object-contain scale-[1.01]"
                  title="Adani Appreciation Letter Preview"
                />
                {/* Fallback overlay for interacting with the PDF directly */}
                <a 
                  href="/documents/adani-appreciation-letter.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/50 transition-opacity"
                >
                  <span className="bg-orange-500 text-black font-bold uppercase tracking-widest text-xs px-6 py-3">
                    Open Document
                  </span>
                </a>
              </div>

            </div>
          </section>
        )}

        <EvidenceLedger achievements={sortedAchievements} />
      </div>
    </PageTransition>
  );
}
