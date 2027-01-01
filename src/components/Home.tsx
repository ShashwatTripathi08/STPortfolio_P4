import { useState } from 'react'
import type { ReactElement } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { BolKhataPreview } from './BolKhataPreview'
import { CurrentlyBuildingStrip } from './CurrentlyBuildingStrip'
import { HeisenbugShowcase } from './HeisenbugShowcase'
import { AboutFaqBand } from './home/AboutFaqBand'
import { AmbientGlow } from './home/AmbientGlow'
import { ClosingCtaBand } from './home/ClosingCtaBand'
import { CraftPrinciplesBand } from './home/CraftPrinciplesBand'
import { FocusIndexStack } from './home/FocusIndexStack'
import { ManifestoBand } from './home/ManifestoBand'
import { NotesTimelineBand } from './home/NotesTimelineBand'
import { EditorialReveal, ParallaxLayer, RuledDivider } from './editorial/SectionPrimitives'
import { DepthText } from './ui/DepthText'
import { FlexCarousel } from './ui/FlexCarousel'
import { HeroPortrait } from './HeroPortrait'
import { MagneticWrap } from './ui/MagneticWrap'
import { PageShell, SectionLabel } from './PageShell'
import { BUTTON_OUTLINE, BUTTON_PRIMARY, TransitionLink } from './TransitionLink'
import { useSmoothScroll } from '../context/SmoothScrollContext'
import { CONTACT_INFO, HERO_COPY, NOW_STATUS, PROJECTS, SITE_TITLE } from '../data/portfolioData'
import { useMumbaiClock } from '../hooks/useMumbaiClock'
import { useSiteReady } from '../hooks/useSiteReady'
import { MOTION } from '../types/portfolio'

const HERO_SIZE_VAR = 'var(--hero-name-size)'

