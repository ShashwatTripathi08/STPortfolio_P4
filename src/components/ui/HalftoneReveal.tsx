import { Suspense, lazy, useCallback, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactElement } from 'react'
import { useReducedMotion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'
import { useNearViewport } from '../../hooks/useNearViewport'
import { usePointerFine } from '../../hooks/usePointerFine'
import { PortraitFallback, useImageStatus } from '../../lib/imageTools'

const VendorHalftoneReveal = lazy(() => import('../../vendor/HalftoneReveal'))

const TAP_MOVE_LIMIT_PX = 10
const TAP_DURATION_LIMIT_MS = 300
const DEFAULT_TOUCH_RADIUS = 170

export interface HalftoneRevealProps {
  src: string
  alt: string
  cellSize?: number
  revealRadius?: number
  touchRadius?: number
  lockedReveal?: boolean
  onLockedChange?: (locked: boolean) => void
  className?: string
}

export function HalftoneReveal({
  src,
  alt,
  cellSize = 5,
  revealRadius = 185,
  touchRadius = DEFAULT_TOUCH_RADIUS,
  lockedReveal,
  onLockedChange,
  className = '',
}: HalftoneRevealProps): ReactElement {
  const { palette } = useTheme()
  const reduceMotion = useReducedMotion()
  const pointerFine = usePointerFine()
  const status = useImageStatus(src)
  const { ref, near } = useNearViewport<HTMLDivElement>('120px')
  const [internalLocked, setInternalLocked] = useState<boolean>(false)
  const pointerDownRef = useRef<{ x: number; y: number; time: number; pointerType: string } | null>(null)

  const isControlled = typeof lockedReveal === 'boolean'
  const resolvedLocked = isControlled ? lockedReveal : internalLocked

  const setLocked = useCallback(
    (next: boolean): void => {
      if (!isControlled) {
        setInternalLocked(next)
      }
      onLockedChange?.(next)
    },
    [isControlled, onLockedChange],
  )

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.pointerType !== 'touch') {
      pointerDownRef.current = null
      return
    }
    pointerDownRef.current = {
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
      pointerType: event.pointerType,
    }
  }, [])

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>): void => {
      const start = pointerDownRef.current
      pointerDownRef.current = null
      if (!start || event.pointerType !== 'touch') {
        return
      }
      const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y)
      const elapsed = performance.now() - start.time
      if (distance < TAP_MOVE_LIMIT_PX && elapsed < TAP_DURATION_LIMIT_MS) {
        setLocked(!resolvedLocked)
      }
    },
    [resolvedLocked, setLocked],
  )

  const handlePointerCancel = useCallback((): void => {
    pointerDownRef.current = null
  }, [])

  const live = status === 'ready' && near && !reduceMotion
  const fallback =
    status === 'ready' ? (
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={
          'h-full w-full object-cover object-right-bottom transition-[filter] duration-500 ' +
          (resolvedLocked ? 'grayscale-0' : 'grayscale')
        }
      />
    ) : status === 'error' ? (
      <PortraitFallback src={src} alt={alt} status={status} />
    ) : null

  return (
    <div
      ref={ref}
      role="img"
      aria-label={alt}
      data-cursor="view"
      data-cursor-label={resolvedLocked ? 'Veil' : 'Look'}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      className={'relative touch-pan-y overflow-hidden ' + className}
    >
      {live ? (
        <Suspense fallback={fallback}>
          <VendorHalftoneReveal
            src={src}
            fit="cover"
            mode="mono"
            shape="dot"
            cellSize={pointerFine ? cellSize : cellSize + 1}
            angle={45}
            dotScale={1}
            inkColor={palette.ink}
            accentColor={palette.ink}
            paperColor={palette.paper}
            invert={false}
            contrast={1.12}
            revealRadius={pointerFine ? revealRadius : touchRadius}
            softness={0.7}
            linger={1.4}
            clickBurst
            lockedReveal={resolvedLocked}
            intro
            className="h-full w-full"
          />
        </Suspense>
      ) : (
        fallback
      )}
    </div>
  )
}