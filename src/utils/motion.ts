import type { Transition, Variants } from 'motion/react';

/**
 * Shared spring physics and easing presets for Pour-Over Companion.
 * Tuned for a tactile, precision-instrument feel (heavy yet responsive).
 */
export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_SMOOTH: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
  mass: 0.9,
};

export const SPRING_BOUNCY: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 22,
  mass: 0.75,
};

export const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Directional page transition variants.
 * custom > 0 = forward navigation (slide in from right)
 * custom < 0 = backward navigation (slide in from left)
 * custom === 0 = neutral fade + gentle lift
 */
export const pageTransitionVariants: Variants = {
  initial: (direction: number = 0) => ({
    opacity: 0,
    x: direction > 0 ? 22 : direction < 0 ? -22 : 0,
    y: direction === 0 ? 10 : 0,
    scale: direction === 0 ? 0.99 : 1,
  }),
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.34,
      ease: EASE_OUT_EXPO,
    },
  },
  exit: (direction: number = 0) => ({
    opacity: 0,
    x: direction > 0 ? -16 : direction < 0 ? 16 : 0,
    y: direction === 0 ? -6 : 0,
    transition: {
      duration: 0.2,
      ease: EASE_SMOOTH,
    },
  }),
};

/**
 * Staggered list / section container
 */
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.04,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.42,
      ease: EASE_OUT_EXPO,
    },
  },
};

export const tabContentVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.16, ease: EASE_SMOOTH },
  },
};
