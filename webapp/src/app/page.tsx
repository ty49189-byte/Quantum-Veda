import Link from "next/link";
import { Suspense } from "react";

import { getProjects, getTeamMembers } from "@/lib/api";
import { FeaturedTeamList } from "@/components/team/featured-team-list";
import { ScrollReveal, PageTransition, HoverCard } from "@/components/ui/motion-primitives";
import { HeroBackground } from "@/components/ui/hero-background";
import { MagneticButton } from "@/components/primitives/magnetic-button";

import { HeroSatellite } from "@/components/ui/hero-satellite";
import EventPopup from "@/components/ui/event-popup";
import { FeaturedEventsClient } from "@/components/events/featured-events-client";

export default async function HomePage() {
  const [projects, teamMembers] = await Promise.all([
    getProjects(),
    getTeamMembers(),
  ]);

  const featuredProject =
    projects.find((project) => project.slug === "pragyaan-01") ?? projects[0];
  const featuredTeam = teamMembers.slice(0, 5);

  return (
    <>
    <PageTransition className="relative w-full pb-24">
      <section className="relative pt-4 sm:pt-8 md:pt-0 min-h-[calc(100vh-80px)] w-full">
        <div className="full-bleed absolute inset-0 z-0">
          <HeroBackground 
            fallbackImage="/webglearth-banner-1400-560-bg.jpg"
            opacity={80}
            objectPosition="50% 90%"
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-2 sm:gap-4 lg:gap-8 items-center lg:min-h-[calc(100vh-80px)] w-full relative z-20">
          {/* Hero Text &mdash; always first on all screens */}
          <div className="relative z-10 py-4 sm:py-6 lg:py-12 w-full min-w-0">
            <ScrollReveal delay={0.1}>
              <div className="flex flex-col justify-center space-y-3 sm:space-y-4 lg:space-y-6 w-full">

                <h1 className="text-[1.75rem] sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-extrabold tracking-tighter uppercase leading-[0.9] border-l-4 border-[var(--color-plasma-orange)] pl-3 sm:pl-4 md:pl-6 text-white drop-shadow-2xl" style={{ wordBreak: "break-word", overflowWrap: "break-word" }}>
                  <span className="block text-xs sm:text-base md:text-xl text-[var(--color-plasma-orange)] mb-1 sm:mb-2 md:mb-4 font-mono tracking-[0.1em] sm:tracking-[0.2em] md:tracking-[0.3em] font-normal">THE QUANTUM VEDA</span>
                  Opening Space <br /> For All
                </h1>
                <p className="text-xs sm:text-sm md:text-base lg:text-lg text-gray-300 max-w-xl leading-relaxed font-light break-words w-full">
                  Bringing aerospace research, technical education, and community collaboration into one mission platform built for real work, not just presentation.
                </p>
                <div className="pt-2 sm:pt-4 md:pt-8 w-full">
                  <Link href="/projects" className="inline-block max-w-full">
                    <MagneticButton as="div" className="w-full sm:w-auto text-center px-4 sm:px-8">EXPLORE MISSIONS <span aria-hidden>&rarr;</span></MagneticButton>
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* Satellite + VayuSat Card &mdash; below hero text on mobile, right side on desktop */}
          <div className="relative flex flex-col items-center gap-3 sm:gap-4 px-4 sm:px-6 lg:px-0 w-full min-w-0">
            <div className="relative w-full max-w-sm sm:max-w-md mx-auto h-[190px] sm:h-[220px] lg:h-[250px] flex items-center justify-center">
              <Suspense fallback={null}>
                <HeroSatellite />
              </Suspense>
            </div>

            {/* Flagship Program Card &mdash; near the satellite */}
            {featuredProject && (
              <ScrollReveal delay={0.2}>
                <div className="w-full border border-white/10 bg-black/60 backdrop-blur-md p-4 sm:p-6 relative overflow-hidden group">
                  <div className="absolute inset-0 bg-gradient-to-br from-[var(--color-plasma-orange)]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative z-10">
                    <div className="flex flex-wrap items-center gap-2 mb-2 sm:mb-3">
                      <p className="text-[10px] uppercase tracking-widest text-[var(--color-plasma-orange)] font-mono">FLAGSHIP PROGRAM</p>
                      <span className="text-[10px] text-white/30 font-mono hidden sm:inline">&bull;</span>
                      <p className="text-[10px] uppercase tracking-widest text-zinc-400 font-mono">Satellite Engineering &amp; Development Program</p>
                    </div>
                    <h3 className="text-lg sm:text-xl lg:text-3xl font-extrabold uppercase tracking-tight text-white" style={{ wordBreak: "break-word" }}>{featuredProject.title}</h3>
                    <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-gray-400 max-w-md leading-relaxed">{featuredProject.summary}</p>
                  </div>
                </div>
              </ScrollReveal>
            )}
          </div>
        </div>
      </section>

      <section className="grid sm:grid-cols-3 gap-6 relative z-20 pt-12 lg:pt-16">
        {[
          { title: "SYSTEMS ENGINEERING", desc: "Satellite systems, ground station planning, and space communications treated as core engineering priorities." },
          { title: "PROPULSION RESEARCH", desc: "Bench-scale research with clear safety discipline and documented experimental learning loops." },
          { title: "COMMUNITY OPERATIONS", desc: "Volunteers, specialists, and advisors enter structured programs rather than passive audience channels." }
        ].map((item, i) => (
          <ScrollReveal delay={0.2 + (i * 0.25)} key={item.title}>
            <HoverCard className="border border-white/10 p-8 bg-black hover:border-orange-500/50 transition-colors h-full flex flex-col justify-center">
              <p className="text-xs font-mono uppercase tracking-widest text-orange-500 mb-4">{item.title}</p>
              <p className="text-sm text-gray-400 leading-relaxed">
                {item.desc}
              </p>
            </HoverCard>
          </ScrollReveal>
        ))}
      </section>

      <section className="border-t border-white/10 pt-12 lg:pt-16 grid lg:grid-cols-[1.5fr_1fr] gap-16 relative z-20">
        <div className="space-y-10">
          <ScrollReveal delay={0.1} className="space-y-3">
            <Link href="/team" className="group block cursor-pointer">
              <p className="text-xs uppercase tracking-widest text-orange-500 font-mono group-hover:text-orange-400 transition-colors flex items-center gap-2">
                MISSION CREW
                <span className="opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-1 duration-300">
                  &rarr;
                </span>
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-tight break-words group-hover:text-gray-300 transition-colors">
                Multi-discipline mission crew
              </h2>
            </Link>
          </ScrollReveal>
          
          <FeaturedTeamList featuredTeam={featuredTeam} />
        </div>

        <div className="space-y-10">
          <ScrollReveal delay={0.2} className="space-y-3">
            <Link href="/events" className="group block cursor-pointer">
              <p className="text-xs uppercase tracking-widest text-orange-500 font-mono group-hover:text-orange-400 transition-colors flex items-center gap-2">
                UPCOMING EVENTS
                <span className="opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-1 duration-300">
                  &rarr;
                </span>
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold uppercase tracking-tight break-words group-hover:text-gray-300 transition-colors">
                EVENT SCHEDULE
              </h2>
            </Link>
          </ScrollReveal>
          
          <Suspense
            fallback={
              <div className="border border-white/10 p-6 bg-black text-center text-orange-500 font-mono text-xs uppercase tracking-widest flex items-center justify-center gap-2">
                <span className="inline-block w-1.5 h-1.5 bg-orange-500" />
                Loading Events...
              </div>
            }
          >
            <FeaturedEventsClient />
          </Suspense>
        </div>
      </section>

    </PageTransition>
    <EventPopup />
    </>
  );
}

