"use client";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ScrollReveal } from "@/components/primitives/scroll-reveal";

export function AboutViewport({ story, pillars }: { story: { title: string, body: string }, pillars: { title: string, detail: string }[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: containerRef, offset: ["start start", "end end"] });
  const originOpacity = useTransform(scrollYProgress, [0, 0.33, 0.34], [1, 1, 0]);
  const structuralOpacity = useTransform(scrollYProgress, [0.33, 0.35, 0.66, 0.68], [0, 1, 1, 0]);
  const trajectoryOpacity = useTransform(scrollYProgress, [0.66, 0.68, 1], [0, 1, 1]);
  const pathLength = useTransform(scrollYProgress, [0.66, 1], [0, 1]);

  return (
    <div ref={containerRef} className="grid lg:grid-cols-12 gap-0 max-w-[1400px] mx-auto px-4 lg:px-8">
      <div className="order-first lg:order-none lg:col-span-5 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] flex items-center justify-center py-8 lg:py-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-black">
        <div className="relative w-[280px] h-[280px] lg:w-[360px] lg:h-[360px] glass-panel rounded-none flex items-center justify-center overflow-hidden">
          <motion.svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full p-8 text-white/20 stroke-current fill-none" style={{ opacity: originOpacity }}>
            <circle cx="50" cy="50" r="42" strokeWidth="0.5" strokeDasharray="4 4" />
            <circle cx="50" cy="50" r="18" strokeWidth="0.7" />
            <path d="M50 8 L50 92 M8 50 L92 50" strokeWidth="0.3" />
            <text x="50" y="95" textAnchor="middle" fontSize="3" fontFamily="monospace" fill="currentColor" stroke="none">ORIGIN</text>
          </motion.svg>
          <motion.svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full p-8 text-orange-500/30 stroke-current fill-none" style={{ opacity: structuralOpacity }}>
            <rect x="18" y="18" width="64" height="64" strokeWidth="0.7" />
            <path d="M18 18 C 35 10, 65 10, 82 18 M18 82 C 35 90, 65 90, 82 82" strokeWidth="0.5" />
            <path d="M50 18 L50 82 M18 50 L82 50" strokeWidth="0.3" />
            <circle cx="50" cy="50" r="2" fill="currentColor" stroke="none" />
          </motion.svg>
          <motion.svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full p-6 text-[var(--color-plasma-orange)] stroke-current fill-none" style={{ opacity: trajectoryOpacity }}>
            <motion.path d="M10 70 Q 30 20, 50 50 T 90 30" strokeWidth="0.6" fill="none" style={{ pathLength }} />
            <motion.path d="M10 80 Q 40 40, 60 60 T 90 50" strokeWidth="0.4" opacity="0.6" fill="none" style={{ pathLength }} />
            <circle cx="50" cy="50" r="1.5" fill="currentColor" stroke="none" />
          </motion.svg>
        </div>
      </div>
      <div className="lg:col-span-7 lg:pl-10 py-8 lg:py-12 space-y-16">
        <ScrollReveal>
          <h1 className="text-[28px] lg:text-[42px] font-semibold tracking-tighter leading-none text-white">{story.title}</h1>
          <p className="mt-4 text-[14px] leading-relaxed text-white/60">{story.body}</p>
        </ScrollReveal>
        <div className="space-y-6">
          <div className="text-[10px] font-mono tracking-[0.2em] text-white/30">CORE PILLARS</div>
          {pillars.map((p: { title: string, detail: string }, i: number) => (
            <ScrollReveal key={i} delay={i * 0.05}>
              <div className="glass-panel rounded-none p-6">
                <div className="text-[11px] font-mono tracking-widest text-[var(--color-plasma-orange)]">0{i + 1} {p.title}</div>
                <p className="mt-2 text-[13px] leading-relaxed text-white/70">{p.detail}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </div>
  );
}
