import { useState } from 'react'
import type { ReactElement } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { BUTTON_OUTLINE, TransitionLink } from '../TransitionLink'
import { EditorialReveal, RuledDivider } from '../editorial/SectionPrimitives'
import { MOTION } from '../../types/portfolio'

interface FactCell {
  label: string
  value: string
}

const SNAPSHOT_FACTS: FactCell[] = [
  { label: 'Based in', value: 'Mumbai, India' },
  { label: 'Focus', value: 'AI & ML fundamentals' },
  { label: 'Habit', value: 'Open learning logs' },
]

interface FaqItem {
  id: string
  question: string
  answer: string
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'open-to',
    question: 'What are you open to right now?',
    answer:
      'Small weekend builds, web UI collaborations, learning partnerships around AI and ML, and early-stage internships where I can ship real code and learn from sharp teammates.',
  },
  {
    id: 'stack',
    question: 'What stack do you reach for first?',
    answer:
      'React 18, TypeScript in strict mode, Vite, and Tailwind CSS for interfaces, paired with Framer Motion and Lenis when motion earns its keep. On the fundamentals side, I practise C, Java, and Python.',
  },
  {
    id: 'local-first',
    question: 'Why keep tools lightweight and local-first?',
    answer:
      'A tool that runs straight in the browser loads faster, stays easy to audit, and keeps working even without servers or API keys. I add external APIs only when they clearly solve something local code cannot.',
  },
  {
    id: 'contact',
    question: 'What is the fastest way to reach you?',
    answer:
      'Send a quick note through the Connect page or email directly. I read every message and usually reply within a day with something thoughtful.',
  },
]

export function AboutFaqBand(): ReactElement {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id)
  const reduceMotion = useReducedMotion() ?? false

  const toggleItem = (id: string): void => {
    setOpenId((current) => (current === id ? null : id))
  }

  return (
    <section
      id="about-band"
      data-rail-label="About"
      aria-label="About snapshot and common questions"
      className="py-20 md:py-28"
    >
      <RuledDivider index="05" label="ABOUT & FAQ" className="mb-10 md:mb-14" />

      <div className="grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:items-end">
        <EditorialReveal>
          <h2 className="font-display text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.04] tracking-tightest text-ink text-balance">
            Curious about how things work, and why they feel right.
          </h2>
        </EditorialReveal>

        <EditorialReveal delay={0.08} className="flex flex-col items-start gap-5 md:pb-1">
          <p className="max-w-[34rem] font-sans text-base leading-relaxed text-ink-secondary">
            Computer Engineering student in Mumbai focused on AI and ML fundamentals. I like taking systems apart until they click, then crafting calm, intentional interfaces around them.
          </p>
          <TransitionLink
            to="/about"
            cursor="link"
            holdKey="home-about"
            strength={0.45}
            className={`${BUTTON_OUTLINE} pill-lift micro-tap`}
          >
            More about me
            <ArrowUpRight size={15} strokeWidth={1.8} aria-hidden="true" />
          </TransitionLink>
        </EditorialReveal>
      </div>

      <EditorialReveal delay={0.1} className="mt-10">
        <dl className="grid border-y border-line-hairline sm:grid-cols-3">
          {SNAPSHOT_FACTS.map((fact) => (
            <div
              key={fact.label}
              className="border-line-hairline py-5 sm:border-l sm:px-6 sm:first:border-l-0 sm:first:pl-0"
            >
              <dt className="font-mono text-[10px] tracking-index text-ink-muted">
                {fact.label.toUpperCase()}
              </dt>
              <dd className="mt-1.5 font-display text-lg font-semibold leading-tight text-ink">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </EditorialReveal>

      <div className="mt-16 grid gap-10 md:mt-20 md:grid-cols-[0.82fr_1.18fr] md:gap-14">
        <div className="md:sticky md:top-24 md:self-start">
          <EditorialReveal>
            <p className="font-mono text-[10px] tracking-index text-ink-muted">
              COMMON QUESTIONS
            </p>
            <h3 className="mt-3 font-display text-[clamp(1.7rem,3.2vw,2.5rem)] font-semibold leading-[1.08] tracking-tightest text-ink">
              A few quick answers before you write.
            </h3>
            <p className="mt-3 max-w-xs font-sans text-[14.5px] leading-relaxed text-ink-secondary">
              Short context on how I work, what I am looking for, and how to start a conversation.
            </p>
          </EditorialReveal>
        </div>

        <ul className="divide-y divide-line-hairline border-y border-line-hairline">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  data-cursor="link"
                  onClick={() => toggleItem(item.id)}
                  className="micro-tap group flex w-full items-center justify-between gap-4 py-5 text-left md:py-6"
                >
                  <span className="font-display text-lg font-semibold leading-snug tracking-[-0.02em] text-ink transition-transform duration-200 group-hover:translate-x-0.5 md:text-xl">
                    {item.question}
                  </span>
                  <ChevronDown
                    size={18}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className={
                      'shrink-0 text-ink-muted transition-transform duration-300 ' +
                      (isOpen ? 'rotate-180 text-ink' : '')
                    }
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      id={`faq-panel-${item.id}`}
                      key="content"
                      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={{
                        duration: reduceMotion ? 0 : 0.28,
                        ease: MOTION.PAGE_REVEAL_EASE,
                      }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-2xl pb-6 pr-8 font-sans text-[15px] leading-relaxed text-ink-secondary">
                        {item.answer}
                      </p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
