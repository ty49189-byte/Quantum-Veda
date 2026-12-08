import { Metadata } from "next";
import { getProjects } from "@/lib/api";
import { PageTransition } from "@/components/ui/motion-primitives";
import { ProjectWorkbench } from "./components/project-workbench";

import { Suspense } from "react";
import { ProjectWorkbenchClient } from "./components/project-workbench-client";

export const metadata: Metadata = {
  title: "Projects | The Quantum Veda",
  description: "Active engineering and research projects.",
};

export default async function ProjectsPage() {
  const projects = await getProjects();

  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 relative w-full min-h-screen">
      {/* Background Glow */}
      <div className="absolute top-0 right-0 -z-10 w-[800px] h-[800px] bg-orange-900/10 rounded-full blur-[120px] pointer-events-none opacity-50" />
      
      <div className="space-y-12">
        {/* Projects Intro */}
        <header className="space-y-4 max-w-4xl">
          <h1 className="text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-white">
            Active Engineering Projects
          </h1>
        </header>

        {/* Client Workbench handles animations and URL changes */}
        <Suspense fallback={<div className="h-32 flex items-center justify-center font-mono text-[10px] uppercase tracking-widest text-white/50">Loading projects...</div>}>
          <ProjectWorkbenchClient allProjects={projects} />
        </Suspense>
      </div>
    </PageTransition>
  );
}
