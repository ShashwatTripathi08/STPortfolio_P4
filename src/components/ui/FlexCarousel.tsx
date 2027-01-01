import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, ReactElement } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight, Github } from 'lucide-react'
import { TransitionLink } from '../TransitionLink'
import { useTransition } from '../../context/TransitionContext'
import { CAROUSEL_PLATES } from '../../data/portfolioData'
import { useNearViewport } from '../../hooks/useNearViewport'
import { usePointerFine } from '../../hooks/usePointerFine'
import { useResolvedSources } from '../../lib/imageTools'
import { MOTION } from '../../types/portfolio'
import type { CarouselPlate } from '../../types/portfolio'
import type { FlexCarouselHandle } from '../../vendor/FlexCarousel'

const VendorFlexCarousel = lazy(() => import('../../vendor/FlexCarousel'))

const MOBILE_QUERY = '(max-width: 767px)'

function readIsMobile(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia(MOBILE_QUERY).matches
}

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(readIsMobile)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined
    }
    const query = window.matchMedia(MOBILE_QUERY)
    const onChange = (event: MediaQueryListEvent): void => {
      setIsMobile(event.matches)
    }
    setIsMobile(query.matches)
    query.addEventListener('change', onChange)
    return () => {
      query.removeEventListener('change', onChange)
    }
  }, [])

  return isMobile
}

export interface FlexCarouselProps {
  plates?: CarouselPlate[]
  autoplay?: boolean
  className?: string
}

