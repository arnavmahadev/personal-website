'use client'

import { MotionConfig } from 'framer-motion'

// Framer Motion animations follow the visitor's reduced-motion setting: movement is
// dropped and only fades remain.
export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
