"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";

export const MotionDiv = motion.div;

export function ScrollReveal({
  children,
  delay = 0,
  className = "",
  distance = 40,
  duration = 1.0,
  blur = true
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  distance?: number;
  duration?: number;
  blur?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: distance, filter: blur ? "blur(12px)" : "none" }}
      whileInView={{ opacity: 1, y: 0, filter: blur ? "blur(0px)" : "none" }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration, ease: [0.22, 1, 0.36, 1], delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PageTransition({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(10px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HoverCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      whileHover={{ y: -5, scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