export function FlexCarousel({
  plates = CAROUSEL_PLATES,
  autoplay = false,
  className = 'h-[62vh] min-h-[420px] max-h-[580px] w-full',
}: FlexCarouselProps): ReactElement {
  const { navigateWithCurtain } = useTransition()
  const reduceMotion = useReducedMotion()
  const pointerFine = usePointerFine()
  const isMobile = useIsMobileViewport()
  const { ref: nearRef, near } = useNearViewport<HTMLDivElement>('200px')
  const vendorRef = useRef<FlexCarouselHandle | null>(null)
  const stripRef = useRef<HTMLDivElement | null>(null)
  const cardRefs = useRef<(HTMLElement | null)[]>([])
  const scrollRafRef = useRef<number>(0)
  const [activeIndex, setActiveIndex] = useState<number>(0)

  const count = plates.length
  const safeIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0
  const activePlate = plates[safeIndex] ?? plates[0]

  const sources = useResolvedSources(
    plates.map((plate) => ({
      src: plate.imageSrc,
      spec: {
        index: plate.index,
        title: plate.title,
        caption: plate.caption,
        accent: plate.accent,
        tone: plate.tone,
      },
    })),
  )

  const scrollToMobileIndex = useCallback(
    (index: number): void => {
      if (count === 0) {
        return
      }
      const wrapped = ((index % count) + count) % count
      setActiveIndex(wrapped)
      const card = cardRefs.current[wrapped]
      const strip = stripRef.current
      if (!card || !strip) {
        return
      }
      const stripStyle = window.getComputedStyle(strip)
      const padLeft = parseFloat(stripStyle.paddingLeft) || 0
      const targetLeft = card.offsetLeft - padLeft
      strip.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: reduceMotion ? 'auto' : 'smooth',
      })
    },
    [count, reduceMotion],
  )

  const goTo = useCallback(
    (index: number): void => {
      if (count === 0) {
        return
      }
      const wrapped = ((index % count) + count) % count
      setActiveIndex(wrapped)
      if (isMobile) {
        scrollToMobileIndex(wrapped)
      } else {
        vendorRef.current?.goTo(wrapped)
      }
    },
    [count, isMobile, scrollToMobileIndex],
  )

  const goPrev = useCallback((): void => {
    if (count === 0) {
      return
    }
    if (isMobile) {
      scrollToMobileIndex(safeIndex - 1)
    } else if (vendorRef.current) {
      vendorRef.current.prev()
    } else {
      setActiveIndex((current) => (current - 1 + count) % count)
    }
  }, [count, isMobile, safeIndex, scrollToMobileIndex])

  const goNext = useCallback((): void => {
    if (count === 0) {
      return
    }
    if (isMobile) {
      scrollToMobileIndex(safeIndex + 1)
    } else if (vendorRef.current) {
      vendorRef.current.next()
    } else {
      setActiveIndex((current) => (current + 1) % count)
    }
  }, [count, isMobile, safeIndex, scrollToMobileIndex])

  const handleVendorChange = useCallback((index: number): void => {
    setActiveIndex(index)
  }, [])

  const handleVendorSelect = useCallback(
    (index: number): void => {
      const slug = plates[index]?.projectSlug ?? null
      if (slug) {
        navigateWithCurtain('/projects/' + slug)
      }
    },
    [navigateWithCurtain, plates],
  )

  const handleStripScroll = useCallback((): void => {
    if (scrollRafRef.current) {
      return
    }
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = 0
      const strip = stripRef.current
      if (!strip) {
        return
      }
      const center = strip.scrollLeft + strip.clientWidth * 0.42
      let nearest = 0
      let minDist = Infinity
      for (let i = 0; i < cardRefs.current.length; i += 1) {
        const card = cardRefs.current[i]
        if (!card) {
          continue
        }
        const cardCenter = card.offsetLeft + card.offsetWidth * 0.5
        const dist = Math.abs(cardCenter - center)
        if (dist < minDist) {
          minDist = dist
          nearest = i
        }
      }
      setActiveIndex((prev) => (prev === nearest ? prev : nearest))
    })
  }, [])

  useEffect(() => {
    return () => {
      if (scrollRafRef.current) {
        window.cancelAnimationFrame(scrollRafRef.current)
      }
    }
  }, [])

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>): void => {
      const target = event.target as HTMLElement | null
      const onInteractiveChild = target ? Boolean(target.closest('a, button')) : false
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goPrev()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        goNext()
      } else if (event.key === 'Home') {
        event.preventDefault()
        goTo(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        goTo(count - 1)
      } else if (event.key === 'Enter' && !onInteractiveChild && activePlate?.projectSlug) {
        event.preventDefault()
        navigateWithCurtain('/projects/' + activePlate.projectSlug)
      }
    },
    [activePlate, count, goNext, goPrev, goTo, navigateWithCurtain],
  )

  const renderExternalActions = (plate: CarouselPlate, compact: boolean): ReactElement => {
    const buttonHeight = compact ? 'min-h-[40px] px-3.5 text-[12px]' : 'min-h-[40px] px-4 text-[13px]'
    return (
      <div className="flex flex-wrap items-center gap-2">
        {plate.projectSlug ? (
          <TransitionLink
            to={'/projects/' + plate.projectSlug}
            cursor="link"
            holdKey={'carousel-case-' + plate.id}
            strength={0.35}
            className={
              'pill-lift inline-flex items-center gap-1.5 rounded-full bg-inverted font-sans font-medium text-ink-inverted transition-transform duration-150 active:scale-[0.97] ' +
              buttonHeight
            }
          >
            <span>Case study</span>
            <ArrowUpRight size={14} strokeWidth={1.9} aria-hidden="true" />
          </TransitionLink>
        ) : null}
        {plate.liveUrl ? (
          <a
            href={plate.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="link"
            aria-label={'Open live site for ' + plate.title}
            className={
              'pill-lift inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-canvas/80 font-sans font-medium text-ink transition-colors duration-150 hover:bg-surface active:scale-[0.97] ' +
              buttonHeight
            }
          >
            <span>{compact ? 'Live' : 'Live site'}</span>
            <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden="true" />
          </a>
        ) : null}
        {plate.repoUrl ? (
          <a
            href={plate.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="link"
            aria-label={'View source code for ' + plate.title + ' on GitHub'}
            className={
              'pill-lift inline-flex items-center gap-1.5 rounded-full border border-line-hairline bg-canvas/60 font-sans font-medium text-ink-secondary transition-colors duration-150 hover:border-line-strong hover:text-ink active:scale-[0.97] ' +
              buttonHeight
            }
          >
            <Github size={13} strokeWidth={1.8} aria-hidden="true" />
            <span>{compact ? 'GitHub' : 'Source'}</span>
          </a>
        ) : null}
      </div>
    )
  }

  const controlBar = (compact: boolean): ReactElement => (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line-hairline pt-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous project"
          data-cursor="link"
          className="pill-lift inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-canvas text-ink transition-transform duration-150 hover:bg-surface active:scale-95"
        >
          <ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next project"
          data-cursor="link"
          className="pill-lift inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-canvas text-ink transition-transform duration-150 hover:bg-surface active:scale-95"
        >
          <ArrowRight size={17} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div role="tablist" aria-label="Choose project" className="flex items-center gap-1.5">
          {plates.map((plate, index) => {
            const isActive = index === safeIndex
            return (
              <button
                key={plate.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={'Go to ' + plate.title}
                data-cursor="link"
                onClick={() => goTo(index)}
                className="relative inline-flex h-8 items-center justify-center px-1 focus-visible:outline-none"
              >
                <span className="relative block h-2 overflow-hidden rounded-full bg-ink/20 transition-all duration-300" style={{ width: isActive ? 26 : 8 }}>
                  {isActive ? (
                    <motion.span
                      layoutId={compact ? 'project-carousel-dot-mobile' : 'project-carousel-dot'}
                      transition={MOTION.NAV_PILL_SPRING}
                      className="absolute inset-0 rounded-full bg-ink"
                    />
                  ) : null}
                </span>
              </button>
            )
          })}
        </div>
        <span className="font-mono text-[11px] tracking-[0.1em] text-ink-muted tabular">
          {String(safeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>
      </div>

      {!compact ? (
        <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted lg:inline-block">
          {pointerFine ? 'DRAG OR ARROWS' : 'SWIPE OR TAP'}
        </span>
      ) : null}
    </div>
  )

  if (reduceMotion) {
    return (
      <div ref={nearRef} className="relative w-full text-ink">
        {sources ? (
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {plates.map((plate, index) => {
              const source = sources[index]
              const href = plate.projectSlug ? '/projects/' + plate.projectSlug : null
              const cardMedia = (
                <div className="relative aspect-[1200/630] w-full overflow-hidden bg-surface-muted">
                  <img
                    src={source}
                    alt={plate.title}
                    draggable={false}
                    decoding="async"
                    className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              )
              return (
                <li
                  key={plate.id}
                  className="card-sheen group flex flex-col overflow-hidden rounded-[12px] border border-line-hairline bg-surface"
                >
                  {href ? (
                    <TransitionLink to={href} cursor="view" ariaLabel={'Open ' + plate.title + ' case study'} className="block">
                      {cardMedia}
                    </TransitionLink>
                  ) : (
                    cardMedia
                  )}
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: plate.accent }} aria-hidden="true" />
                      <span>{plate.category ?? 'Project'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular">{plate.year ?? plate.index}</span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-semibold leading-tight tracking-tight text-ink">
                      {href ? (
                        <TransitionLink to={href} cursor="link" className="ink-underline inline-block">
                          {plate.title}
                        </TransitionLink>
                      ) : (
                        plate.title
                      )}
                    </h3>
                    <p className="mt-1.5 font-sans text-[13px] leading-relaxed text-ink-secondary">
                      {plate.tagline ?? plate.caption}
                    </p>
                    <div className="mt-auto pt-4">{renderExternalActions(plate, true)}</div>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    )
  }

  if (isMobile) {
    return (
      <div
        ref={nearRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        role="region"
        aria-roledescription="carousel"
        aria-label="Selected projects"
        className="relative w-full text-ink outline-none"
      >
        <div
          ref={stripRef}
          onScroll={handleStripScroll}
          className="project-snap-strip -mx-[var(--page-gutter)] flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-[var(--page-gutter)] pb-2 pr-8 scroll-px-[var(--page-gutter)]"
        >
          {plates.map((plate, index) => {
            const source = sources ? sources[index] : plate.imageSrc
            const href = plate.projectSlug ? '/projects/' + plate.projectSlug : null
            const isActive = index === safeIndex
            const imageFrame = (
              <div className="relative aspect-[1200/630] w-full overflow-hidden bg-surface-muted">
                {source ? (
                  <img
                    src={source}
                    alt={plate.title}
                    draggable={false}
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                ) : null}
              </div>
            )
            return (
              <article
                key={plate.id}
                ref={(node) => {
                  cardRefs.current[index] = node
                }}
                aria-current={isActive ? 'true' : undefined}
                className={
                  'flex w-[84vw] max-w-[380px] shrink-0 snap-start flex-col overflow-hidden rounded-[12px] border bg-surface transition-colors duration-200 ' +
                  (isActive ? 'border-line-strong' : 'border-line-hairline')
                }
              >
                {href ? (
                  <TransitionLink to={href} ariaLabel={'Open ' + plate.title + ' case study'} className="block active:opacity-90">
                    {imageFrame}
                  </TransitionLink>
                ) : (
                  imageFrame
                )}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: plate.accent }} aria-hidden="true" />
                    <span>{plate.category ?? 'Project'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular">{plate.year ?? plate.index}</span>
                    <span className="ml-auto tabular">{plate.index}</span>
                  </div>
                  <h3 className="mt-2 font-display text-[1.2rem] font-semibold leading-tight tracking-tight text-ink">
                    {href ? (
                      <TransitionLink to={href} className="inline-block">
                        {plate.title}
                      </TransitionLink>
                    ) : (
                      plate.title
                    )}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 font-sans text-[13px] leading-relaxed text-ink-secondary">
                    {plate.tagline ?? plate.caption}
                  </p>
                  <div className="mt-auto pt-4">{renderExternalActions(plate, true)}</div>
                </div>
              </article>
            )
          })}
        </div>
        {controlBar(true)}
      </div>
    )
  }

  return (
    <div
      ref={nearRef}
      onKeyDown={handleKeyDown}
      className="relative w-full text-ink"
    >
      <div
        data-cursor="drag"
        data-cursor-label="Drag"
        className={'relative w-full ' + className}
      >
        {sources && near ? (
          <Suspense fallback={null}>
            <VendorFlexCarousel
              ref={vendorRef}
              items={sources.map((src, index) => ({
                src,
                alt: plates[index].title,
                title: plates[index].title,
                subtitle: plates[index].caption,
              }))}
              preset="liquid"
              intro="rise"
              cardHeight={0.68}
              gap={24}
              fit="wide"
              radius={12}
              lensWidth={0.82}
              lensHeight={1.08}
              tilt={42}
              bend={0.14}
              reach={0.26}
              dispersion={0.03}
              squeeze={0.12}
              focusOnClick={false}
              autoplay={autoplay}
              captions={false}
              captureWheel={false}
              onChange={handleVendorChange}
              onSelect={handleVendorSelect}
              className="h-full w-full"
            />
          </Suspense>
        ) : null}
      </div>

      {activePlate ? (
        <div className="mt-2 min-h-[78px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activePlate.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: MOTION.PAGE_REVEAL_EASE }}
              className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
            >
              <div className="min-w-0 max-w-[40rem]">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: activePlate.accent }}
                    aria-hidden="true"
                  />
                  <span>{activePlate.category ?? 'Project'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular">{activePlate.year ?? activePlate.index}</span>
                </div>
                <h3 className="mt-1.5 font-display text-[clamp(1.35rem,2.4vw,1.9rem)] font-semibold leading-tight tracking-tight text-ink">
                  {activePlate.projectSlug ? (
                    <TransitionLink
                      to={'/projects/' + activePlate.projectSlug}
                      cursor="link"
                      className="ink-underline inline-block"
                    >
                      {activePlate.title}
                    </TransitionLink>
                  ) : (
                    activePlate.title
                  )}
                </h3>
                <p className="mt-1 font-sans text-[14px] leading-relaxed text-ink-secondary">
                  {activePlate.tagline ?? activePlate.caption}
                </p>
              </div>
              <div className="shrink-0">{renderExternalActions(activePlate, false)}</div>
            </motion.div>
          </AnimatePresence>
        </div>
      ) : null}

      {controlBar(false)}
    </div>
  )
}