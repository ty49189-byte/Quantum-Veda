"use client";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import React from "react";

import { HTMLMotionProps } from "framer-motion";

export interface MagneticButtonProps extends React.HTMLAttributes<HTMLElement> {
  children?: React.ReactNode;
  className?: string;
  as?: "button" | "div";
}

export function MagneticButton({ children, className = "", as = "button", ...props }: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 400, damping: 25 });
  const springY = useSpring(y, { stiffness: 400, damping: 25 });
  
  const maskX = useMotionValue(50);
  const maskY = useMotionValue(50);

  function onMouseMove(e: React.MouseEvent) {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set((e.clientX - centerX) * 0.15);
    y.set((e.clientY - centerY) * 0.15);
    maskX.set(((e.clientX - rect.left) / rect.width) * 100);
    maskY.set(((e.clientY - rect.top) / rect.height) * 100);
  }

  function onMouseLeave() {
    x.set(0); y.set(0);
  }

  const MotionComponent = as === "div" ? motion.div : motion.button;

  return (
    <MotionComponent
      ref={ref as any}
      style={{ x: springX, y: springY }}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className={`relative btn-sharp bg-white text-black px-8 py-4 overflow-hidden group select-none cursor-pointer ${className}`}
      {...(props as any)}
    >
      <motion.div 
        className="absolute inset-0 bg-[var(--color-plasma-orange)] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ transformOrigin: "left" }}
      />
      <motion.div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
        style={{
          background: useTransform(
            [maskX, maskY],
            ([mx, my]: number[]) => `radial-gradient(300px circle at ${mx}% ${my}%, rgba(6,182,214,0.15), transparent 70%)`
          )
        }}
      />
      <span className="relative z-10 group-hover:text-white transition-colors duration-300 flex items-center justify-center gap-2">
        {children}
      </span>
    </MotionComponent>
  );
}
