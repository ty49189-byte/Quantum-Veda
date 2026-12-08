import { Metadata } from "next";
import { PageTransition } from "@/components/ui/motion-primitives";
import { AboutViewport } from "@/components/about/about-viewport";

export const metadata: Metadata = {
  title: "About | The Quantum Veda",
  description: "Organization Profile: A research platform built to connect technical depth with public momentum.",
};

const aboutStory = {
  title: "A research platform built to connect technical depth with public momentum.",
  body: "THE QUANTUM VEDA combines aerospace systems thinking, scientific storytelling, and community engineering to create a platform that can support both research progress and participation."
};

const missionPillars = [
  { title: "AEROSPACE SYSTEMS", detail: "Applying systems engineering to solve complex multi-disciplinary problems." },
  { title: "SCIENTIFIC STORYTELLING", detail: "Making technical depth accessible and engaging for the public." },
  { title: "COMMUNITY ENGINEERING", detail: "Building a platform that supports research progress and active participation." }
];

const longTermGoals = [
  { title: "Open Access", detail: "Ensure global access to scientific data." }
];

export default function AboutPage() {
  return (
    <PageTransition className="pt-8 pb-16 lg:pt-12 lg:pb-24 relative w-full min-h-screen flex flex-col">
      <div className="absolute top-0 right-0 -z-10 w-[800px] h-[800px] bg-orange-900/10 rounded-full blur-[120px] pointer-events-none opacity-50" />
      
      {/* Scrollytelling Client Island */}
      <AboutViewport story={aboutStory} pillars={missionPillars} />
    </PageTransition>
  );
}
