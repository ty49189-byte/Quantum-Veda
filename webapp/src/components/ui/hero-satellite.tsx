"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Next.js SSR and Three.js Canvas do not mix well because WebGL requires the browser window.
// Dynamically importing the Canvas component with ssr: false completely solves hydration
// mismatch errors, clipping from initial zero-height, and "window is not defined" errors.
const HeroSatelliteCanvas = dynamic(
  () => import("./hero-satellite-canvas"),
  { ssr: false }
);

export function HeroSatellite() {
  const [isDesktop, setIsDesktop] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [interactionEl, setInteractionEl] = useState<HTMLElement | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    handleResize(); // Set immediately on mount
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Avoid rendering the wrapper until client-side hydration is complete
  if (!mounted) return <div className="w-full h-full" />;

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* 1. Bleed Canvas: Canvas bleeds beyond the container via negative insets to eliminate edge clipping */}
      <div className="absolute -inset-16 sm:-inset-20 lg:-inset-24 pointer-events-none overflow-visible">
        <HeroSatelliteCanvas isDesktop={isDesktop} interactionElement={interactionEl} />
      </div>

      {/* 2. Hitbox (+10% larger): captures drag and inspection gestures exclusively around the satellite */}
      <div
        ref={(el) => setInteractionEl(el)}
        aria-label="Interactive 3D Satellite - Drag to inspect"
        role="region"
        className="relative z-10 w-36 h-36 sm:w-44 sm:h-44 md:w-48 md:h-48 lg:w-52 lg:h-52 rounded-full cursor-grab active:cursor-grabbing touch-none select-none pointer-events-auto"
      />
    </div>
  );
}