export function Home(): ReactElement {
  const ready = useSiteReady()
  const clock = useMumbaiClock()
  const reduceMotion = useReducedMotion() ?? false
  const { lenis } = useSmoothScroll()
  const [statusIndex, setStatusIndex] = useState<number>(0)

  const activeFocus = NOW_STATUS.items[statusIndex % NOW_STATUS.items.length] ?? NOW_STATUS.label

  const cycleStatus = (): void => {
    if (NOW_STATUS.items.length === 0) {
      return
    }
    setStatusIndex((current) => (current + 1) % NOW_STATUS.items.length)
  }

  const scrollToNow = (): void => {
    const target = document.getElementById('now-band')
    if (!target) {
      return
    }
    if (lenis && !reduceMotion) {
      lenis.scrollTo(target, { offset: -24, duration: 0.9 })
      return
    }
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  }

  const rise = (delay: number): { initial: { y: string }; animate: { y: string }; transition: object } => ({
    initial: { y: '110%' },
    animate: { y: ready ? '0%' : '110%' },
    transition: { duration: 1, ease: MOTION.PAGE_REVEAL_EASE, delay },
  })

  return (
    <PageShell title={SITE_TITLE}>
      <section
        id="hero-band"
        data-rail-label="Hero"
        aria-label="Introduction"
        className="relative flex min-h-[calc(100svh-3rem)] flex-col justify-between gap-4 md:flex-row md:items-center"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-[calc(var(--page-gutter)*-1)] right-[calc(var(--page-gutter)*-1)] sm:-right-14 md:-right-16"
        >
          <AmbientGlow className="absolute inset-0" />
        </div>

        <div className="relative z-10 w-full min-w-0 pb-2 pt-4 md:max-w-[64%] md:pb-20 md:pt-0 lg:max-w-[62%]">
          <p className="font-mono text-[11px] tracking-index text-ink-muted">{HERO_COPY.eyebrow.toUpperCase()}</p>

          <h1
            aria-label={CONTACT_INFO.name}
            className="mt-5 [--hero-name-size:clamp(2.45rem,10.6vw,3.45rem)] md:[--hero-name-size:clamp(3.15rem,6.2vw,4.35rem)] lg:[--hero-name-size:clamp(3.85rem,6.2vw,5.4rem)] xl:[--hero-name-size:clamp(5rem,6.6vw,6.4rem)]"
          >
            <span className="block overflow-hidden pb-3 pr-3 sm:pb-4 sm:pr-5">
              <motion.span className="block" {...rise(0.05)}>
                <DepthText text="Shashwat" fontSize={HERO_SIZE_VAR} letterSpacing="-0.04em" />
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-3 pr-3 sm:pb-4 sm:pr-5">
              <motion.span className="block" {...rise(0.18)}>
                <DepthText text="Tripathi" fontSize={HERO_SIZE_VAR} letterSpacing="-0.04em" />
              </motion.span>
            </span>
          </h1>

          <p className="mt-6 max-w-[34rem] font-sans text-lg leading-relaxed text-ink-secondary">{HERO_COPY.intro}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <MagneticWrap>
              <TransitionLink
                to="/projects"
                cursor="link"
                className={`${BUTTON_PRIMARY} pill-lift micro-tap`}
                holdKey="hero-work"
                strength={0.6}
              >
                {HERO_COPY.primaryCta}
              </TransitionLink>
            </MagneticWrap>
            <MagneticWrap>
              <TransitionLink
                to="/connect"
                cursor="link"
                className={`${BUTTON_OUTLINE} pill-lift micro-tap`}
                holdKey="hero-hello"
                strength={0.6}
              >
                {HERO_COPY.secondaryCta}
              </TransitionLink>
            </MagneticWrap>
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button
              type="button"
              onClick={cycleStatus}
              data-cursor="link"
              aria-label={'Live status: ' + activeFocus + '. Click to cycle current focus.'}
              className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 text-left font-mono text-[11px] tracking-[0.06em] text-ink-muted transition-colors duration-200 hover:text-ink"
            >
              <span className="whitespace-nowrap tabular">Mumbai · {clock} IST</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex min-w-0 items-center overflow-hidden font-sans text-[12px] font-normal tracking-normal text-ink-secondary">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={statusIndex}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: MOTION.PAGE_REVEAL_EASE }}
                    aria-live="polite"
                    className="inline-block truncate"
                  >
                    {activeFocus}
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>

            <button
              type="button"
              onClick={scrollToNow}
              data-cursor="link"
              aria-label="Scroll to currently building"
              className="micro-tap inline-flex items-center gap-2 font-mono text-[10.5px] tracking-index text-ink-muted transition-colors hover:text-ink"
            >
              <span>SCROLL</span>
              <motion.span
                aria-hidden="true"
                animate={reduceMotion ? undefined : { y: [0, 4, 0] }}
                transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex"
              >
                <ArrowDown size={13} strokeWidth={1.8} />
              </motion.span>
            </button>
          </div>
        </div>

        <div className="relative z-[5] -mr-[var(--page-gutter)] flex w-[min(92vw,460px)] self-end sm:-mr-14 md:pointer-events-auto md:absolute md:bottom-0 md:-right-16 md:mr-0 md:w-[clamp(440px,46vw,680px)] lg:w-[clamp(500px,48vw,720px)]">
          <ParallaxLayer offset={18} className="w-full">
            <HeroPortrait className="w-full" />
          </ParallaxLayer>
        </div>
      </section>

      <EditorialReveal className="mt-4">
        <CurrentlyBuildingStrip />
      </EditorialReveal>

      <ManifestoBand />

      <section
        id="work-band"
        data-rail-label="Work"
        aria-label="Selected work"
        className="relative py-20 md:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 right-0 select-none overflow-x-clip opacity-[0.045] md:right-4"
        >
          <ParallaxLayer offset={36}>
            <span className="block font-sculpt text-[clamp(7rem,18vw,16rem)] font-extrabold leading-none tracking-sculpt text-ink">
              01
            </span>
          </ParallaxLayer>
        </div>

        <RuledDivider index="01" label="SELECTED WORK" className="mb-10" />

        <EditorialReveal className="relative z-10 mb-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <SectionLabel index="01" label="Selected work" />
            <h2 className="mt-4 font-display text-[clamp(2.4rem,6vw,5rem)] font-semibold leading-none tracking-tightest">
              Things I've built
            </h2>
          </div>
          <span className="tabular font-mono text-[11px] tracking-index text-ink-muted">
            {String(PROJECTS.length).padStart(2, '0')} PROJECTS
          </span>
        </EditorialReveal>

        <div className="relative z-10 mb-8">
          <FlexCarousel className="w-full md:h-[clamp(420px,56vh,540px)]" />
        </div>

        <EditorialReveal className="relative z-10 mt-6">
          <TransitionLink
            to="/projects"
            cursor="link"
            className="ink-underline micro-tap gap-1.5 font-sans text-[15px] font-medium text-ink"
          >
            View all {PROJECTS.length} projects
            <ArrowUpRight size={16} strokeWidth={1.9} aria-hidden="true" />
          </TransitionLink>
        </EditorialReveal>
      </section>

      <CraftPrinciplesBand />

      <section
        id="builds-band"
        data-rail-label="Builds"
        aria-label="Interactive builds lab"
        className="pt-20 md:pt-24"
      >
        <RuledDivider index="02" label="INTERACTIVE BUILDS" className="mb-4" />
        <ParallaxLayer offset={14}>
          <BolKhataPreview />
        </ParallaxLayer>
        <RuledDivider className="my-2" />
        <ParallaxLayer offset={14}>
          <HeisenbugShowcase />
        </ParallaxLayer>
      </section>

      <FocusIndexStack />

      <NotesTimelineBand />

      <AboutFaqBand />

      <ClosingCtaBand />
    </PageShell>
  )
}