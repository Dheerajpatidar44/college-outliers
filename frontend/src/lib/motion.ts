import type { Transition, Variants } from "motion/react";

export const SNAPPY_EASE = [0.22, 1, 0.36, 1] as const;

export const DRAWER_SPRING: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 36,
  mass: 0.9,
};

export const TAB_SPRING: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 34,
};

export const MODAL_TRANSITION: Transition = {
  duration: 0.2,
  ease: SNAPPY_EASE,
};

export const BACKDROP_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.18 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
};

export const MODAL_VARIANTS: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: MODAL_TRANSITION,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 8,
    transition: { duration: 0.15, ease: SNAPPY_EASE },
  },
};

export const DRAWER_RIGHT_VARIANTS: Variants = {
  hidden: { x: "100%" },
  visible: { x: 0, transition: DRAWER_SPRING },
  exit: { x: "100%", transition: { duration: 0.2, ease: SNAPPY_EASE } },
};

export const FADE_UP_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: (index = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.22,
      delay: Math.min(index * 0.04, 0.2),
      ease: SNAPPY_EASE,
    },
  }),
};
