import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactElement } from 'react'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { ArrowUp, ArrowUpRight, Check, Copy, X } from 'lucide-react'
import { ExternalLink, TransitionLink } from '../TransitionLink'
import { useSmoothScroll } from '../../context/SmoothScrollContext'
import { useToast } from '../../context/ToastContext'
import { CONTACT_INFO } from '../../data/portfolioData'
import { useMumbaiClock } from '../../hooks/useMumbaiClock'
import { usePointerFine } from '../../hooks/usePointerFine'
import { MOTION } from '../../types/portfolio'
import type { RoutePath } from '../../types/portfolio'

const FOOTER_LINKS: { to: RoutePath; label: string }[] = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/projects', label: 'Projects' },
  { to: '/notes', label: 'Notes' },
  { to: '/connect', label: 'Connect' },
]

const MAX_PULL_PX = 132
const UNLOCK_RAW_PULL = 320
const AUTO_RELEASE_MS = 700
const TRIPLE_CLICK_WINDOW_MS = 1400
const DOUBLE_END_WINDOW_MS = 1100
const SEAL_SPRING = { type: 'spring' as const, stiffness: 380, damping: 16, mass: 0.7 }
const LIFT_SPRING = { stiffness: 320, damping: 32, mass: 0.65 }

function isAtPageBottom(): boolean {
  const doc = document.documentElement
  const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight)
  return maxScroll > 0 && window.scrollY >= maxScroll - 3
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false
  }
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'))
}

function getPullMessage(progress: number): string {
  if (progress >= 0.72) {
    return 'Okay, you really want an Easter egg...'
  }
  if (progress >= 0.4) {
    return 'Still pulling? Nothing down here but dot-grid dust.'
  }
  if (progress >= 0.15) {
    return "That's the end of the page."
  }
  return ''
}

async function copyEmailText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    return fallbackCopyEmail(text)
  }
  return fallbackCopyEmail(text)
}

function fallbackCopyEmail(text: string): boolean {
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

function InkSealStamp(): ReactElement {
  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28">
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full text-ink"
        aria-hidden="true"
      >
        <defs>
          <path
            id="footer-fin-seal-path"
            d="M 60, 60 m -42, 0 a 42,42 0 1,1 84,0 a 42,42 0 1,1 -84,0"
          />
        </defs>
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeDasharray="3 3"
          opacity="0.55"
        />
        <circle
          cx="60"
          cy="60"
          r="30"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.45"
        />
        <text
          fill="currentColor"
          fontSize="7.1"
          fontFamily="JetBrains Mono, ui-monospace, monospace"
          letterSpacing="1.35"
          fontWeight="600"
        >
          <textPath href="#footer-fin-seal-path" startOffset="0%" textLength="258">
            FIN · MUMBAI · 2026 · FIN · MUMBAI · 2026 ·
          </textPath>
        </text>
        <line x1="60" y1="49" x2="60" y2="71" stroke="currentColor" strokeWidth="1.1" />
        <line x1="49" y1="60" x2="71" y2="60" stroke="currentColor" strokeWidth="1.1" />
        <circle cx="60" cy="60" r="3" fill="currentColor" />
      </svg>
    </div>
  )
}

