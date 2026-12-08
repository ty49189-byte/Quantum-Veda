import { Metadata } from "next";
import { PageTransition } from "@/components/ui/motion-primitives";
import { getMediaEntries } from "@/lib/api";
import { MediaArchive } from "./components/media-archive";

import { Suspense } from "react";
import { MediaArchiveClient } from "./components/media-archive-client";

export const metadata: Metadata = {
  title: "Media | The Quantum Veda",
  description: "Signal Archive: Content that explains the mission without flattening the science.",
};

export default async function MediaPage() {
  const mediaEntries = await getMediaEntries();

  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 relative w-full min-h-screen">
      <div className="absolute top-0 right-1/2 -translate-x-1/2 -z-10 w-[700px] h-[700px] bg-orange-900/10 rounded-full blur-[120px] pointer-events-none opacity-50" />
      
      <div className="space-y-16">
        <header className="space-y-4 max-w-4xl">
          <h1 className="text-4xl md:text-5xl font-extrabold uppercase tracking-tight text-white">
            Educational content & publications.
          </h1>
        </header>

        <Suspense fallback={<div className="h-32 flex items-center justify-center font-mono text-[10px] uppercase tracking-widest text-white/50">Loading resources...</div>}>
          <MediaArchiveClient allMedia={mediaEntries} />
        </Suspense>
      </div>
    </PageTransition>
  );
}
