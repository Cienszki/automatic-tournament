// src/lib/animations.ts
// Framer Motion presets that are still used: the creator page's entrance (fadeInUp) and the rows of
// the division table (listItem). The other presets of this file were never imported and went in WP-70.

import { Variants, Transition } from 'framer-motion';

const TRANSITIONS = {
  // Fast and snappy for micro-interactions
  fast: {
    type: 'spring',
    stiffness: 400,
    damping: 30,
  } as Transition,

  // Default transition - balanced
  default: {
    type: 'spring',
    stiffness: 260,
    damping: 25,
  } as Transition,
} as const;

export const fadeInUp: Variants = {
  hidden: {
    opacity: 0,
    y: 20,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: TRANSITIONS.default,
  },
  exit: {
    opacity: 0,
    y: -10,
    transition: TRANSITIONS.fast,
  },
};

/**
 * List item animations - use with stagger containers
 */
export const listItem: Variants = {
  hidden: {
    opacity: 0,
    y: 20,
    scale: 0.95,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: TRANSITIONS.default,
  },
  exit: {
    opacity: 0,
    y: -10,
    scale: 0.98,
    transition: TRANSITIONS.fast,
  },
};
