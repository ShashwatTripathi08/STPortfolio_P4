import { useRef } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import type { MotionValue } from 'framer-motion'
import { MOTION } from '../../types/portfolio'

const RULE_SPRING = { stiffness: 180, damping: 28, mass: 0.5 }

const SEAM_TONES = {
  surface: 'var(--bg-surface)',
  deep: 'var(--bg-canvas-deep)',
  inverted: 'var(--bg-inverted)',
  canvas: 'var(--bg-canvas)',
} as const

export type PaperSeamTone = keyof typeof SEAM_TONES

const TORN_EDGE_PATH =
  'M0,26 L38,18 L79,29 L126,12 L168,24 L214,14 L258,28 L302,16 L346,27 L392,10 L438,22 L486,15 L534,29 L578,13 L626,25 L674,17 L718,28 L764,11 L812,23 L860,16 L908,27 L954,14 L1002,25 L1048,12 L1096,24 L1144,18 L1190,28 L1240,15 L1288,26 L1336,14 L1388,24 L1440,17 L1440,42 L0,42 Z'

const TORN_LIP_PATH =
  'M0,26 L38,18 L79,29 L126,12 L168,24 L214,14 L258,28 L302,16 L346,27 L392,10 L438,22 L486,15 L534,29 L578,13 L626,25 L674,17 L718,28 L764,11 L812,23 L860,16 L908,27 L954,14 L1002,25 L1048,12 L1096,24 L1144,18 L1190,28 L1240,15 L1288,26 L1336,14 L1388,24 L1440,17'

interface RegistrationTickProps {
  rotate: MotionValue<number> | number
  opacity: MotionValue<number> | number
}

function RegistrationTick({ rotate, opacity }: RegistrationTickProps): ReactElement {
  return (
    <motion.span
      aria-hidden="true"
      style={{ rotate, opacity }}
      className="relative inline-flex h-3 w-3 shrink-0 items-center justify-center text-ink-muted"
    >
      <span className="absolute h-3 w-px bg-current" />
      <span className="absolute h-px w-3 bg-current" />
    </motion.span>
  )
}

export interface RuledDividerProps {
  className?: string
  label?: string
  index?: string
}

export function RuledDivider({ className = '', label, index }: RuledDividerProps): ReactElement {
  const ref = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 92%', 'start 45%'],
  })
  const smoothProgress = useSpring(scrollYProgress, RULE_SPRING)
  const tickRotate = useTransform(smoothProgress, [0, 1], [0, 90])
  const tickOpacity = useTransform(smoothProgress, [0, 1], [0.32, 0.9])

  const hasCaption = Boolean(index || label)

  return (
    <div ref={ref} className={`w-full overflow-x-clip ${className}`}>
      {hasCaption ? (
        <div className="mb-2.5 flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-index text-ink-muted">
          {index ? <span className="tabular text-ink">{index}</span> : null}
          {index && label ? (
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-ink-muted/60" />
          ) : null}
          {label ? <span>{label}</span> : null}
        </div>
      ) : null}
      <div className="flex items-center gap-3">
        <RegistrationTick rotate={reduced ? 0 : tickRotate} opacity={reduced ? 0.65 : tickOpacity} />
        <div className="relative h-px flex-1 bg-line-hairline">
          <motion.div
            aria-hidden="true"
            style={{
              scaleX: reduced ? 1 : smoothProgress,
              transformOrigin: 'left center',
            }}
            className="absolute inset-0 bg-line-strong will-change-transform"
          />
        </div>
        <RegistrationTick rotate={reduced ? 0 : tickRotate} opacity={reduced ? 0.65 : tickOpacity} />
      </div>
    </div>
  )
}

export interface PaperEdgeSeamProps {
  flip?: boolean
  className?: string
  tone?: PaperSeamTone
}

