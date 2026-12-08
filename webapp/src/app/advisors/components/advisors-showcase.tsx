"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { type Advisor } from "@/lib/site-data";
import { TransitionLink } from "@/components/ui/transition-link";

interface AdvisorsShowcaseProps {
  advisors: Advisor[];
}

export function AdvisorsShowcase({ advisors }: AdvisorsShowcaseProps) {
  const [viewMode, setViewMode] = useState<"profile" | "mandate">("profile");
  const [isPosterModalOpen, setIsPosterModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const primaryAdvisor = advisors[0];

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle ESC key and lock body scroll when modal is open
  useEffect(() => {
    if (!isPosterModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsPosterModalOpen(false);
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPosterModalOpen]);

  return (
    <div className="space-y-16 lg:space-y-24">
      {/* SECTION 1: Claude-Fable Typographic Drama Hero */}
      <header className="space-y-6 max-w-4xl">
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 bg-orange-500 rotate-45 shrink-0" />
          <span className="font-mono text-[10px] md:text-xs uppercase tracking-[0.2em] font-semibold text-orange-500">
            EXECUTIVE COUNCIL • GOVERNANCE, CAPITAL &amp; STRATEGY
          </span>
        </div>

        <h1 className="text-4xl md:text-6xl lg:text-7xl font-extralight tracking-tight text-white leading-[1.08]">
          Guided by seasoned corporate leadership with{" "}
          <span className="font-editorial italic font-normal text-white">
            strategic foresight
          </span>
          .
        </h1>

        <p className="text-base md:text-lg text-zinc-300 leading-relaxed max-w-3xl">
          The Quantum Veda brings together verified technological rigor and elite corporate governance.
          Our Senior Advisors counsel our leadership on capital allocation, institutional fundraising,
          financial roadmaps, and enterprise partnerships to build an enduring aerospace organization.
        </p>

        {/* View Switcher */}
        <div className="pt-2 flex flex-wrap items-center gap-3">
          <div className="surface-machined p-1 inline-flex items-center gap-1 border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode("profile")}
              className={`px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] transition-all cursor-pointer ${
                viewMode === "profile"
                  ? "bg-orange-500 text-black font-bold shadow-[0_0_15px_rgba(249,115,22,0.4)]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              EXECUTIVE PROFILE
            </button>
            <button
              type="button"
              onClick={() => setViewMode("mandate")}
              className={`px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] transition-all cursor-pointer ${
                viewMode === "mandate"
                  ? "bg-orange-500 text-black font-bold shadow-[0_0_15px_rgba(249,115,22,0.4)]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              STRATEGIC MANDATE
            </button>
          </div>
        </div>
      </header>

      {/* SECTION 2: ADVISOR PROFILE VIEW */}
      <AnimatePresence mode="wait">
        {viewMode === "profile" && primaryAdvisor && (
          <motion.div
            key="profile-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="space-y-12"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Column: Portrait Machined Card (5 cols) */}
              <div className="lg:col-span-5 space-y-6">
                <div className="surface-machined p-6 md:p-8 space-y-6 border border-white/10 relative overflow-hidden group">
                  {/* Directional corner marker */}
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-orange-500/40 pointer-events-none" />

                  {/* High-Resolution Portrait Headshot */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-black/60 border border-white/10">
                    <Image
                      src={primaryAdvisor.image}
                      alt={primaryAdvisor.name}
                      fill
                      priority
                      sizes="(max-width: 768px) 100vw, 450px"
                      className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent pointer-events-none opacity-80" />

                    {/* Bottom overlay inside portrait */}
                    <div className="absolute bottom-4 left-4 right-4 space-y-1">
                      <p className="font-mono text-[9px] uppercase tracking-[0.25em] text-orange-400 font-bold">
                        {primaryAdvisor.title}
                      </p>
                      <h2 className="text-2xl font-light text-white tracking-tight">
                        {primaryAdvisor.name}
                      </h2>
                    </div>
                  </div>

                  {/* Verified Credential Badges */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5">
                      <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-400">
                        ALUMNI
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-white font-semibold">
                        {primaryAdvisor.alumni}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5">
                      <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-400">
                        EXPERIENCE
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-orange-400 font-semibold">
                        {primaryAdvisor.experience}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5">
                      <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-400">
                        DOMAIN
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-white font-semibold">
                        {primaryAdvisor.domain}
                      </span>
                    </div>
                  </div>

                  {/* Interactive Trigger: View Induction Poster */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setIsPosterModalOpen(true)}
                      className="w-full py-3 px-4 bg-orange-500 hover:bg-orange-400 text-black font-mono text-[10px] uppercase tracking-[0.2em] font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>VIEW INDUCTION POSTER</span>
                      <span>&rarr;</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Executive Narrative & Mandate Invariants (7 cols) */}
              <div className="lg:col-span-7 space-y-8">
                {/* Executive Quote Spotlight */}
                <div className="surface-machined p-6 md:p-8 space-y-4 border-l-2 border-orange-500">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-500 font-semibold">
                    EXECUTIVE MANDATE &amp; VISION
                  </span>
                  <blockquote className="text-xl md:text-2xl font-light text-zinc-100 leading-snug">
                    &ldquo;{primaryAdvisor.bio}&rdquo;
                  </blockquote>
                  <div className="pt-2 flex items-center justify-between border-t border-white/10 text-xs text-zinc-400 font-mono uppercase tracking-[0.15em]">
                    <span>{primaryAdvisor.motto}</span>
                    <span className="text-orange-400 font-semibold">{primaryAdvisor.quote}</span>
                  </div>
                </div>

                {/* Advisory Focus Pillars */}
                <div className="surface-machined p-6 md:p-8 space-y-6 border border-white/10">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-white font-bold">
                      ADVISORY DOMAINS &amp; PORTFOLIO
                    </h3>
                    <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-orange-400">
                      5 CORE PILLARS
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {primaryAdvisor.advisoryFocus.map((focus, idx) => (
                      <div
                        key={focus}
                        className="p-4 bg-white/[0.02] border border-white/5 hover:border-orange-500/40 transition-colors flex items-start gap-3"
                      >
                        <span className="font-mono text-[10px] text-orange-500 font-bold pt-0.5">
                          0{idx + 1}
                        </span>
                        <span className="text-xs font-mono uppercase tracking-[0.1em] text-zinc-200">
                          {focus}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Institutional Background & Career Trajectory */}
                <div className="surface-machined p-6 md:p-8 space-y-6 border border-white/10">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-white font-bold">
                      INSTITUTIONAL PROFILE &amp; RECORD
                    </h3>
                    <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-500">
                      VERIFIED CREDENTIALS
                    </span>
                  </div>

                  <div className="space-y-4">
                    {primaryAdvisor.extendedExperience.map((exp, idx) => (
                      <div key={idx} className="flex items-start gap-4 text-sm text-zinc-300 leading-relaxed">
                        <div className="w-1.5 h-1.5 bg-orange-500 rotate-45 shrink-0 mt-2" />
                        <p>{exp}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* SECTION 3: STRATEGIC MANDATE VIEW */}
        {viewMode === "mandate" && primaryAdvisor && (
          <motion.div
            key="mandate-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="space-y-12"
          >
            {/* Induction Poster Showcase Hero */}
            <div className="surface-machined p-6 md:p-10 border border-white/10 relative overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-orange-500 rotate-45" />
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-500 font-semibold">
                      INDUCTION SCHEMATIC • OFFICIAL RELEASE
                    </span>
                  </div>

                  <h2 className="text-3xl md:text-4xl font-light text-white tracking-tight">
                    Welcome to the Advisory Council:{" "}
                    <span className="font-editorial italic font-normal text-white">
                      Mr. Umakant Pandey
                    </span>
                  </h2>

                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Published across our official channels, commemorating the formal onboarding of Mr. Umakant Pandey
                    into The Quantum Veda leadership structure as Senior Advisor &amp; Senior Consultant.
                  </p>

                  <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsPosterModalOpen(true)}
                      className="px-5 py-3 bg-orange-500 hover:bg-orange-400 text-black font-mono text-[10px] uppercase tracking-[0.2em] font-bold transition-all text-center cursor-pointer"
                    >
                      EXPAND POSTER IN HIGH RESOLUTION &rarr;
                    </button>
                    <a
                      href={primaryAdvisor.posterImage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-3 surface-machined border border-white/10 hover:border-orange-500/50 text-zinc-300 hover:text-white font-mono text-[10px] uppercase tracking-[0.2em] text-center transition-all inline-flex items-center justify-center gap-2"
                    >
                      <span>OPEN RAW ASSET</span>
                      <span>↗</span>
                    </a>
                  </div>
                </div>

                {/* Poster Preview Card */}
                <div
                  onClick={() => setIsPosterModalOpen(true)}
                  className="lg:col-span-7 relative aspect-[4/3] sm:aspect-[16/10] overflow-hidden bg-black/80 border border-white/10 group cursor-pointer"
                >
                  <Image
                    src={primaryAdvisor.posterImage}
                    alt="Official Induction Creative for Mr. Umakant Pandey"
                    fill
                    sizes="(max-width: 1024px) 100vw, 700px"
                    className="object-contain object-center transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-xs">
                    <span className="px-4 py-2 bg-orange-500 text-black font-mono text-[10px] uppercase tracking-[0.2em] font-bold">
                      CLICK TO ENLARGE LIGHTBOX
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Strategic Pillars Grid */}
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-500 font-semibold">
                    THE FOUR GOVERNANCE MANDATES
                  </span>
                  <h3 className="text-2xl font-light text-white tracking-tight">
                    How Advisory Powers the Mission
                  </h3>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  SYSTEM BLUEPRINT
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Mandate 01 */}
                <div className="surface-machined p-6 md:p-8 space-y-4 border border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-400 font-bold">
                      MANDATE 01 • CAPITAL &amp; FUNDS
                    </span>
                    <span className="font-mono text-xs text-zinc-500">01</span>
                  </div>
                  <h4 className="text-xl font-light text-white">Venture Readiness &amp; Capital Structuring</h4>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Structuring early-stage capital formation, investment syndicates, research grant applications,
                    and private aerospace funding rounds to sustain multi-year satellite and propulsion programs.
                  </p>
                  <ul className="text-xs text-zinc-400 font-mono space-y-1 pt-2">
                    <li>• Institutional Pitch Readiness</li>
                    <li>• Capital Allocation Architecture</li>
                    <li>• Venture Network Syndication</li>
                  </ul>
                </div>

                {/* Mandate 02 */}
                <div className="surface-machined p-6 md:p-8 space-y-4 border border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-400 font-bold">
                      MANDATE 02 • FINANCIAL ROADMAP
                    </span>
                    <span className="font-mono text-xs text-zinc-500">02</span>
                  </div>
                  <h4 className="text-xl font-light text-white">Runway Modeling &amp; Unit Economics</h4>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Forecasting hardware R&amp;D costs, mission launch budgets, and educational platform revenue
                    streams to guarantee fiscal discipline and sustainable organizational longevity.
                  </p>
                  <ul className="text-xs text-zinc-400 font-mono space-y-1 pt-2">
                    <li>• Multi-Year Cashflow Projections</li>
                    <li>• Hardware BOM &amp; Manufacturing Economics</li>
                    <li>• Fiscal Discipline &amp; Risk Mitigation</li>
                  </ul>
                </div>

                {/* Mandate 03 */}
                <div className="surface-machined p-6 md:p-8 space-y-4 border border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-400 font-bold">
                      MANDATE 03 • CORPORATE GOVERNANCE
                    </span>
                    <span className="font-mono text-xs text-zinc-500">03</span>
                  </div>
                  <h4 className="text-xl font-light text-white">Institutional Integrity &amp; Compliance</h4>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Establishing rigorous corporate compliance, transparent board governance, intellectual property
                    safeguards, and ethical audit standards that scale alongside Quantum Veda&apos;s growth.
                  </p>
                  <ul className="text-xs text-zinc-400 font-mono space-y-1 pt-2">
                    <li>• Board &amp; Advisory Committee Cadence</li>
                    <li>• Regulatory Compliance &amp; IP Protection</li>
                    <li>• Institutional Entity Architecture</li>
                  </ul>
                </div>

                {/* Mandate 04 */}
                <div className="surface-machined p-6 md:p-8 space-y-4 border border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-400 font-bold">
                      MANDATE 04 • CORPORATE WORLD &amp; STRATEGY
                    </span>
                    <span className="font-mono text-xs text-zinc-500">04</span>
                  </div>
                  <h4 className="text-xl font-light text-white">Enterprise Partnerships &amp; Scale</h4>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Bridging grassroots aerospace engineering with major enterprise players, institutional research
                    labs, and government space ecosystem stakeholders.
                  </p>
                  <ul className="text-xs text-zinc-400 font-mono space-y-1 pt-2">
                    <li>• Corporate Strategic Partnerships</li>
                    <li>• High-Trust Market Positioning</li>
                    <li>• Cross-Sector Consortium Building</li>
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SECTION 4: Institutional Integrity & Cross-Navigation */}
      <footer className="surface-machined p-8 md:p-12 border border-white/10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-white/10 pb-6">
          <div className="space-y-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-orange-500 font-semibold">
              INSTITUTIONAL INTEGRITY
            </span>
            <h3 className="text-2xl font-light text-white tracking-tight">
              Honest governance. <span className="font-editorial italic">Zero simulated prestige</span>.
            </h3>
            <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Every advisor and engineer profiled at The Quantum Veda is actively involved in guiding operations,
              allocating resources, and reviewing mission architecture.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <TransitionLink
              href="/team"
              className="px-5 py-3 surface-machined border border-white/10 hover:border-orange-500/50 text-zinc-300 hover:text-white font-mono text-[10px] uppercase tracking-[0.2em] transition-all"
            >
              MEET THE ENGINEERING CREW &rarr;
            </TransitionLink>
            <TransitionLink
              href="/projects"
              className="px-5 py-3 bg-orange-500 hover:bg-orange-400 text-black font-mono text-[10px] uppercase tracking-[0.2em] font-bold transition-all"
            >
              EXPLORE MISSIONS &rarr;
            </TransitionLink>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 text-[10px] font-mono uppercase tracking-[0.15em] text-zinc-500">
          <span>THE QUANTUM VEDA • ADVISORY COUNCIL REGISTRY</span>
          <span>LOCATION: UTTAR PRADESH &amp; PAN-INDIA</span>
          <span>DOMAIN: QUANTUMVEDA.IN</span>
        </div>
      </footer>

      {/* LIGHTBOX MODAL: PORTALED TO DOCUMENT.BODY & CENTERED IN VIEWPORT */}
      {mounted && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {isPosterModalOpen && (
            <div
              className="fixed inset-0 h-[100dvh] w-screen z-[2147483647] flex items-center justify-center p-3 sm:p-6 md:p-8 overscroll-none touch-none"
              role="dialog"
              aria-modal="true"
              aria-label="Official Induction Creative"
            >
              {/* Full Viewport Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 h-[100dvh] w-screen bg-black/90 backdrop-blur-xl"
                onClick={() => setIsPosterModalOpen(false)}
              />

              {/* Viewport-Centered Modal Shell */}
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 10 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 10 }}
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
                className="relative z-10 surface-machined border border-white/20 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-[0_25px_80px_rgba(0,0,0,0.95)]"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-black/80 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2 h-2 bg-orange-500 rotate-45 shrink-0" />
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-white font-semibold">
                      OFFICIAL INDUCTION • MR. UMAKANT PANDEY
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <a
                      href={primaryAdvisor.posterImage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[10px] uppercase tracking-[0.15em] text-orange-400 hover:text-orange-300 transition-colors inline-flex items-center gap-1"
                    >
                      <span>OPEN RAW</span>
                      <span>↗</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setIsPosterModalOpen(false)}
                      className="w-7 h-7 flex items-center justify-center border border-white/15 hover:border-orange-500 text-zinc-400 hover:text-white transition-colors cursor-pointer font-mono text-xs"
                      aria-label="Close modal"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* Modal Image Body: Clean <img> tag with responsive bounds */}
                <div className="flex-1 w-full p-2 sm:p-4 md:p-6 flex items-center justify-center bg-black/95 overflow-auto min-h-0">
                  <img
                    src={primaryAdvisor.posterImage}
                    alt="Official Induction Creative for Mr. Umakant Pandey"
                    className="max-h-[72vh] max-w-full w-auto h-auto object-contain block mx-auto border border-white/10 shadow-2xl"
                  />
                </div>

                {/* Modal Footer */}
                <div className="px-5 py-2.5 border-t border-white/10 bg-black/80 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.15em] text-zinc-400 shrink-0">
                  <span>PRESS ESC TO CLOSE</span>
                  <span className="text-orange-400 font-semibold">IIT BHU ALUMNI • 18+ YEARS CORPORATE EXPOSURE</span>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
