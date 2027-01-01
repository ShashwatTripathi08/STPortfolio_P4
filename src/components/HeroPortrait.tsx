import { useState } from 'react'
import type { ReactElement } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { HalftoneReveal } from './ui/HalftoneReveal'
import { HERO_COPY, PORTRAIT_ASSETS } from '../data/portfolioData'
import { usePointerFine } from '../hooks/usePointerFine'
import { useSiteReady } from '../hooks/useSiteReady'
import { MOTION } from '../types/portfolio'

export interface HeroPortraitProps {
  className?: string
}

export function HeroPortrait({ className = '' }: HeroPortraitProps): ReactElement {
  const ready = useSiteReady()
  const pointerFine = usePointerFine()
  const reduceMotion = useReducedMotion()
  const [locked, setLocked] = useState<boolean>(false)

  return (
    <motion.figure
      className={'relative m-0 w-full ' + className}
      initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
      animate={{ clipPath: ready ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)' }}
      transition={{ duration: 1.1, ease: MOTION.CURTAIN_EASE, delay: 0.15 }}
    >
      <div className="relative aspect-[762/818] w-full overflow-hidden">
        <HalftoneReveal
          src={PORTRAIT_ASSETS.primary}
          alt={HERO_COPY.portraitAlt}
          lockedReveal={locked}
          onLockedChange={setLocked}
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'linear-gradient(to top, var(--bg-canvas) 0%, transparent 12%)' }}
        />
        {!pointerFine ? (
          <button
            type="button"
            onClick={() => setLocked((current) => !current)}
            onPointerDown={(event) => event.stopPropagation()}
            onPointerUp={(event) => event.stopPropagation()}
            aria-pressed={locked}
            aria-label={locked ? 'Restore halftone veil' : 'Reveal portrait photo'}
            className="absolute bottom-3 left-3 z-10 inline-flex min-h-[32px] items-center gap-2 whitespace-nowrap rounded-full border border-line-strong/80 bg-canvas/80 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink backdrop-blur-md transition-transform duration-150 active:scale-[0.96]"
          >
            <motion.span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-ink"
              animate={
                reduceMotion || locked
                  ? { opacity: 1, scale: 1 }
                  : { opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }
              }
              transition={
                reduceMotion || locked
                  ? { duration: 0.2 }
                  : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
              }
            />
            <span>{locked ? 'TAP TO VEIL' : 'TAP TO REVEAL'}</span>
          </button>
        ) : null}
      </div>
    </motion.figure>
  )
}