'use client'
import { MotionConfig } from 'motion/react'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: [0.2, 0.7, 0.2, 1], duration: 0.7 }}>
      {children}
    </MotionConfig>
  )
}
