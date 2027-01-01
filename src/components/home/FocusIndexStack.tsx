import { useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactElement } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { ExternalLink, TransitionLink } from '../TransitionLink'
import { EditorialReveal, RuledDivider } from '../editorial/SectionPrimitives'
import { usePointerFine } from '../../hooks/usePointerFine'
import { MOTION } from '../../types/portfolio'

interface FocusLink {
  label: string
  href: string
  external?: boolean
}

interface FocusTab {
  id: string
  index: string
  label: string
  tagline: string
  description: string
  tools: string[]
  focusPoints: string[]
  links: FocusLink[]
}

const FOCUS_TABS: FocusTab[] = [
  {
    id: 'web-ui',
    index: '01',
    label: 'Web & UI',
    tagline: 'Responsive layouts, typed state, and restrained motion.',
    description:
      'Building React and TypeScript interfaces where layout rhythm, light and dark contrast, and touch ergonomics feel considered on phones, tablets, and laptops alike.',
    tools: ['React 18', 'TypeScript', 'Vite', 'Tailwind CSS', 'Framer Motion', 'Lenis'],
    focusPoints: [
      'Strict TypeScript with predictable component contracts',
      'Reduced-motion fallbacks and keyboard-first navigation',
      'Smooth scroll choreography paired with crisp touch targets',
    ],
    links: [{ label: 'Explore learning tracks', href: '/about' }],
  },
  {
    id: 'ai-ocr',
    index: '02',
    label: 'AI & OCR',
    tagline: 'Turning messy real-world inputs into structured output.',
    description:
      'Pairing core Python scripting with multimodal vision prompts and in-browser OCR so small tools stay useful with or without an external API key.',
    tools: ['Python', 'Gemini Vision', 'tesseract.js', 'pdfjs-dist', 'Prompting', 'Rule Parsers'],
    focusPoints: [
      'Testing local rule-based parsing alongside vision models',
      'Keeping offline and zero-key paths usable in the browser',
      'Separating extraction, repair, and readable Markdown output',
    ],
    links: [{ label: 'Read AI notes', href: '/notes' }],
  },
  {
    id: 'systems',
    index: '03',
    label: 'Systems (C & Java)',
    tagline: 'Getting close to memory, types, and object design.',
    description:
      'Keeping public study repositories in C and Java to practise pointers, arrays, heap allocation, classes, and clean encapsulation one small program at a time.',
    tools: ['C', 'Java', 'Pointers', 'Heap Memory', 'OOP', 'CLI Exercises'],
    focusPoints: [
      'Tracing pointer arithmetic and manual allocation in C',
      'Writing small multi-class Java programs from scratch',
      'Logging real confusion points instead of copying answers',
    ],
    links: [
      {
        label: 'C_Learning_Journey',
        href: 'https://github.com/ShashwatTripathi08/C_Learning_Journey',
        external: true,
      },
      {
        label: 'Java_Learning_Journey',
        href: 'https://github.com/ShashwatTripathi08/Java_Learning_Journey',
        external: true,
      },
    ],
  },
  {
    id: 'browser-tooling',
    index: '04',
    label: 'Browser & Tooling',
    tagline: 'Lean servers, native web APIs, and clean shipping workflows.',
    description:
      'Exploring what browsers and Node can handle natively before pulling in extra packages: speech recognition, audio feedback, passkey unlock, and zero-dependency servers.',
    tools: ['Node.js', 'Web Speech API', 'Web Audio API', 'WebAuthn', 'Git', 'LocalStorage'],
    focusPoints: [
      'Working directly with browser APIs and offline persistence',
      'Minimal Node HTTP servers with careful input guards',
      'Branch-and-preview workflows so every change gets checked on device',
    ],
    links: [{ label: 'Browse all builds', href: '/projects' }],
  },
]

function trackSpotlight(event: ReactPointerEvent<HTMLElement>): void {
  if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') {
    return
  }
  const rect = event.currentTarget.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  event.currentTarget.style.setProperty('--spot-x', `${x.toFixed(1)}px`)
  event.currentTarget.style.setProperty('--spot-y', `${y.toFixed(1)}px`)
}

