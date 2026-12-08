"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { navLinks } from "@/lib/site-data";
import Image from "next/image";
import { TransitionLink } from "@/components/ui/transition-link";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";
import { UserButton } from "@/components/auth/user-button";
import { useScrollLock } from "@/hooks/use-scroll-lock";

// Magnetic effect wrapper
function MagneticItem({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  
  const springX = useSpring(x, { stiffness: 150, damping: 15, mass: 0.1 });
  const springY = useSpring(y, { stiffness: 150, damping: 15, mass: 0.1 });

  const handleMouse = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const { clientX, clientY } = e;
    const { height, width, left, top } = ref.current.getBoundingClientRect();
    const middleX = clientX - (left + width / 2);
    const middleY = clientY - (top + height / 2);
    x.set(middleX * 0.2); // Adjust multiplier for strength
    y.set(middleY * 0.2);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      animate={{ x: 0, y: 0 }}
      style={{ x: springX, y: springY }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileExploreOpen, setIsMobileExploreOpen] = useState(false);
  const [isDesktopExploreOpen, setIsDesktopExploreOpen] = useState(false);

  useEffect(() => {
    function onScroll() {
      setIsScrolled(window.scrollY > 20);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Universal scroll lock when mobile menu is open (pauses Lenis, locks html/body, isolates boundaries)
  useScrollLock(isMobileMenuOpen);

  // Close mobile menu on Escape key press
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  // Close menus on route change
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMobileMenuOpen(false);
    setIsMobileExploreOpen(false);
    setIsDesktopExploreOpen(false);
  }, [pathname]);

  const primaryLabels = ["Home", "Mission Vikram", "Events", "Team", "Contact"];
  const primaryLinks = navLinks.filter(l => primaryLabels.includes(l.label));
  const secondaryLinks = navLinks.filter(l => !primaryLabels.includes(l.label));
  const isExploreActive = secondaryLinks.some((l) =>
    l.href === "/" ? pathname === l.href : pathname.startsWith(l.href)
  );

  // If mobile menu is opened while on an explore route, auto-expand Explore accordion
  useEffect(() => {
    if (isMobileMenuOpen && isExploreActive) {
      setIsMobileExploreOpen(true);
    }
  }, [isMobileMenuOpen, isExploreActive]);

  // Suppress public navigation header on secret admin panel
  if (pathname?.includes("qv-adm")) {
    return null;
  }

  return (
    <>
      <header
        className={`sticky top-0 w-full transition-all duration-500 ${
          isMobileMenuOpen ? "z-[60]" : "z-50"
        } ${
          isScrolled || isMobileMenuOpen
            ? "bg-black/80 backdrop-blur-xl border-b border-white/5 shadow-[0_1px_20px_rgba(0,0,0,0.5)]"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="w-full flex items-center justify-between px-4 md:px-8 py-4 lg:py-5">
          <TransitionLink href="/" className="flex items-center gap-3 group rounded-none z-50">
            <MagneticItem>
              <div className="relative w-12 h-12 overflow-hidden rounded-full border border-white/10 flex items-center justify-center bg-black/50 group-hover:border-orange-500/50 transition-colors duration-500">
                <Image 
                  src="/images/logo.png" 
                  alt="The Quantum Veda Logo" 
                  width={64} 
                  height={64} 
                  className="absolute w-full h-full object-cover scale-110 group-hover:scale-100 transition-transform duration-700 ease-out"
                  priority
                />
              </div>
            </MagneticItem>
            <div className="hidden sm:flex flex-col">
              <span className="text-[11px] lg:text-[13px] uppercase tracking-[0.25em] text-white font-medium group-hover:text-orange-500 transition-colors duration-500">
                The Quantum Veda
              </span>
              <span className="text-[9px] uppercase tracking-[0.3em] text-gray-500 group-hover:text-orange-500/70 transition-colors duration-500">
                Digital Experience
              </span>
            </div>
          </TransitionLink>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-6 lg:gap-10 text-[11px] lg:text-[12px] uppercase tracking-[0.2em] font-mono relative">
            {primaryLinks.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

              return (
                <MagneticItem key={item.href}>
                  <div className="relative px-2 py-2">
                    <TransitionLink
                      href={item.href}
                      className="relative z-10 block group flex items-center"
                    >
                      {/* Sci-Fi Active Diamond Marker */}
                      {isActive && (
                        <motion.div
                          layoutId="active-marker"
                          className="absolute -left-4 w-1.5 h-1.5 bg-orange-500 rotate-45 pointer-events-none"
                          transition={{ type: "spring", stiffness: 300, damping: 25 }}
                        />
                      )}

                      <span className={`transition-colors duration-300 pointer-events-none ${
                        isActive ? "text-white font-bold" : "text-gray-400 group-hover:text-orange-400"
                      }`}>
                        {item.label}
                      </span>
                      
                      {/* Minimalist Hover Underline */}
                      <span className="absolute -bottom-1 left-0 w-full h-[1px] bg-orange-500/50 scale-x-0 group-hover:scale-x-100 origin-right transition-transform duration-300 pointer-events-none" />
                    </TransitionLink>
                  </div>
                </MagneticItem>
              );
            })}

            {/* Explore Dropdown */}
            <div
              className="relative px-2 py-2"
              onMouseEnter={() => setIsDesktopExploreOpen(true)}
              onMouseLeave={() => setIsDesktopExploreOpen(false)}
            >
              <button
                type="button"
                onClick={() => setIsDesktopExploreOpen((prev) => !prev)}
                className={`relative z-10 group flex items-center gap-1.5 transition-colors duration-300 uppercase tracking-widest text-xs font-mono cursor-pointer ${
                  isExploreActive
                    ? "text-white font-bold"
                    : isDesktopExploreOpen
                      ? "text-orange-400"
                      : "text-gray-400 hover:text-orange-400"
                }`}
                aria-haspopup="true"
                aria-expanded={isDesktopExploreOpen}
              >
                {/* Sci-Fi Active Diamond Marker */}
                {isExploreActive && (
                  <motion.div
                    layoutId="active-marker"
                    className="absolute -left-4 w-1.5 h-1.5 bg-orange-500 rotate-45 pointer-events-none"
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  />
                )}

                <span className={isExploreActive ? "text-white font-bold" : ""}>
                  Explore
                </span>
                <span className={`text-[9px] transition-transform duration-200 inline-block ${isDesktopExploreOpen ? "rotate-180" : ""}`}>
                  ▼
                </span>

                {/* Minimalist Hover Underline */}
                <span className="absolute -bottom-1 left-0 w-full h-[1px] bg-orange-500/50 scale-x-0 group-hover:scale-x-100 origin-right transition-transform duration-300 pointer-events-none" />
              </button>

              <div
                className={`absolute top-full left-1/2 -translate-x-1/2 pt-2 w-48 transition-all duration-200 z-50 ${
                  isDesktopExploreOpen
                    ? "opacity-100 visible translate-y-0 pointer-events-auto"
                    : "opacity-0 invisible translate-y-2 pointer-events-none"
                }`}
              >
                <div className="bg-black/95 backdrop-blur-xl border border-white/10 p-1 shadow-2xl shadow-black/80">
                  {secondaryLinks.map((item) => {
                    const isActive = pathname.startsWith(item.href);
                    return (
                      <TransitionLink
                        key={item.href}
                        href={item.href}
                        onClick={() => setIsDesktopExploreOpen(false)}
                        className={`px-4 py-2.5 text-[11px] transition-colors duration-200 flex items-center justify-between ${
                          isActive
                            ? "text-orange-500 bg-white/5 font-semibold"
                            : "text-gray-400 hover:text-white hover:bg-white/5"
                        }`}
                      >
                        <span>{item.label}</span>
                        {isActive && (
                          <span className="w-1.5 h-1.5 bg-orange-500 rotate-45" />
                        )}
                      </TransitionLink>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Desktop Auth Button */}
            <MagneticItem>
              <UserButton className="ml-4" />
            </MagneticItem>
          </nav>

          {/* Mobile Nav Toggle */}
          <MagneticItem className="lg:hidden">
            <button
              className="p-3 text-gray-400 hover:text-orange-500 transition-colors relative z-[60] group flex items-center justify-center rounded-none bg-black/20 border border-white/5 hover:border-orange-500/30"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-expanded={isMobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              {/* Tech Rings */}
              <motion.div 
                className={`absolute inset-0 rounded-none border border-orange-500/20 ${
                  isMobileMenuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                }`}
                animate={
                  isMobileMenuOpen 
                    ? { rotate: 360, scale: 1.1 } 
                    : { rotate: 0, scale: 1 }
                }
                whileHover={!isMobileMenuOpen ? { rotate: 90, scale: 1.15 } : undefined}
                transition={
                  isMobileMenuOpen 
                    ? { duration: 3, repeat: Infinity, ease: "linear" } 
                    : { duration: 0.7, ease: "easeInOut" }
                }
              />

              <motion.svg
                className="w-6 h-6 relative z-10 transition-transform duration-300 group-hover:scale-90"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                animate={isMobileMenuOpen ? "open" : "closed"}
              >
                {isMobileMenuOpen ? (
                  <motion.path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <motion.path strokeLinecap="square" strokeLinejoin="miter" strokeWidth={1.5} d="M4 7h16M4 12h10M4 17h16" />
                )}
              </motion.svg>
            </button>
          </MagneticItem>
        </div>
      </header>

      {/* Mobile Nav Overlay — Staggered Tech Reveal */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              data-lenis-prevent
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 z-[55] bg-black/80 backdrop-blur-lg lg:hidden overscroll-none touch-none"
            />

            <motion.div
              initial={{ opacity: 0, clipPath: "circle(0% at 100% 0%)" }}
              animate={{ opacity: 1, clipPath: "circle(150% at 100% 0%)" }}
              exit={{ opacity: 0, clipPath: "circle(0% at 100% 0%)" }}
              transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
              data-lenis-prevent
              className="fixed inset-0 z-[56] lg:hidden flex flex-col px-6 overflow-y-auto overflow-x-hidden pt-20 pb-16 bg-[#0a0a0b] no-scrollbar overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              style={{
                scrollbarWidth: "none",
                msOverflowStyle: "none",
              }}
            >
              <nav className="relative flex flex-col space-y-4 sm:space-y-6 z-10 py-4">
                {/* Auth Button at top of mobile menu */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1, duration: 0.5 }}
                  className="mb-6 flex justify-center w-full"
                >
                  <UserButton className="w-full text-sm" />
                </motion.div>

                {primaryLinks.map((item, i) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === item.href
                      : pathname.startsWith(item.href);

                  return (
                    <motion.div
                      key={item.href}
                      initial={{ y: 50, opacity: 0, rotateX: 30 }}
                      animate={{ y: 0, opacity: 1, rotateX: 0 }}
                      exit={{ y: -30, opacity: 0, transition: { duration: 0.2 } }}
                      transition={{ delay: (i + 1) * 0.1, duration: 0.6, type: "spring", bounce: 0.4 }}
                      style={{ transformPerspective: 1000 }}
                    >
                      <TransitionLink
                        href={item.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`group flex items-center justify-between text-2xl uppercase tracking-[0.2em] font-mono border-b pb-4 ${
                          isActive
                            ? "border-orange-500/50 text-white"
                            : "border-white/10 text-gray-500 hover:text-white hover:border-white/30"
                        } transition-colors duration-500`}
                      >
                        <span className="flex items-center gap-4">
                          <span className={`text-[10px] ${isActive ? 'text-orange-500' : 'text-gray-700'}`}>0{i + 1}</span>
                          {item.label}
                        </span>
                        
                        {isActive && (
                          <motion.span 
                            layoutId="mobile-active"
                            className="text-orange-500 text-sm whitespace-nowrap flex-shrink-0 ml-4 font-mono font-bold"
                          >
                            Active
                          </motion.span>
                        )}
                        {!isActive && (
                          <span className="text-gray-700 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 -translate-x-4 group-hover:translate-x-0 transform whitespace-nowrap flex-shrink-0 ml-4">
                            &rarr;
                          </span>
                        )}
                      </TransitionLink>
                    </motion.div>
                  );
                })}

                {/* Explore Accordion */}
                <motion.div
                  initial={{ y: 50, opacity: 0, rotateX: 30 }}
                  animate={{ y: 0, opacity: 1, rotateX: 0 }}
                  transition={{ delay: (primaryLinks.length + 1) * 0.1, duration: 0.6, type: "spring" }}
                  style={{ transformPerspective: 1000 }}
                  className={`border-b pb-4 transition-colors duration-500 ${
                    isExploreActive ? "border-orange-500/50" : "border-white/10"
                  }`}
                >
                  <button
                    onClick={() => setIsMobileExploreOpen(!isMobileExploreOpen)}
                    className={`w-full flex items-center justify-between text-2xl uppercase tracking-[0.2em] font-mono transition-colors duration-500 ${
                      isExploreActive ? "text-white" : "text-gray-500 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-4">
                      <span className={`text-[10px] ${isExploreActive ? "text-orange-500 font-semibold" : "text-gray-700"}`}>
                        0{primaryLinks.length + 1}
                      </span>
                      Explore
                    </span>
                    <div className="flex items-center gap-4">
                      {isExploreActive && (
                        <motion.span
                          layoutId="mobile-active"
                          className="text-orange-500 text-sm whitespace-nowrap flex-shrink-0 font-mono font-bold"
                        >
                          Active
                        </motion.span>
                      )}
                      <span className={`transform transition-transform duration-300 text-lg ${isMobileExploreOpen ? "rotate-180" : ""}`}>
                        ↓
                      </span>
                    </div>
                  </button>

                  <AnimatePresence>
                    {isMobileExploreOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden mt-6 flex flex-col space-y-4 pl-[3.25rem]"
                      >
                        {secondaryLinks.map((item) => {
                          const isSubActive = pathname.startsWith(item.href);
                          return (
                            <TransitionLink
                              key={item.href}
                              href={item.href}
                              onClick={() => setIsMobileMenuOpen(false)}
                              className={`text-lg uppercase tracking-[0.2em] font-mono transition-colors block py-2 flex items-center justify-between pr-4 ${
                                isSubActive
                                  ? "text-orange-500 font-semibold"
                                  : "text-gray-400 hover:text-orange-500"
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                {isSubActive && (
                                  <span className="w-1.5 h-1.5 bg-orange-500 rotate-45 inline-block" />
                                )}
                                {item.label}
                              </span>
                              {isSubActive && (
                                <span className="text-[10px] text-orange-500/80 font-mono tracking-widest uppercase">
                                  CURRENT
                                </span>
                              )}
                            </TransitionLink>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
