import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactElement } from 'react'
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { EditorialReveal, InvertedBand, PaperEdgeSeam } from '../editorial/SectionPrimitives'
import { usePointerFine } from '../../hooks/usePointerFine'

interface PrincipleItem {
  index: string
  title: string
  summary: string
  detail: string
}

const PRINCIPLES: PrincipleItem[] = [
  {
    index: '01',
    title: 'Fundamentals first',
    summary: 'Understand the loop, the memory, and the prompt before reaching for another wrapper.',
    detail: 'C, Java, and raw web APIs keep the mental model honest when frameworks change.',
  },
  {
    index: '02',
    title: 'Quiet, intentional UI',
    summary: 'Clear spacing, steady contrast, and motion that guides the eye instead of shouting.',
    detail: 'Every rule, easing curve, and hover response should earn its spot on the screen.',
  },
  {
    index: '03',
    title: 'Small shipping loops',
    summary: 'Build a narrow slice that works end to end, test it on a phone, then sharpen it.',
    detail: 'Real bugs show up fastest on a small viewport, flaky network, or one-handed thumb.',
  },
  {
    index: '04',
    title: 'Honest tools',
    summary: 'Prefer lightweight, local-first setups that keep data readable and dependencies slim.',
    detail: 'If something works cleanly in the browser without a heavy backend, keep it simple.',
  },
]

const TILT_SPRING = { stiffness: 250, damping: 24, mass: 0.65 }
const MAX_TILT = 4

interface PrincipleCardProps {
  item: PrincipleItem
  index: number
  pointerFine: boolean
  reduceMotion: boolean
}

function PrincipleCard({ item, index, pointerFine, reduceMotion }: PrincipleCardProps): ReactElement {
  const cardRef = useRef<HTMLElement>(null)
  const [hovered, setHovered] = useState<boolean>(false)
  const rotateX = useMotionValue(0)
  const rotateY = useMotionValue(0)
  const spotX = useMotionValue(50)
  const spotY = useMotionValue(50)

  const springX = useSpring(rotateX, TILT_SPRING)
  const springY = useSpring(rotateY, TILT_SPRING)
  const springSpotX = useSpring(spotX, TILT_SPRING)
  const springSpotY = useSpring(spotY, TILT_SPRING)

  const interactive = pointerFine && !reduceMotion
  const spotlight = useMotionTemplate`radial-gradient(260px circle at ${springSpotX}% ${springSpotY}%, color-mix(in srgb, var(--bg-canvas) 14%, transparent), transparent 72%)`

  const handleMove = (event: ReactPointerEvent<HTMLElement>): void => {
    if (!interactive || !cardRef.current) {
      return
    }
    const rect = cardRef.current.getBoundingClientRect()
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
    rotateX.set((0.5 - py) * 2 * MAX_TILT)
    rotateY.set((px - 0.5) * 2 * MAX_TILT)
    spotX.set(px * 100)
    spotY.set(py * 100)
  }

  const handleEnter = (): void => {
    if (pointerFine) {
      setHovered(true)
    }
  }

  const handleLeave = (): void => {
    setHovered(false)
    rotateX.set(0)
    rotateY.set(0)
    spotX.set(50)
    spotY.set(50)
  }

  return (
    <EditorialReveal delay={index * 0.06} className="h-full">
      <article
        ref={cardRef}
        data-cursor="link"
        onPointerMove={handleMove}
        onPointerEnter={handleEnter}
        onPointerLeave={handleLeave}
        style={{ perspective: interactive ? 900 : undefined }}
        className="h-full"
      >
        <motion.div
          style={
            interactive
              ? {
                  rotateX: springX,
                  rotateY: springY,
                  transformStyle: 'preserve-3d',
                  borderColor: hovered
                    ? 'color-mix(in srgb, var(--bg-canvas) 44%, transparent)'
                    : 'color-mix(in srgb, var(--bg-canvas) 18%, transparent)',
                  backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 4%, transparent)',
                }
              : {
                  borderColor: 'color-mix(in srgb, var(--bg-canvas) 18%, transparent)',
                  backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 4%, transparent)',
                }
          }
          className="micro-tap relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border p-6 transition-colors duration-300 will-change-transform md:p-7"
        >
          <motion.span
            aria-hidden="true"
            style={{
              opacity: hovered && interactive ? 1 : 0,
              background: spotlight,
            }}
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-index">
              <span
                className="tabular"
                style={{ color: 'color-mix(in srgb, var(--bg-canvas) 62%, transparent)' }}
              >
                {item.index}
              </span>
              <span
                aria-hidden="true"
                className="h-px w-8 transition-transform duration-300"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 35%, transparent)',
                  transform: hovered ? 'scaleX(1.35)' : 'scaleX(1)',
                  transformOrigin: 'right center',
                }}
              />
            </div>

            <h3 className="mt-6 font-display text-[clamp(1.35rem,2.1vw,1.65rem)] font-semibold leading-tight tracking-[-0.03em] text-canvas">
              {item.title}
            </h3>

            <p
              className="mt-3 font-sans text-[15px] leading-relaxed"
              style={{ color: 'color-mix(in srgb, var(--bg-canvas) 82%, transparent)' }}
            >
              {item.summary}
            </p>
          </div>

          <p
            className="relative z-10 mt-6 border-t pt-4 font-mono text-[11px] leading-relaxed"
            style={{
              borderColor: 'color-mix(in srgb, var(--bg-canvas) 14%, transparent)',
              color: 'color-mix(in srgb, var(--bg-canvas) 64%, transparent)',
            }}
          >
            {item.detail}
          </p>
        </motion.div>
      </article>
    </EditorialReveal>
  )
}

export function CraftPrinciplesBand(): ReactElement {
  const pointerFine = usePointerFine()
  const reduceMotion = useReducedMotion() ?? false

  return (
    <div
      id="craft-band"
      data-rail-label="Craft"
      className="relative left-1/2 mt-20 w-screen -translate-x-1/2 md:mt-28"
    >
      <PaperEdgeSeam tone="inverted" />

      <InvertedBand className="py-20 md:py-28">
        <div className="mx-auto w-full max-w-stage px-[var(--page-gutter)] sm:pr-14 md:pr-16">
          <div className="grid gap-10 md:grid-cols-[1.05fr_0.95fr] md:items-end">
            <EditorialReveal>
              <p
                className="font-mono text-[11px] tracking-index"
                style={{ color: 'color-mix(in srgb, var(--bg-canvas) 65%, transparent)' }}
              >
                02 · HOW I BUILD
              </p>
              <h2 className="mt-4 font-display text-[clamp(2.2rem,5.2vw,4.2rem)] font-semibold leading-[1.02] tracking-tightest text-canvas text-balance">
                Less noise, more attention to how it actually works.
              </h2>
            </EditorialReveal>

            <EditorialReveal delay={0.08} className="md:justify-self-end">
              <p
                className="max-w-md font-sans text-base leading-relaxed md:text-[17px]"
                style={{ color: 'color-mix(in srgb, var(--bg-canvas) 76%, transparent)' }}
              >
                Most software feels rushed in the last ten percent. Slowing down on spacing,
                touch feedback, and state transitions is where a project starts feeling solid.
              </p>
            </EditorialReveal>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4 lg:gap-5">
            {PRINCIPLES.map((item, index) => (
              <PrincipleCard
                key={item.index}
                item={item}
                index={index}
                pointerFine={pointerFine}
                reduceMotion={reduceMotion}
              />
            ))}
          </div>
        </div>
      </InvertedBand>

      <PaperEdgeSeam flip tone="inverted" />
    </div>
  )
}