export function PaperEdgeSeam({
  flip = false,
  className = '',
  tone = 'surface',
}: PaperEdgeSeamProps): ReactElement {
  const ref = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const parallaxY = useTransform(scrollYProgress, [0, 1], flip ? [10, -10] : [-10, 10])
  const fill = SEAM_TONES[tone]

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none relative -my-px w-full overflow-x-clip leading-none ${className}`}
    >
      <motion.div
        style={{
          y: reduced ? 0 : parallaxY,
          transformOrigin: 'center',
        }}
        className="w-full will-change-transform"
      >
        <svg
          viewBox="0 0 1440 42"
          preserveAspectRatio="none"
          className={`block h-7 w-full sm:h-9 md:h-11 ${flip ? '-scale-y-100' : ''}`}
        >
          <path d={TORN_EDGE_PATH} fill={fill} />
          <path
            d={TORN_LIP_PATH}
            fill="none"
            stroke="var(--border-hairline)"
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </motion.div>
    </div>
  )
}

export interface ParallaxLayerProps {
  offset?: number
  className?: string
  children: ReactNode
}

export function ParallaxLayer({
  offset = 28,
  className = '',
  children,
}: ParallaxLayerProps): ReactElement {
  const ref = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset])

  if (reduced) {
    return <div className={className}>{children}</div>
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <motion.div style={{ y }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  )
}

export interface EditorialRevealProps {
  className?: string
  delay?: number
  children: ReactNode
}

export function EditorialReveal({
  className = '',
  delay = 0,
  children,
}: EditorialRevealProps): ReactElement {
  const reduced = useReducedMotion()

  if (reduced) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      initial={{ clipPath: 'inset(0 0 100% 0)', opacity: 0.01, y: 12 }}
      whileInView={{ clipPath: 'inset(0 0 0% 0)', opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.72, delay, ease: MOTION.PAGE_REVEAL_EASE }}
      style={{ willChange: 'clip-path, transform, opacity' }}
    >
      {children}
    </motion.div>
  )
}

interface ScrubWordProps {
  word: string
  progress: MotionValue<number>
  start: number
  end: number
}

function ScrubWord({ word, progress, start, end }: ScrubWordProps): ReactElement {
  const opacity = useTransform(progress, [start, end], [0.18, 1])

  return (
    <motion.span style={{ opacity }} className="inline-block will-change-[opacity]">
      {word}
    </motion.span>
  )
}

export interface ScrollScrubStatementProps {
  text: string
  className?: string
}

export function ScrollScrubStatement({
  text,
  className = '',
}: ScrollScrubStatementProps): ReactElement {
  const ref = useRef<HTMLDivElement | null>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 86%', 'end 46%'],
  })

  const words = text.trim().split(/\s+/).filter(Boolean)

  if (reduced) {
    return (
      <div className={className}>
        <p className="text-balance">{text}</p>
      </div>
    )
  }

  return (
    <div ref={ref} className={`relative overflow-x-clip ${className}`}>
      <p className="sr-only">{text}</p>
      <p aria-hidden="true" className="flex flex-wrap gap-x-[0.28em] gap-y-[0.08em]">
        {words.map((word, index) => {
          const span = 1 / Math.max(words.length, 1)
          const start = Math.max(0, index * span * 0.88)
          const end = Math.min(1, start + Math.max(span * 1.9, 0.14))
          return (
            <ScrubWord
              key={`${word}-${index}`}
              word={word}
              progress={scrollYProgress}
              start={start}
              end={end}
            />
          )
        })}
      </p>
    </div>
  )
}

export interface InvertedBandProps {
  id?: string
  className?: string
  children: ReactNode
}

export function InvertedBand({ id, className = '', children }: InvertedBandProps): ReactElement {
  return (
    <section
      id={id}
      data-inverted-band="true"
      className={`relative w-full overflow-x-clip bg-ink text-canvas ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.055]"
        style={{
          backgroundImage:
            'url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNDAiIGhlaWdodD0iMjQwIj48ZmlsdGVyIGlkPSJuIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iMC44NSIgbnVtT2N0YXZlcz0iMiIgc3RpdGNoVGlsZXM9InN0aXRjaCIvPjxmZUNvbG9yTWF0cml4IHR5cGU9InNhdHVyYXRlIiB2YWx1ZXM9IjAiLz48L2ZpbHRlcj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWx0ZXI9InVybCgjbikiLz48L3N2Zz4=")',
          backgroundSize: '240px 240px',
        }}
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[var(--page-gutter)] top-5 inline-flex h-3.5 w-3.5 items-center justify-center opacity-35"
      >
        <span className="absolute h-3.5 w-px bg-current" />
        <span className="absolute h-px w-3.5 bg-current" />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-[var(--page-gutter)] top-5 inline-flex h-3.5 w-3.5 items-center justify-center opacity-35"
      >
        <span className="absolute h-3.5 w-px bg-current" />
        <span className="absolute h-px w-3.5 bg-current" />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-5 left-[var(--page-gutter)] inline-flex h-3.5 w-3.5 items-center justify-center opacity-35"
      >
        <span className="absolute h-3.5 w-px bg-current" />
        <span className="absolute h-px w-3.5 bg-current" />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-5 right-[var(--page-gutter)] inline-flex h-3.5 w-3.5 items-center justify-center opacity-35"
      >
        <span className="absolute h-3.5 w-px bg-current" />
        <span className="absolute h-px w-3.5 bg-current" />
      </span>

      <div className="relative z-10">{children}</div>
    </section>
  )
}
