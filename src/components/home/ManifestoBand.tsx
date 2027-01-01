import type { ReactElement } from 'react'
import { EditorialReveal, RuledDivider, ScrollScrubStatement } from '../editorial/SectionPrimitives'

const MANIFESTO_TEXT =
  'I build small, honest software by learning the fundamentals first, caring about how quiet interfaces feel, and shipping work that holds up on real devices.'

export function ManifestoBand(): ReactElement {
  return (
    <section
      id="manifesto-band"
      aria-label="Approach"
      className="py-20 md:py-28"
    >
      <RuledDivider label="APPROACH · 2026" className="mb-10 md:mb-14" />

      <div className="grid gap-8 md:grid-cols-[12rem_1fr] md:items-start md:gap-12">
        <EditorialReveal>
          <p className="font-mono text-[10px] tracking-index text-ink-muted md:pt-3">
            FIELD NOTE · 00.1
          </p>
          <p className="mt-2 max-w-[14rem] font-sans text-xs leading-relaxed text-ink-secondary">
            How every side project and study sprint starts.
          </p>
        </EditorialReveal>

        <div className="min-w-0">
          <ScrollScrubStatement
            text={MANIFESTO_TEXT}
            className="font-serif text-[clamp(2rem,4.6vw,3.9rem)] italic leading-[1.16] tracking-[-0.015em] text-ink"
          />
          <EditorialReveal delay={0.12} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[10px] tracking-index text-ink-muted">
            <span>FUNDAMENTALS</span>
            <span aria-hidden="true">·</span>
            <span>QUIET CRAFT</span>
            <span aria-hidden="true">·</span>
            <span>REAL DEVICES</span>
          </EditorialReveal>
        </div>
      </div>
    </section>
  )
}
