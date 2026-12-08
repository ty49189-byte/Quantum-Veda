import { Metadata } from "next";
import { PageTransition } from "@/components/ui/motion-primitives";
import { getTeamMembers } from "@/lib/api";
import { TeamDirectory } from "./components/team-directory";
import { TransitionLink } from "@/components/ui/transition-link";

import { Suspense } from "react";
import { TeamDirectoryClient } from "./components/team-directory-client";

export const metadata: Metadata = {
  title: "Team | The Quantum Veda",
  description: "The engineers, scientists, advisors, and collaborators behind our projects.",
};

export default async function TeamPage() {
  const members = await getTeamMembers();

  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 relative w-full min-h-screen">
      {/* Background Glow */}
      <div className="absolute top-0 right-1/4 -z-10 w-[600px] h-[600px] bg-orange-900/10 rounded-full blur-[100px] pointer-events-none opacity-50" />
      
      <div className="space-y-16">
        <header className="space-y-4 max-w-4xl">
          <h1 className="text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-white">
            The people behind the projects.
          </h1>
        </header>


        {/* Strategic Advisory Board Callout - Directive 33 */}
        <div className="surface-machined p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border-l-2 border-orange-500">
          <div className="space-y-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] font-semibold text-orange-500">
              EXECUTIVE GOVERNANCE • CAPITAL &amp; STRATEGY
            </span>
            <h2 className="text-xl md:text-2xl font-light text-white tracking-tight">
              Guided by experienced institutional leadership with <span className="font-editorial italic">strategic foresight</span>.
            </h2>
            <p className="text-xs md:text-sm text-zinc-400 max-w-2xl">
              Meet our Senior Advisors in Marketing, Finance, and Enterprise Roadmaps stewarding Quantum Veda's growth.
            </p>
          </div>
          <TransitionLink
            href="/advisors"
            className="inline-flex items-center gap-2 px-5 py-3 border border-orange-500/40 bg-orange-500/10 text-orange-400 hover:bg-orange-500 hover:text-black transition-all font-mono text-[10px] uppercase tracking-[0.2em] whitespace-nowrap self-start md:self-auto"
          >
            <span>VIEW ADVISORY COUNCIL</span>
            <span>&rarr;</span>
          </TransitionLink>
        </div>

        {/* Client Directory Handles Filtering & Expansion */}
        <Suspense fallback={<div className="h-32 flex items-center justify-center font-mono text-[10px] uppercase tracking-widest text-white/50">Loading team...</div>}>
          <TeamDirectoryClient allMembers={members} />
        </Suspense>
      </div>
    </PageTransition>
  );
}
