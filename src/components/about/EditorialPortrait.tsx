import { useCallback, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactElement } from 'react'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { usePointerFine } from '../../hooks/usePointerFine'

export interface EditorialPortraitProps {
  src: string
  alt: string
  className?: string
  lensRadius?: number
}

const TILT_SPRING = { stiffness: 180, damping: 24, mass: 0.7 }
const LENS_SPRING = { stiffness: 260, damping: 30, mass: 0.55 }
const RADIUS_SPRING = { stiffness: 220, damping: 28, mass: 0.6 }
const MAX_TILT_DEG = 3
const TOUCH_THUMB_OFFSET_PX = 28
const TOUCH_DRAG_RADIUS_PX = 170
const TAP_MOVE_LIMIT_PX = 10
const TAP_DURATION_LIMIT_MS = 300

const PORTRAIT_FRAME_STYLE = {
  transform: 'scale(1.02)',
  transformOrigin: '50% 100%',
} as const

export function EditorialPortrait({
  src,
  alt,
  className = '',
  lensRadius = 165,
}: EditorialPortraitProps): ReactElement {
  const { isInk } = useTheme()
  const reduceMotion = useReducedMotion()
  const pointerFine = usePointerFine()
  const containerRef = useRef<HTMLDivElement>(null)
  const pointerDownRef = useRef<{ x: number; y: number; time: number; pointerType: string; dragging: boolean } | null>(null)
  const [failed, setFailed] = useState<boolean>(false)
  const [active, setActive] = useState<boolean>(false)
  const [locked, setLocked] = useState<boolean>(false)

  const pointerX = useMotionValue<number>(50)
  const pointerY = useMotionValue<number>(36)
  const radius = useMotionValue<number>(0)
  const targetRotateX = useMotionValue<number>(0)
  const targetRotateY = useMotionValue<number>(0)

  const smoothX = useSpring(pointerX, LENS_SPRING)
  const smoothY = useSpring(pointerY, LENS_SPRING)
  const smoothRadius = useSpring(radius, RADIUS_SPRING)
  const rotateX = useSpring(targetRotateX, TILT_SPRING)
  const rotateY = useSpring(targetRotateY, TILT_SPRING)

  const apertureMask = useMotionTemplate`radial-gradient(circle ${smoothRadius}px at ${smoothX}% ${smoothY}%, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.88) 38%, rgba(0, 0, 0, 0.35) 70%, rgba(0, 0, 0, 0) 100%)`
  const sheenBackground = useMotionTemplate`radial-gradient(circle ${smoothRadius}px at ${smoothX}% ${smoothY}%, ${
    isInk ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.24)'
  } 0%, rgba(255, 255, 255, 0.04) 48%, rgba(255, 255, 255, 0) 76%)`

  const monochromeFilter = isInk
    ? 'grayscale(100%) contrast(1.08) brightness(0.98) sepia(0.04)'
    : 'grayscale(100%) contrast(1.1) brightness(0.98) sepia(0.06)'

  const colorFilter = isInk
    ? 'contrast(1.04) saturate(1.08) brightness(1.01)'
    : 'contrast(1.03) saturate(1.08) brightness(1.0)'

  const getFullRevealRadius = useCallback((): number => {
    const node = containerRef.current
    if (!node) {
      return Math.max(lensRadius * 2.5, 420)
    }
    const rect = node.getBoundingClientRect()
    return Math.max(rect.width, rect.height, lensRadius * 2) * 1.15
  }, [lensRadius])

  const updatePointer = useCallback(
    (clientX: number, clientY: number, isTouch = false): void => {
      const node = containerRef.current
      if (!node) {
        return
      }
      const rect = node.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) {
        return
      }
      const offsetY = isTouch ? TOUCH_THUMB_OFFSET_PX : 0
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      const ny = Math.max(0, Math.min(1, (clientY - rect.top - offsetY) / rect.height))
      pointerX.set(nx * 100)
      pointerY.set(ny * 100)
      if (!reduceMotion && !isTouch) {
        targetRotateX.set((0.5 - ny) * (MAX_TILT_DEG * 2))
        targetRotateY.set((nx - 0.5) * (MAX_TILT_DEG * 2))
      }
    },
    [pointerX, pointerY, reduceMotion, targetRotateX, targetRotateY],
  )

  const deactivateLens = useCallback((): void => {
    radius.set(0)
    targetRotateX.set(0)
    targetRotateY.set(0)
    setActive(false)
  }, [radius, targetRotateX, targetRotateY])

  const applyLockedState = useCallback(
    (nextLocked: boolean, clientX?: number, clientY?: number, isTouch = false): void => {
      setLocked(nextLocked)
      if (nextLocked) {
        if (typeof clientX === 'number' && typeof clientY === 'number') {
          updatePointer(clientX, clientY, isTouch)
        } else {
          pointerX.set(50)
          pointerY.set(36)
        }
        targetRotateX.set(0)
        targetRotateY.set(0)
        radius.set(getFullRevealRadius())
        setActive(true)
      } else {
        deactivateLens()
      }
    },
    [deactivateLens, getFullRevealRadius, pointerX, pointerY, radius, targetRotateX, targetRotateY, updatePointer],
  )

  const handlePointerEnter = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>): void => {
      if (event.pointerType === 'touch') {
        return
      }
      updatePointer(event.clientX, event.clientY, false)
      radius.set(locked ? getFullRevealRadius() : lensRadius)
      setActive(true)
    },
    [getFullRevealRadius, lensRadius, locked, radius, updatePointer],
  )

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>): void => {
      if (event.pointerType === 'touch') {
        pointerDownRef.current = {
          x: event.clientX,
          y: event.clientY,
          time: performance.now(),
          pointerType: event.pointerType,
          dragging: false,
        }
        return
      }
      updatePointer(event.clientX, event.clientY, false)
      radius.set(locked ? getFullRevealRadius() : lensRadius)
      setActive(true)
    },
    [getFullRevealRadius, lensRadius, locked, radius, updatePointer],
  )

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>): void => {
      if (event.pointerType === 'touch') {
        const start = pointerDownRef.current
        if (!start) {
          return
        }
        const dx = event.clientX - start.x
        const dy = event.clientY - start.y
        if (!start.dragging && Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy)) {
          start.dragging = true
        }
        if (start.dragging) {
          updatePointer(event.clientX, event.clientY, true)
          radius.set(TOUCH_DRAG_RADIUS_PX)
          setActive(true)
        }
        return
      }
      updatePointer(event.clientX, event.clientY, false)
      if (!active) {
        radius.set(locked ? getFullRevealRadius() : lensRadius)
        setActive(true)
      }
    },
    [active, getFullRevealRadius, lensRadius, locked, radius, updatePointer],
  )

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>): void => {
      if (event.pointerType !== 'touch') {
        return
      }
      const start = pointerDownRef.current
      pointerDownRef.current = null
      if (!start) {
        return
      }
      const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y)
      const elapsed = performance.now() - start.time
      if (distance < TAP_MOVE_LIMIT_PX && elapsed < TAP_DURATION_LIMIT_MS) {
        applyLockedState(!locked, event.clientX, event.clientY, true)
        return
      }
      if (locked) {
        radius.set(getFullRevealRadius())
        setActive(true)
      } else {
        deactivateLens()
      }
    },
    [applyLockedState, deactivateLens, getFullRevealRadius, locked, radius],
  )

  const handlePointerLeave = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>): void => {
      if (event.pointerType === 'touch') {
        return
      }
      if (locked) {
        targetRotateX.set(0)
        targetRotateY.set(0)
        radius.set(getFullRevealRadius())
        setActive(true)
        return
      }
      deactivateLens()
    },
    [deactivateLens, getFullRevealRadius, locked, radius, targetRotateX, targetRotateY],
  )

  const handlePointerCancel = useCallback((): void => {
    pointerDownRef.current = null
    if (locked) {
      targetRotateX.set(0)
      targetRotateY.set(0)
      radius.set(getFullRevealRadius())
      setActive(true)
    } else {
      deactivateLens()
    }
  }, [deactivateLens, getFullRevealRadius, locked, radius, targetRotateX, targetRotateY])

  const handleTogglePill = useCallback((): void => {
    applyLockedState(!locked)
  }, [applyLockedState, locked])

  const touchPill = !pointerFine ? (
    <button
      type="button"
      onClick={handleTogglePill}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
      aria-pressed={locked}
      aria-label={locked ? 'Restore monochrome veil' : 'Reveal portrait color'}
      className="absolute bottom-3 left-3 z-20 inline-flex min-h-[32px] items-center gap-2 whitespace-nowrap rounded-full border border-line-strong/80 bg-canvas/80 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink backdrop-blur-md transition-transform duration-150 active:scale-[0.96]"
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
      <span>{locked ? 'TAP TO VEIL' : 'TAP FOR COLOR'}</span>
    </button>
  ) : null

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={
          'relative flex aspect-[768/794] w-full items-center justify-center ' + className
        }
      >
        <span className="font-sculpt text-[clamp(4rem,10vw,7rem)] font-extrabold leading-none tracking-sculpt text-ink/25">
          ST
        </span>
      </div>
    )
  }

  if (reduceMotion) {
    return (
      <div
        role="img"
        aria-label={alt}
        onClick={!pointerFine ? handleTogglePill : undefined}
        className={'group relative aspect-[768/794] w-full touch-pan-y overflow-hidden ' + className}
      >
        <img
          src={src}
          alt=""
          aria-hidden="true"
          onError={() => setFailed(true)}
          decoding="async"
          className={
            'pointer-events-none h-full w-full select-none object-cover object-bottom transition-opacity duration-500 ' +
            (locked ? 'opacity-0' : 'group-hover:opacity-0')
          }
          style={{ ...PORTRAIT_FRAME_STYLE, filter: monochromeFilter }}
        />
        <img
          src={src}
          alt=""
          aria-hidden="true"
          decoding="async"
          className={
            'pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-bottom transition-opacity duration-500 ' +
            (locked ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')
          }
          style={{ ...PORTRAIT_FRAME_STYLE, filter: colorFilter }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
          style={{ background: 'linear-gradient(to top, var(--bg-canvas) 0%, transparent 100%)' }}
        />
        {touchPill}
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={alt}
      data-cursor="view"
      data-cursor-label={locked || active ? 'Color' : 'Reveal'}
      onPointerEnter={handlePointerEnter}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      className={'relative aspect-[768/794] w-full touch-pan-y select-none ' + className}
      style={{ perspective: '1100px' }}
    >
      <motion.div
        className="relative h-full w-full overflow-hidden will-change-transform"
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
      >
        <img
          src={src}
          alt=""
          aria-hidden="true"
          onError={() => setFailed(true)}
          decoding="async"
          draggable={false}
          className="pointer-events-none h-full w-full select-none object-cover object-bottom"
          style={{ ...PORTRAIT_FRAME_STYLE, filter: monochromeFilter }}
        />

        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform"
          style={{
            WebkitMaskImage: apertureMask,
            maskImage: apertureMask,
          }}
        >
          <img
            src={src}
            alt=""
            decoding="async"
            draggable={false}
            className="h-full w-full select-none object-cover object-bottom"
            style={{ ...PORTRAIT_FRAME_STYLE, filter: colorFilter }}
          />
        </motion.div>

        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{
            WebkitMaskImage: `url("${src}")`,
            maskImage: `url("${src}")`,
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%',
            WebkitMaskPosition: 'bottom center',
            maskPosition: 'bottom center',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            transform: 'scale(1.02)',
            transformOrigin: '50% 100%',
            background: sheenBackground,
          }}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
          style={{ background: 'linear-gradient(to top, var(--bg-canvas) 0%, transparent 100%)' }}
        />
      </motion.div>
      {touchPill}
    </div>
  )
}
