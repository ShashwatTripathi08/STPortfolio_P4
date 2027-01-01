import type { PointerEvent as ReactPointerEvent, ReactElement } from 'react'
import { ArrowUpRight, Pin } from 'lucide-react'
import { useNotesStore } from '../../hooks/useNotesStore'
import { InlineNoteText } from '../notes/InlineNoteText'
import { TransitionLink } from '../TransitionLink'
import { EditorialReveal, RuledDivider } from '../editorial/SectionPrimitives'

interface MilestoneItem {
  period: string
  title: string
  summary: string
}

const TIMELINE_MILESTONES: MilestoneItem[] = [
  {
    period: '2025',
    title: 'Started public learning logs',
    summary:
      'Committed small C and Java practice programs from scratch to trace memory, control flow, and object design.',
  },
  {
    period: 'Early 2026',
    title: 'Four-day scan-to-code sprint',
    summary:
      'Built an early Python prototype that turned broken lecture code scans into readable Markdown notes.',
  },
  {
    period: 'Mid 2026',
    title: 'Voice-first & browser-native tools',
    summary:
      'Shipped a trilingual shop ledger with zero backend, then pushed OCR and syntax repair straight into the browser.',
  },
  {
    period: 'Late 2026',
    title: 'Refining craft across devices',
    summary:
      'Overhauled this paper-and-ink site with strict TypeScript, touch-ready interactions, and live curated notes.',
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

export function NotesTimelineBand(): ReactElement {
  const { publishedNotes } = useNotesStore()
  const featuredNotes = publishedNotes.slice(0, 3)

  return (
    <section
      id="notes-band"
      data-rail-label="Notes"
      aria-label="Recent notes and build timeline"
      className="py-20 md:py-28"
    >
      <RuledDivider index="04" label="NOTES & TIMELINE" className="mb-10 md:mb-14" />

      <div className="grid gap-14 lg:grid-cols-[1.18fr_0.82fr] lg:gap-16">
        <div className="min-w-0">
          <EditorialReveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-[clamp(2rem,4.4vw,3.4rem)] font-semibold leading-[1.04] tracking-tightest text-ink">
                Recent build notes
              </h2>
              <p className="mt-2 font-sans text-[15px] text-ink-secondary">
                Short logs on bugs solved, AI tools tested, and things learned along the way.
              </p>
            </div>
            <TransitionLink
              to="/notes"
              cursor="link"
              className="ink-underline micro-tap gap-1.5 font-sans text-[14px] font-medium text-ink"
            >
              Read all notes
              <ArrowUpRight size={15} strokeWidth={1.9} aria-hidden="true" />
            </TransitionLink>
          </EditorialReveal>

          {featuredNotes.length > 0 ? (
            <ul className="space-y-4">
              {featuredNotes.map((note, index) => (
                <EditorialReveal key={note.id} delay={index * 0.06}>
                  <li>
                    <TransitionLink
                      to="/notes"
                      cursor="link"
                      className="block"
                    >
                      <article
                        onPointerMove={trackSpotlight}
                        className="card-sheen micro-tap group rounded-2xl border border-line-hairline bg-surface/60 p-5 transition-colors duration-200 hover:border-line-strong md:p-6"
                      >
                        <div className="relative z-10 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[10px] tracking-index text-ink-muted">
                          <span className="tabular">{note.date}</span>
                          <span aria-hidden="true">·</span>
                          <span>{note.category.toUpperCase()}</span>
                          {note.pinned ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-line-strong px-2 py-0.5 text-[9px] text-ink">
                              <Pin size={9} strokeWidth={2.2} aria-hidden="true" />
                              PINNED
                            </span>
                          ) : null}
                        </div>

                        <h3 className="relative z-10 mt-3 font-display text-xl font-semibold leading-snug tracking-[-0.025em] text-ink transition-transform duration-300 group-hover:translate-x-0.5">
                          {note.title}
                        </h3>

                        <p className="relative z-10 mt-2 font-sans text-[14.5px] leading-relaxed text-ink-secondary">
                          <InlineNoteText text={note.summary} />
                        </p>
                      </article>
                    </TransitionLink>
                  </li>
                </EditorialReveal>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border border-line-hairline bg-surface/50 p-6 font-sans text-sm text-ink-secondary">
              No published notes yet. Check the notes page for updates.
            </p>
          )}
        </div>

        <div className="min-w-0 lg:border-l lg:border-line-hairline lg:pl-12">
          <EditorialReveal>
            <p className="font-mono text-[10px] tracking-index text-ink-muted">
              LOG · 2025 TO 2026
            </p>
            <h3 className="mt-3 font-display text-[clamp(1.6rem,3vw,2.2rem)] font-semibold leading-tight tracking-tightest text-ink">
              How the last year stacked up
            </h3>
          </EditorialReveal>

          <ol className="relative mt-8 space-y-8 border-l border-line-hairline pl-6">
            {TIMELINE_MILESTONES.map((milestone, index) => (
              <EditorialReveal key={milestone.period} delay={index * 0.07}>
                <li className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[calc(1.5rem+4.5px)] top-1.5 h-2 w-2 rounded-full border border-line-strong bg-canvas"
                  />
                  <span className="tabular font-mono text-[10.5px] tracking-index text-ink-muted">
                    {milestone.period.toUpperCase()}
                  </span>
                  <h4 className="mt-1.5 font-display text-lg font-semibold leading-tight tracking-[-0.02em] text-ink">
                    {milestone.title}
                  </h4>
                  <p className="mt-1.5 font-sans text-[14px] leading-relaxed text-ink-secondary">
                    {milestone.summary}
                  </p>
                </li>
              </EditorialReveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
