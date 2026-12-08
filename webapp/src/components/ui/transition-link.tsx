"use client";

import { useRouter } from "next/navigation";
import React, { ReactNode } from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import Link from "next/link";
import { useNavigationState } from "./navigation-loader";

interface TransitionLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * High-performance, zero-latency route link.
 * Activates instant between-state progress overlay and triggers Next.js prefetch.
 */
export function TransitionLink({
  href,
  children,
  className = "",
  ...props
}: TransitionLinkProps) {
  const router = useRouter();
  const { startNavigation } = useNavigationState();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement, MouseEvent>) => {
    // Never block browser default behavior for modifier keys or non-left clicks
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }

    if (props.onClick) {
      props.onClick(e);
    }

    // Instantly trigger between-state loader without blocking execution
    startNavigation(href);
  };

  return (
    <Link
      href={href}
      prefetch={false}
      onClick={handleClick}
      className={className}
      {...props}
    >
      {children}
    </Link>
  );
}

interface TransitionButtonProps extends Omit<HTMLMotionProps<"button">, "onClick"> {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  onClick?: (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => void;
}

export function TransitionButton({
  children,
  className = "",
  onClick,
  ...props
}: TransitionButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
}