export function FocusIndexStack(): ReactElement {
  const [activeIndex, setActiveIndex] = useState<number>(0)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const pointerFine = usePointerFine()
  const reduceMotion = useReducedMotion() ?? false

  const activeTab = FOCUS_TABS[activeIndex] ?? FOCUS_TABS[0]

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      setActiveIndex((current) => (current + 1) % FOCUS_TABS.length)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setActiveIndex((current) => (current - 1 + FOCUS_TABS.length) % FOCUS_TABS.length)
    }
  }

  return (
    <section
      id="stack-band"
      data-rail-label="Stack"
      aria-label="Focus and foundations"
      className="py-20 md:py-28"
    >
      <RuledDivider index="03" label="FOCUS & FOUNDATIONS" className="mb-10 md:mb-12" />

      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <EditorialReveal>
          <h2 className="font-display text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.04] tracking-tightest text-ink">
            Index of what I reach for
          </h2>
          <p className="mt-3 max-w-xl font-sans text-base leading-relaxed text-ink-secondary">
            Four drawers of tools and fundamentals I keep coming back to. Flip through each tab or open the public learning logs.
          </p>
        </EditorialReveal>
        <span className="tabular font-mono text-[11px] tracking-index text-ink-muted">
          DRAWER {activeTab.index} / 0{FOCUS_TABS.length}
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Focus areas"
        onKeyDown={handleKeyDown}
        className="project-snap-strip mb-4 pb-1 md:hidden"
      >
        {FOCUS_TABS.map((tab, index) => {
          const isActive = index === activeIndex
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`focus-panel-${tab.id}`}
              data-cursor="link"
              onClick={() => setActiveIndex(index)}
              className={
                'pill-lift micro-tap relative shrink-0 snap-start whitespace-nowrap rounded-full border px-4 py-2 font-sans text-[13px] font-medium transition-colors ' +
                (isActive
                  ? 'border-line-strong bg-inverted text-ink-inverted'
                  : 'border-line-hairline bg-surface text-ink-secondary')
              }
            >
              <span className="tabular mr-1.5 font-mono text-[10px] opacity-70">{tab.index}</span>
              {tab.label}
            </button>
          )
        })}
      </div>

      <div
        role="tablist"
        aria-label="Focus index folders"
        onKeyDown={handleKeyDown}
        className="hidden items-end gap-2 px-1 md:flex"
      >
        {FOCUS_TABS.map((tab, index) => {
          const isActive = index === activeIndex
          const isHovered = hoveredIndex === index
          const fanOffset =
            pointerFine && !reduceMotion
              ? isActive
                ? -6
                : isHovered
                  ? -10
                  : 0
              : 0
          const fanTilt =
            pointerFine && !reduceMotion
              ? isActive
                ? 0
                : isHovered
                  ? index % 2 === 0
                    ? -1.2
                    : 1.2
                  : (index - activeIndex) * 0.5
              : 0

          return (
            <motion.button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`focus-panel-${tab.id}`}
              data-cursor="link"
              onClick={() => setActiveIndex(index)}
              onPointerEnter={() => setHoveredIndex(index)}
              onPointerLeave={() => setHoveredIndex(null)}
              animate={{
                y: isActive ? 0 : fanOffset + 8,
                rotate: fanTilt,
              }}
              transition={
                reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 26 }
              }
              className={
                'micro-tap relative flex min-w-0 flex-1 flex-col items-start rounded-t-2xl border border-b-0 px-5 text-left transition-colors will-change-transform ' +
                (isActive
                  ? 'z-30 -mb-px border-line-strong bg-elevated pb-[17px] pt-3.5 text-ink'
                  : 'z-10 border-line-hairline bg-surface/85 pb-4 pt-3.5 text-ink-secondary hover:border-line-strong hover:text-ink')
              }
            >
              <span className="flex w-full items-center justify-between font-mono text-[10px] tracking-index text-ink-muted">
                <span className="tabular">{tab.index}</span>
                <span>{isActive ? 'OPEN' : 'TAB'}</span>
              </span>
              <span className="mt-2 font-display text-[17px] font-semibold leading-tight tracking-[-0.025em]">
                {tab.label}
              </span>
            </motion.button>
          )
        })}
      </div>

      <div
        id={`focus-panel-${activeTab.id}`}
        role="tabpanel"
        onPointerMove={trackSpotlight}
        className="card-sheen relative z-20 rounded-2xl border border-line-strong bg-elevated p-6 md:rounded-tl-none md:p-10"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab.id}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.28, ease: MOTION.PAGE_REVEAL_EASE }}
            className="relative z-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12"
          >
            <div className="min-w-0">
              <p className="font-mono text-[10px] tracking-index text-ink-muted">
                INDEX {activeTab.index} · {activeTab.label.toUpperCase()}
              </p>
              <h3 className="mt-3 font-display text-[clamp(1.6rem,3vw,2.35rem)] font-semibold leading-[1.1] tracking-tightest text-ink text-balance">
                {activeTab.tagline}
              </h3>
              <p className="mt-4 max-w-2xl font-sans text-[15px] leading-relaxed text-ink-secondary md:text-base">
                {activeTab.description}
              </p>

              <ul className="mt-6 flex flex-wrap gap-2">
                {activeTab.tools.map((tool) => (
                  <li
                    key={tool}
                    className="pill-lift rounded-full border border-line-hairline bg-canvas/70 px-3.5 py-1.5 font-mono text-[11px] text-ink"
                  >
                    {tool}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-between gap-6 border-t border-line-hairline pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <div>
                <p className="font-mono text-[10px] tracking-index text-ink-muted">
                  WHAT I PRACTISE
                </p>
                <ul className="mt-4 space-y-3">
                  {activeTab.focusPoints.map((point, idx) => (
                    <li
                      key={point}
                      className="flex items-start gap-3 font-sans text-[14.5px] leading-relaxed text-ink-secondary"
                    >
                      <span className="tabular mt-0.5 font-mono text-[10px] text-ink-muted">
                        0{idx + 1}
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line-hairline pt-5">
                {activeTab.links.map((link) =>
                  link.external ? (
                    <ExternalLink
                      key={link.href}
                      href={link.href}
                      className="ink-underline micro-tap gap-1.5 font-sans text-[13.5px] font-medium text-ink"
                    >
                      {link.label}
                    </ExternalLink>
                  ) : (
                    <TransitionLink
                      key={link.href}
                      to={link.href}
                      cursor="link"
                      className="ink-underline micro-tap gap-1.5 font-sans text-[13.5px] font-medium text-ink"
                    >
                      {link.label}
                      <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
                    </TransitionLink>
                  ),
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  )
}
