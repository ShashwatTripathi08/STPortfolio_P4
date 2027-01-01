import { useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import { motion, useMotionValue, useSpring, useVelocity } from 'framer-motion'
import { usePointerFine } from '../../hooks/usePointerFine'
import { MOTION } from '../../types/portfolio'
import type { CursorVariant } from '../../types/portfolio'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const VALID_VARIANTS = new Set<CursorVariant>(['default', 'link', 'view', 'drag', 'text', 'hidden'])
const STRETCH_SPRING = { stiffness: 320, damping: 28, mass: 0.45 }

interface ClickPulse {
  id: number
  x: number
  y: number
}

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

function resolveCursorState(target: EventTarget | null): { variant: CursorVariant; label: string } {
  if (!(target instanceof Element)) {
    return { variant: 'default', label: '' }
  }
  const labelled = target.closest('[data-cursor-label]')
  const label = labelled?.getAttribute('data-cursor-label')?.trim() ?? ''

  const cursorEl = target.closest('[data-cursor]')
  const rawVariant = cursorEl?.getAttribute('data-cursor') as CursorVariant | null
  if (rawVariant && VALID_VARIANTS.has(rawVariant)) {
    return { variant: rawVariant, label }
  }

  const interactive = target.closest('a, button, [role="button"], summary, label')
  if (interactive) {
    return { variant: 'link', label }
  }

  const textField = target.closest('input, textarea, [contenteditable="true"]')
  if (textField) {
    return { variant: 'text', label: '' }
  }

  return { variant: 'default', label }
}

export function CustomCursor(): ReactElement | null {
  const isPointerFine = usePointerFine()
  const [reducedMotion, setReducedMotion] = useState<boolean>(readReducedMotion)
  const [visible, setVisible] = useState<boolean>(false)
  const [pressed, setPressed] = useState<boolean>(false)
  const [variant, setVariant] = useState<CursorVariant>('default')
  const [label, setLabel] = useState<string>('')
  const [pulse, setPulse] = useState<ClickPulse | null>(null)

  const rawX = useMotionValue<number>(-100)
  const rawY = useMotionValue<number>(-100)
  const ringX = useSpring(rawX, MOTION.CURSOR_SPRING)
  const ringY = useSpring(rawY, MOTION.CURSOR_SPRING)

  const velX = useVelocity(ringX)
  const velY = useVelocity(ringY)
  const rawStretchX = useMotionValue<number>(1)
  const rawStretchY = useMotionValue<number>(1)
  const rawTilt = useMotionValue<number>(0)
  const stretchX = useSpring(rawStretchX, STRETCH_SPRING)
  const stretchY = useSpring(rawStretchY, STRETCH_SPRING)

  const enabled = isPointerFine && !reducedMotion

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined
    }
    const query = window.matchMedia(REDUCED_MOTION_QUERY)
    const handleChange = (event: MediaQueryListEvent): void => {
      setReducedMotion(event.matches)
    }
    setReducedMotion(query.matches)
    query.addEventListener('change', handleChange)
    return () => {
      query.removeEventListener('change', handleChange)
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      return undefined
    }

    const updateStretch = (): void => {
      const vx = velX.get()
      const vy = velY.get()
      const speed = Math.hypot(vx, vy)
      if (speed < 75) {
        rawStretchX.set(1)
        rawStretchY.set(1)
        return
      }
      const boost = Math.min(0.22, speed / 5200)
      rawStretchX.set(1 + boost)
      rawStretchY.set(1 - boost * 0.52)
      rawTilt.set((Math.atan2(vy, vx) * 180) / Math.PI)
    }

    const unsubX = velX.on('change', updateStretch)
    const unsubY = velY.on('change', updateStretch)

    return () => {
      unsubX()
      unsubY()
    }
  }, [enabled, velX, velY, rawStretchX, rawStretchY, rawTilt])

  useEffect(() => {
    const root = document.documentElement
    if (!enabled) {
      root.classList.remove('has-custom-cursor')
      setVisible(false)
      return undefined
    }

    root.classList.add('has-custom-cursor')

    let nextPulseId = 1

    const handlePointerMove = (event: PointerEvent): void => {
      if (event.pointerType === 'touch') {
        setVisible(false)
        return
      }
      rawX.set(event.clientX)
      rawY.set(event.clientY)
      setVisible(true)
      const next = resolveCursorState(event.target)
      setVariant((prev) => (prev === next.variant ? prev : next.variant))
      setLabel((prev) => (prev === next.label ? prev : next.label))
    }

    const handlePointerDown = (event: PointerEvent): void => {
      if (event.pointerType === 'touch') {
        return
      }
      setPressed(true)
      setPulse({ id: nextPulseId, x: event.clientX, y: event.clientY })
      nextPulseId += 1
    }

    const handlePointerUp = (): void => {
      setPressed(false)
    }

    const handleLeave = (): void => {
      setVisible(false)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerdown', handlePointerDown, { passive: true })
    window.addEventListener('pointerup', handlePointerUp, { passive: true })
    document.addEventListener('pointerleave', handleLeave)
    window.addEventListener('blur', handleLeave)

    return () => {
      root.classList.remove('has-custom-cursor')
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('pointerup', handlePointerUp)
      document.removeEventListener('pointerleave', handleLeave)
      window.removeEventListener('blur', handleLeave)
    }
  }, [enabled, rawX, rawY])

  if (!enabled) {
    return null
  }

  const hidden = !visible || variant === 'hidden'
  const hasLabel = label.length > 0 && !hidden
  const showReticle = (variant === 'view' || variant === 'drag') && !hidden
  const showHalo = variant === 'link' && !hidden && !hasLabel
  const allowStretch = (variant === 'default' || variant === 'link') && !pressed

  const ringSize =
    variant === 'view' || variant === 'drag'
      ? 56
      : variant === 'link'
        ? 40
        : variant === 'text'
          ? 18
          : 28

  const reticleOffset = pressed ? ringSize / 2 - 4 : ringSize / 2 + 3

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      {pulse ? (
        <motion.div
          key={pulse.id}
          initial={{ scale: 0.55, opacity: 0.36 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 0.36, ease: MOTION.PAGE_REVEAL_EASE }}
          onAnimationComplete={() => {
            setPulse((current) => (current && current.id === pulse.id ? null : current))
          }}
          style={{ x: pulse.x, y: pulse.y }}
          className="fixed left-0 top-0 -ml-4 -mt-4 h-8 w-8 rounded-full border border-[var(--ink-primary)] will-change-transform"
        />
      ) : null}

      <motion.div
        style={{
          x: ringX,
          y: ringY,
          backgroundColor: 'color-mix(in srgb, var(--ink-primary) 10%, transparent)',
        }}
        animate={{
          scale: showHalo ? (pressed ? 1.1 : 1.48) : 0.85,
          opacity: showHalo ? 0.42 : 0,
        }}
        transition={{ duration: 0.28, ease: MOTION.PAGE_REVEAL_EASE }}
        className="fixed left-0 top-0 -ml-5 -mt-5 h-10 w-10 rounded-full border border-[var(--ink-primary)] will-change-transform"
      />

      <motion.div
        style={{
          x: ringX,
          y: ringY,
          rotate: allowStretch ? rawTilt : 0,
          scaleX: allowStretch ? stretchX : 1,
          scaleY: allowStretch ? stretchY : 1,
        }}
        className="fixed left-0 top-0 will-change-transform"
      >
        <motion.div
          animate={{
            width: ringSize,
            height: ringSize,
            marginLeft: -ringSize / 2,
            marginTop: -ringSize / 2,
            scale: pressed ? 0.84 : 1,
            opacity: hidden ? 0 : hasLabel ? 0.3 : variant === 'text' ? 0.45 : 0.74,
          }}
          transition={{ duration: 0.2, ease: MOTION.PAGE_REVEAL_EASE }}
          className="rounded-full border border-[var(--ink-primary)]"
        />
      </motion.div>

      <motion.div
        style={{ x: ringX, y: ringY }}
        animate={{
          opacity: showReticle ? 0.92 : 0,
          scale: showReticle ? (pressed ? 0.9 : 1) : 0.72,
        }}
        transition={{ duration: 0.18, ease: MOTION.PAGE_REVEAL_EASE }}
        className="fixed left-0 top-0 will-change-transform"
      >
        <motion.span
          animate={{ x: -reticleOffset, y: -reticleOffset }}
          transition={{ duration: 0.18, ease: MOTION.PAGE_REVEAL_EASE }}
          className="absolute left-0 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 border-l border-t border-[var(--ink-primary)]"
        />
        <motion.span
          animate={{ x: reticleOffset, y: -reticleOffset }}
          transition={{ duration: 0.18, ease: MOTION.PAGE_REVEAL_EASE }}
          className="absolute left-0 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 border-r border-t border-[var(--ink-primary)]"
        />
        <motion.span
          animate={{ x: -reticleOffset, y: reticleOffset }}
          transition={{ duration: 0.18, ease: MOTION.PAGE_REVEAL_EASE }}
          className="absolute left-0 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 border-b border-l border-[var(--ink-primary)]"
        />
        <motion.span
          animate={{ x: reticleOffset, y: reticleOffset }}
          transition={{ duration: 0.18, ease: MOTION.PAGE_REVEAL_EASE }}
          className="absolute left-0 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 border-b border-r border-[var(--ink-primary)]"
        />
      </motion.div>

      <motion.div
        style={{ x: rawX, y: rawY }}
        animate={{
          scale: pressed ? 0.68 : variant === 'link' ? 1.18 : 1,
          opacity: hidden || hasLabel || variant === 'text' ? 0 : 1,
        }}
        transition={{ duration: 0.14, ease: MOTION.PAGE_REVEAL_EASE }}
        className="fixed left-0 top-0 -ml-[3.5px] -mt-[3.5px] h-[7px] w-[7px] rounded-full bg-[var(--ink-primary)]"
      />

      <motion.div style={{ x: ringX, y: ringY }} className="fixed left-0 top-0">
        <div className="-translate-x-1/2 -translate-y-1/2">
          <motion.div
            animate={{
              opacity: hasLabel ? 1 : 0,
              scale: hasLabel ? 1 : 0.84,
            }}
            transition={{ duration: 0.16, ease: MOTION.PAGE_REVEAL_EASE }}
            className="whitespace-nowrap rounded-full bg-[var(--ink-primary)] px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-inverted)] shadow-[0_6px_20px_rgba(0,0,0,0.18)]"
          >
            {label}
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}
