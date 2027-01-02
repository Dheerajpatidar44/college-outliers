"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SNAPPY_EASE } from "@/lib/motion";

function getNavIndex(pathname: string, navHrefs: string[]): number {
  const exactIdx = navHrefs.indexOf(pathname);
  if (exactIdx !== -1) return exactIdx;
  return navHrefs.findIndex((href, i) => i > 0 && pathname.startsWith(href));
}

export function PageTransition({
  pathname,
  navHrefs,
  children,
}: {
  pathname: string;
  navHrefs: string[];
  children: React.ReactNode;
}) {
  const shouldReduceMotion = useReducedMotion();
  const currentIndex = getNavIndex(pathname, navHrefs);
  const [state, setState] = useState({
    pathname,
    index: currentIndex,
    direction: 1,
  });

  if (state.pathname !== pathname) {
    const nextDirection =
      state.index >= 0 && currentIndex >= 0 && currentIndex !== state.index
        ? currentIndex > state.index
          ? 1
          : -1
        : 1;
    setState({
      pathname,
      index: currentIndex,
      direction: nextDirection,
    });
  }

  return (
    <motion.div
      key={pathname}
      initial={
        shouldReduceMotion
          ? false
          : { opacity: 0.2, x: state.direction * 32 }
      }
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.28, ease: SNAPPY_EASE }}
      className="min-w-0"
    >
      {children}
    </motion.div>
  );
}
