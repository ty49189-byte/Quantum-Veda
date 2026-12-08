"use client";

import { usePathname } from "next/navigation";
import { contactChannels } from "@/lib/site-data";
import { TransitionLink } from "@/components/ui/transition-link";
import { openConsentModal } from "@/lib/consent";

export function SiteFooter() {
  const pathname = usePathname();

  // Suppress public footer on secret admin panel
  if (pathname?.includes("qv-adm")) {
    return null;
  }
  return (
    <footer className="mt-auto border-t border-white/10 bg-black text-white relative overflow-hidden flex flex-col justify-center">
      {/* Top Gradient Accent */}
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[var(--plasma-orange)] to-transparent opacity-50 z-10" />
      
      <div className="w-full px-3 md:px-4 lg:px-5 py-4 relative z-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-6">
            <h2 className="text-sm font-bold tracking-widest uppercase">
              THE QUANTUM VEDA
            </h2>
          </div>

          <div className="flex items-center gap-x-6 text-[9px] uppercase tracking-[0.2em] font-mono text-gray-500">
            {contactChannels.map((channel) => (
              <a
                key={channel.label}
                href={channel.href}
                className="hover:text-orange-400 transition-colors duration-300 flex items-center gap-2 group"
                target={channel.href.startsWith("http") ? "_blank" : undefined}
                rel={channel.href.startsWith("http") ? "noopener noreferrer" : undefined}
              >
                <span>{channel.label}</span>
                <span className="opacity-0 group-hover:opacity-100 transform -translate-x-2 group-hover:translate-x-0 transition-all duration-300 text-orange-500">
                  ↗
                </span>
              </a>
            ))}
          </div>

        </div>
        
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[9px] text-gray-600 font-mono uppercase tracking-[0.1em]">
          <p>&copy; {new Date().getFullYear()} The Quantum Veda. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <TransitionLink href="/terms-and-conditions" className="hover:text-gray-300 transition-colors">Terms & Conditions</TransitionLink>
            <span className="hidden sm:inline">|</span>
            <TransitionLink href="/return-policy" className="hover:text-gray-300 transition-colors">Return Policy</TransitionLink>
            <span className="hidden sm:inline">|</span>
            <TransitionLink href="/refund-policy" className="hover:text-gray-300 transition-colors">Refund Policy</TransitionLink>
            <span className="hidden sm:inline">|</span>
            <TransitionLink href="/privacy-policy" className="hover:text-gray-300 transition-colors">Privacy Policy</TransitionLink>
            <span className="hidden sm:inline">|</span>
            <TransitionLink href="/cookie-policy" className="hover:text-gray-300 transition-colors">Cookie Policy</TransitionLink>
            <span className="hidden sm:inline">|</span>
            <button
              type="button"
              onClick={openConsentModal}
              className="hover:text-orange-400 transition-colors cursor-pointer uppercase"
            >
              Cookie Preferences
            </button>
            <span className="hidden sm:inline">|</span>
            <TransitionLink href="/disclaimer" className="hover:text-gray-300 transition-colors">Disclaimer</TransitionLink>
            <span className="hidden sm:inline">|</span>
            <TransitionLink href="/advisors" className="hover:text-orange-400 transition-colors">Advisors</TransitionLink>
            <span className="hidden sm:inline">|</span>
            <TransitionLink href="/about" className="hover:text-gray-300 transition-colors">About</TransitionLink>
            <span className="hidden sm:inline">|</span>
            <TransitionLink href="/contact" className="hover:text-gray-300 transition-colors">Contact</TransitionLink>
          </div>
        </div>
        <div className="mt-2 text-center text-[9px] text-zinc-600 font-mono uppercase tracking-[0.1em]">
          <span>Aerospace Systems &amp; Space Research</span>
        </div>
      </div>
    </footer>
  );
}
