"use client";

import React from "react";

interface HeroBackgroundProps {
  videoSrc?: string;
  fallbackImage: string;
  opacity?: number;
  objectPosition?: string;
}

/**
 * Production-ready Hero Background component.
 * Conditionally renders a video only if a source is provided to avoid empty <source> network errors.
 * Gracefully falls back to a high-res static image overlay.
 */
export function HeroBackground({ 
  videoSrc, 
  fallbackImage, 
  opacity = 80,
  objectPosition = "50% 90%" 
}: HeroBackgroundProps) {
  return (
    <div className="absolute top-0 left-0 w-full h-full min-h-screen overflow-hidden bg-black z-0 pointer-events-none select-none">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black z-10 pointer-events-none" />
      
      {videoSrc ? (
        <video 
          autoPlay 
          loop 
          muted 
          playsInline 
          poster={fallbackImage}
          className="w-full h-full object-cover"
          style={{ opacity: opacity / 100, objectPosition }}
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      ) : (
        <div 
          className="w-full h-full bg-no-repeat bg-cover"
          style={{ 
            backgroundImage: `url('${fallbackImage}')`,
            backgroundPosition: objectPosition,
            opacity: opacity / 100
          }}
        />
      )}
    </div>
  );
}
