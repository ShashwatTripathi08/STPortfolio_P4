import { useCallback, useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import { ArrowUp } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useSmoothScroll } from '../../context/SmoothScrollContext'
import { useBackgroundReact } from '../../context/BackgroundReactContext'

interface RailSection {
  id: string
  label: string
  ratio: number
  element: HTMLElement
}

function readReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function collectRailSections(): RailSection[] {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return []
  }
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-rail-label]'))
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const sections: RailSection[] = []

  nodes.forEach((node, index) => {
    const label = node.getAttribute('data-rail-label')?.trim() ?? ''
    if (!label) {
      return
    }
    const rect = node.getBoundingClientRect()
    const absoluteTop = rect.top + window.scrollY
    const adjustedTop = Math.max(0, absoluteTop - window.innerHeight * 0.2)
    const ratio = maxScroll <= 1 ? index / Math.max(1, nodes.length - 1) : Math.min(1, Math.max(0, adjustedTop / maxScroll))
    sections.push({
      id: node.id || `rail-section-${index}`,
      label,
      ratio,
      element: node,
    })
  })

  return sections
}

export function ScrollProgressRail(): ReactElement {
  const [progress, setProgress] = useState<number>(0)
  const [sections, setSections] = useState<RailSection[]>([])
  const [activeIndex, setActiveIndex] = useState<number>(0)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const { scrollToTop, lenis } = useSmoothScroll()
  const { hoverProps } = useBackgroundReact()
  const { pathname } = useLocation()

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined
    }

    let scrollRafId = 0
    let scanRafId = 0

    const syncProgress = (): void => {
      scrollRafId = 0
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      if (maxScroll <= 1) {
        setProgress(0)
        setActiveIndex(0)
        return
      }
      const next = Math.min(1, Math.max(0, window.scrollY / maxScroll))
      setProgress(next)

      const probeY = window.scrollY + window.innerHeight * 0.34
      const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-rail-label]'))
      let current = 0
      for (let i = 0; i < nodes.length; i += 1) {
        const top = nodes[i].getBoundingClientRect().top + window.scrollY
        if (probeY >= top) {
          current = i
        }
      }
      setActiveIndex(current)
    }

    const syncSections = (): void => {
      scanRafId = 0
      setSections(collectRailSections())
    }

    const scheduleProgress = (): void => {
      if (scrollRafId !== 0) {
        return
      }
      scrollRafId = window.requestAnimationFrame(syncProgress)
    }

    const scheduleScan = (): void => {
      if (scanRafId !== 0) {
        return
      }
      scanRafId = window.requestAnimationFrame(syncSections)
    }

    syncProgress()
    syncSections()

    const settleShort = window.setTimeout(() => {
      syncSections()
      syncProgress()
    }, 220)
    const settleLong = window.setTimeout(() => {
      syncSections()
      syncProgress()
    }, 750)

    const observer = new MutationObserver(() => {
      scheduleScan()
    })
    observer.observe(document.body, { childList: true, subtree: true })

    window.addEventListener('scroll', scheduleProgress, { passive: true })
    window.addEventListener('resize', scheduleProgress, { passive: true })
    window.addEventListener('resize', scheduleScan, { passive: true })

    return () => {
      if (scrollRafId !== 0) {
        window.cancelAnimationFrame(scrollRafId)
      }
      if (scanRafId !== 0) {
        window.cancelAnimationFrame(scanRafId)
      }
      window.clearTimeout(settleShort)
      window.clearTimeout(settleLong)
      observer.disconnect()
      window.removeEventListener('scroll', scheduleProgress)
      window.removeEventListener('resize', scheduleProgress)
      window.removeEventListener('resize', scheduleScan)
    }
  }, [pathname])

  const handleJump = useCallback(
    (section: RailSection): void => {
      if (!section.element.isConnected) {
        return
      }
      const reduced = readReducedMotion()
      if (lenis && !reduced) {
        lenis.scrollTo(section.element, { offset: -64, duration: 0.9 })
        return
      }
      section.element.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    },
    [lenis],
  )

  const percent = String(Math.round(progress * 100)).padStart(2, '0')
  const showTop = progress > 0.08
  const hasSections = sections.length > 0

  return (
    <aside
      aria-label="Reading progress"
      className="pointer-events-none fixed right-2 top-1/2 z-[60] hidden -translate-y-1/2 flex-col items-center gap-2.5 sm:flex md:right-3"
    >
      <span className="tabular rounded-full border border-[var(--border-hairline)] bg-[var(--bg-pill-glass)] px-1.5 py-0.5 font-mono text-[10px] tracking-[0.12em] text-[var(--ink-primary)] backdrop-blur-md">
        {percent}%
      </span>

      <div className="pointer-events-auto relative flex items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-pill-glass)] px-2 py-2.5 backdrop-blur-md">
        <div
          role="progressbar"
          aria-valuenow={Math.round(progress * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Page scroll progress"
          className={`relative w-px bg-[var(--border-hairline)] ${hasSections ? 'h-32' : 'h-24'}`}
        >
          <div className="absolute inset-0 overflow-hidden">
            <div
              className="absolute inset-x-0 top-0 h-full origin-top bg-[var(--ink-primary)] transition-transform duration-150 ease-out"
              style={{ transform: 'scaleY(' + progress.toFixed(4) + ')' }}
            />
          </div>

          {sections.map((section, index) => {
            const isActive = index === activeIndex
            const isHovered = hoveredId === section.id
            const dotScale = isHovered ? 1.55 : isActive ? 1.25 : 1

            return (
              <button
                key={section.id}
                type="button"
                onClick={() => handleJump(section)}
                onPointerEnter={() => setHoveredId(section.id)}
                onPointerLeave={() => setHoveredId((prev) => (prev === section.id ? null : prev))}
                onFocus={() => setHoveredId(section.id)}
                onBlur={() => setHoveredId((prev) => (prev === section.id ? null : prev))}
                aria-label={`Jump to ${section.label}`}
                data-cursor="link"
                style={{ top: `${(section.ratio * 100).toFixed(2)}%` }}
                className="group absolute left-1/2 flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-offset-0"
              >
                <span
                  aria-hidden="true"
                  style={{ transform: `scale(${dotScale})` }}
                  className={
                    'block h-[5px] w-[5px] rounded-full border transition-all duration-200 ' +
                    (isActive || isHovered
                      ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)]'
                      : 'border-[var(--ink-muted)] bg-[var(--bg-canvas)]')
                  }
                />
                <span
                  aria-hidden="true"
                  className={
                    'pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-full border border-[var(--border-hairline)] bg-[var(--bg-pill-glass)] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--ink-primary)] backdrop-blur-md transition-all duration-200 ' +
                    (isHovered ? 'translate-x-0 opacity-100' : 'translate-x-1 opacity-0')
                  }
                >
                  {section.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => scrollToTop(true)}
        aria-label="Scroll back to top"
        data-cursor="link"
        className={
          'pill-lift pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-pill-glass)] text-[var(--ink-primary)] backdrop-blur-md transition-all duration-300 hover:border-[var(--border-strong)] ' +
          (showTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-1 opacity-0')
        }
        {...hoverProps('scroll-rail-top', 0.35)}
      >
        <ArrowUp size={12} strokeWidth={2} aria-hidden="true" />
      </button>
    </aside>
  )
}