export function FooterSandbox(): ReactElement {
  const clock = useMumbaiClock()
  const { showToast } = useToast()
  const { scrollToTop } = useSmoothScroll()
  const isPointerFine = usePointerFine()
  const reduced = useReducedMotion()

  const [copied, setCopied] = useState<boolean>(false)
  const [pullProgress, setPullProgress] = useState<number>(0)
  const [unlocked, setUnlocked] = useState<boolean>(false)
  const [slingshotting, setSlingshotting] = useState<boolean>(false)

  const resetTimerRef = useRef<number>(0)
  const autoReleaseTimerRef = useRef<number>(0)
  const slingshotTimerRef = useRef<number>(0)
  const wordmarkRef = useRef<HTMLParagraphElement | null>(null)

  const rawPullRef = useRef<number>(0)
  const unlockedRef = useRef<boolean>(false)
  const touchStartYRef = useRef<number>(0)
  const touchWasAtBottomRef = useRef<boolean>(false)
  const clickTimestampsRef = useRef<number[]>([])
  const lastEndPressRef = useRef<number>(0)

  const rawFooterLift = useMotionValue<number>(0)
  const footerLift = useSpring(rawFooterLift, LIFT_SPRING)

  const updatePull = useCallback(
    (nextRaw: number): void => {
      const clampedRaw = Math.max(0, Math.min(UNLOCK_RAW_PULL * 1.15, nextRaw))
      rawPullRef.current = clampedRaw
      const visualPull = MAX_PULL_PX * (1 - Math.exp(-clampedRaw / 140))
      const progress = Math.min(1, clampedRaw / UNLOCK_RAW_PULL)

      rawFooterLift.set(reduced ? 0 : -visualPull * 0.52)
      setPullProgress(progress)

      if (progress >= 0.96 && !unlockedRef.current) {
        unlockedRef.current = true
        setUnlocked(true)
        window.clearTimeout(autoReleaseTimerRef.current)
      }
    },
    [rawFooterLift, reduced],
  )

  const resetChamber = useCallback((): void => {
    window.clearTimeout(autoReleaseTimerRef.current)
    unlockedRef.current = false
    rawPullRef.current = 0
    rawFooterLift.set(0)
    setUnlocked(false)
    setPullProgress(0)
    setSlingshotting(false)
  }, [rawFooterLift])

  const openChamber = useCallback((): void => {
    window.clearTimeout(autoReleaseTimerRef.current)
    unlockedRef.current = true
    rawPullRef.current = UNLOCK_RAW_PULL
    rawFooterLift.set(reduced ? 0 : -36)
    setPullProgress(1)
    setUnlocked(true)
  }, [rawFooterLift, reduced])

  const scheduleAutoRelease = useCallback((): void => {
    window.clearTimeout(autoReleaseTimerRef.current)
    autoReleaseTimerRef.current = window.setTimeout(() => {
      if (!unlockedRef.current) {
        updatePull(0)
      }
    }, AUTO_RELEASE_MS)
  }, [updatePull])

  const handleSlingshot = useCallback((): void => {
    if (slingshotting) {
      return
    }
    if (reduced) {
      resetChamber()
      scrollToTop(false)
      return
    }
    setSlingshotting(true)
    window.clearTimeout(slingshotTimerRef.current)
    slingshotTimerRef.current = window.setTimeout(() => {
      scrollToTop(true)
      resetChamber()
    }, 220)
  }, [reduced, resetChamber, scrollToTop, slingshotting])

  useEffect(() => {
    return () => {
      window.clearTimeout(resetTimerRef.current)
      window.clearTimeout(autoReleaseTimerRef.current)
      window.clearTimeout(slingshotTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined
    }

    const handleWheel = (event: WheelEvent): void => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        return
      }

      if (unlockedRef.current) {
        if (event.deltaY < -20) {
          resetChamber()
        }
        return
      }

      if (event.deltaY > 0 && isAtPageBottom()) {
        if (event.cancelable) {
          event.preventDefault()
        }
        const delta = Math.min(event.deltaY, 96) * 0.85
        updatePull(rawPullRef.current + delta)
        if (!unlockedRef.current) {
          scheduleAutoRelease()
        }
        return
      }

      if (event.deltaY < 0 && rawPullRef.current > 0) {
        updatePull(rawPullRef.current + event.deltaY * 1.45)
        if (rawPullRef.current > 0) {
          scheduleAutoRelease()
        }
      }
    }

    const handleTouchStart = (event: TouchEvent): void => {
      const touch = event.touches[0]
      if (!touch) {
        return
      }
      touchStartYRef.current = touch.clientY
      touchWasAtBottomRef.current = isAtPageBottom()
    }

    const handleTouchMove = (event: TouchEvent): void => {
      const touch = event.touches[0]
      if (!touch) {
        return
      }
      const dy = touchStartYRef.current - touch.clientY

      if (unlockedRef.current) {
        if (dy < -18) {
          resetChamber()
        }
        return
      }

      if (dy > 6 && isAtPageBottom() && (touchWasAtBottomRef.current || rawPullRef.current > 0)) {
        if (event.cancelable) {
          event.preventDefault()
        }
        updatePull(Math.max(0, (dy - 6) * 1.45))
        window.clearTimeout(autoReleaseTimerRef.current)
      } else if (dy < 0 && rawPullRef.current > 0) {
        updatePull(0)
      }
    }

    const handleTouchEnd = (): void => {
      touchWasAtBottomRef.current = false
      if (unlockedRef.current) {
        return
      }
      if (rawPullRef.current / UNLOCK_RAW_PULL >= 0.9) {
        openChamber()
        return
      }
      if (rawPullRef.current > 0) {
        updatePull(0)
      }
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && unlockedRef.current) {
        resetChamber()
        return
      }
      if (event.key !== 'End' || isEditableTarget(event.target)) {
        return
      }
      const now = Date.now()
      if (now - lastEndPressRef.current <= DOUBLE_END_WINDOW_MS) {
        lastEndPressRef.current = 0
        if (unlockedRef.current) {
          resetChamber()
        } else {
          openChamber()
        }
        return
      }
      lastEndPressRef.current = now
    }

    window.addEventListener('wheel', handleWheel, { passive: false })
    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: false })
    window.addEventListener('touchend', handleTouchEnd, { passive: true })
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true })
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
      window.removeEventListener('touchcancel', handleTouchEnd)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [openChamber, resetChamber, scheduleAutoRelease, updatePull])

  const handleCopyEmail = (): void => {
    void copyEmailText(CONTACT_INFO.email).then((ok) => {
      if (!ok) {
        return
      }
      setCopied(true)
      showToast('Email copied')
      window.clearTimeout(resetTimerRef.current)
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false)
      }, 1800)
    })
  }

  const handleCopyrightClick = (): void => {
    const now = Date.now()
    const recent = clickTimestampsRef.current.filter((stamp) => now - stamp <= TRIPLE_CLICK_WINDOW_MS)
    recent.push(now)
    clickTimestampsRef.current = recent
    if (recent.length >= 3) {
      clickTimestampsRef.current = []
      if (unlockedRef.current) {
        resetChamber()
      } else {
        openChamber()
      }
    }
  }

  const handleWordmarkMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (!isPointerFine || reduced || event.pointerType === 'touch') {
      return
    }
    const el = wordmarkRef.current
    if (!el) {
      return
    }
    const rect = el.getBoundingClientRect()
    const x = event.clientX - rect.left
    el.style.setProperty('--wordmark-x', `${x.toFixed(1)}px`)
    el.style.setProperty('--wordmark-active', '1')
  }

  const handleWordmarkLeave = (): void => {
    const el = wordmarkRef.current
    if (!el) {
      return
    }
    el.style.setProperty('--wordmark-active', '0')
  }

  const isChamberActive = unlocked || pullProgress > 0.02
  const pullMessage = getPullMessage(pullProgress)
  const drawerTranslateY = unlocked
    ? '0%'
    : `${Math.max(0, 100 - pullProgress * 78).toFixed(2)}%`

  return (
    <>
      <footer
        aria-label="Site footer"
        className="relative z-10 mt-20 overflow-x-clip border-t border-line-hairline bg-canvas-deep/55 pb-24 pt-12 md:pb-28 md:pt-14"
      >
        <motion.div
          style={{ y: footerLift }}
          className="mx-auto w-full max-w-stage px-[var(--page-gutter)] will-change-transform sm:pr-14 md:pr-16"
        >
          <div className="flex flex-col gap-5 border-b border-line-hairline pb-10 md:flex-row md:items-end md:justify-between">
            <p className="max-w-2xl font-sans text-[15px] leading-relaxed text-ink-secondary">
              Computer Engineering (AI &amp; ML) student in Mumbai, building clean, intentional web
              interfaces.
            </p>
            <div className="inline-flex w-fit shrink-0 items-center gap-2">
              <a
                href={`mailto:${CONTACT_INFO.email}`}
                data-cursor="link"
                className="ink-underline micro-tap inline-flex items-center gap-1.5 font-sans text-[15px] font-medium text-ink transition-colors"
              >
                {CONTACT_INFO.email}
                <ArrowUpRight size={15} strokeWidth={1.85} aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label="Copy email address"
                title="Copy email"
                data-cursor="link"
                className="pill-lift flex h-7 w-7 items-center justify-center rounded-full border border-line-hairline text-ink-muted hover:text-ink"
              >
                {copied ? (
                  <Check size={13} strokeWidth={1.9} aria-hidden="true" />
                ) : (
                  <Copy size={13} strokeWidth={1.8} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center">
            <nav aria-label="Footer navigation">
              <ul className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] tracking-index text-ink-secondary">
                {FOOTER_LINKS.map((item) => (
                  <li key={item.to}>
                    <TransitionLink
                      to={item.to}
                      cursor="link"
                      className="ink-underline micro-tap transition-colors hover:text-ink"
                    >
                      {item.label.toUpperCase()}
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            </nav>

            <p className="tabular font-mono text-[11px] tracking-index text-ink-muted md:text-center">
              MUMBAI · {clock} IST
            </p>

            <ul className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] tracking-index text-ink-secondary md:justify-end">
              <li data-cursor="link">
                <ExternalLink
                  href={CONTACT_INFO.github}
                  arrow={false}
                  className="ink-underline micro-tap transition-colors hover:text-ink"
                >
                  GITHUB
                </ExternalLink>
              </li>
              <li data-cursor="link">
                <ExternalLink
                  href={CONTACT_INFO.linkedin}
                  arrow={false}
                  className="ink-underline micro-tap transition-colors hover:text-ink"
                >
                  LINKEDIN
                </ExternalLink>
              </li>
              <li data-cursor="link">
                <ExternalLink
                  href={CONTACT_INFO.instagram}
                  arrow={false}
                  className="ink-underline micro-tap transition-colors hover:text-ink"
                >
                  INSTAGRAM
                </ExternalLink>
              </li>
            </ul>
          </div>

          <div
            onPointerMove={handleWordmarkMove}
            onPointerLeave={handleWordmarkLeave}
            className="mt-10 w-full overflow-hidden border-t border-line-hairline pt-6 text-center"
          >
            <p
              ref={wordmarkRef}
              aria-hidden="true"
              className="wordmark-sheen relative inline-block select-none whitespace-nowrap py-1 font-sculpt text-[clamp(2.2rem,9.2vw,10.5rem)] font-extrabold uppercase leading-[0.88] tracking-sculpt text-ink"
            >
              SHASHWAT
              <span aria-hidden="true" className="wordmark-sheen-layer py-1">
                SHASHWAT
              </span>
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line-hairline pt-6 font-mono text-[10px] tracking-index text-ink-muted">
            <span
              onClick={handleCopyrightClick}
              data-cursor="link"
              className="select-none transition-colors hover:text-ink"
            >
              © 2026 {CONTACT_INFO.name} · Mumbai
            </span>
            <span>Open to building &amp; learning</span>
          </div>
        </motion.div>
      </footer>

      <div
        aria-hidden={!isChamberActive}
        role={unlocked ? 'status' : undefined}
        aria-live={unlocked ? 'polite' : undefined}
        style={{
          visibility: isChamberActive ? 'visible' : 'hidden',
          transform: `translate3d(0, ${drawerTranslateY}, 0)`,
          opacity: unlocked ? 1 : Math.min(1, pullProgress * 1.45),
          pointerEvents: unlocked ? 'auto' : 'none',
          backgroundColor: 'var(--bg-elevated)',
          boxShadow: isChamberActive ? '0 -18px 48px rgba(0, 0, 0, 0.14)' : 'none',
        }}
        className={
          'fixed inset-x-0 bottom-0 z-[55] border-t border-line-strong will-change-transform ' +
          (unlocked || pullProgress === 0
            ? 'transition-[transform,opacity] duration-300 ease-reveal'
            : 'transition-[transform,opacity] duration-75 ease-out')
        }
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage: 'radial-gradient(circle, var(--grid-line) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        <motion.div
          animate={
            slingshotting && !reduced
              ? { y: [0, 18, -10, 0], scale: [1, 0.97, 1.02, 1] }
              : { y: 0, scale: 1 }
          }
          transition={{ duration: 0.24, ease: MOTION.PAGE_REVEAL_EASE }}
          className="relative mx-auto w-full max-w-stage px-[var(--page-gutter)] pb-24 pt-7 sm:pr-14 md:pb-28 md:pr-16"
        >
          <AnimatePresence mode="wait">
            {unlocked ? (
              <motion.div
                key="chamber-unlocked"
                initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                transition={{ duration: 0.28, ease: MOTION.PAGE_REVEAL_EASE }}
                className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left"
              >
                <div className="flex flex-col items-center gap-4 sm:flex-row">
                  <motion.div
                    initial={reduced ? { scale: 1, rotate: 0 } : { scale: 0.45, rotate: -26, opacity: 0 }}
                    animate={{ scale: 1, rotate: -6, opacity: 1 }}
                    transition={reduced ? { duration: 0.01 } : SEAL_SPRING}
                  >
                    <InkSealStamp />
                  </motion.div>
                  <div className="max-w-md space-y-1.5">
                    <p className="font-mono text-[10px] uppercase tracking-index text-ink-muted">
                      Edge of the sheet
                    </p>
                    <p className="font-serif text-2xl leading-snug text-ink sm:text-[1.75rem]">
                      You found the edge of the paper. Chai break earned.
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    tabIndex={unlocked ? 0 : -1}
                    onClick={handleSlingshot}
                    data-cursor="link"
                    className="pill-lift inline-flex h-10 items-center gap-2 rounded-full bg-inverted px-5 font-sans text-[13px] font-medium text-ink-inverted"
                  >
                    <ArrowUp size={14} strokeWidth={2} aria-hidden="true" />
                    Slingshot to top
                  </button>
                  <button
                    type="button"
                    tabIndex={unlocked ? 0 : -1}
                    onClick={resetChamber}
                    aria-label="Close footer note"
                    data-cursor="link"
                    className="pill-lift inline-flex h-10 items-center gap-1.5 rounded-full border border-line-hairline px-4 font-mono text-[10px] uppercase tracking-index text-ink-secondary hover:text-ink"
                  >
                    <X size={13} strokeWidth={2} aria-hidden="true" />
                    Close
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="chamber-pulling"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="flex flex-col items-center gap-3.5 py-2 text-center"
              >
                <div className="h-1 w-40 overflow-hidden rounded-full bg-line-hairline">
                  <div
                    className="h-full origin-left bg-ink transition-transform duration-100 ease-out"
                    style={{ transform: `scaleX(${pullProgress.toFixed(4)})` }}
                  />
                </div>
                <p className="min-h-[1.25rem] font-mono text-[11px] tracking-[0.06em] text-ink-secondary">
                  {pullMessage || 'Keep pulling past the edge'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </>
  )
}
