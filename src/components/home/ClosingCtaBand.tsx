import { useState } from 'react'
import type { ReactElement } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { CONTACT_INFO } from '../../data/portfolioData'
import { useToast } from '../../context/ToastContext'
import { BUTTON_PRIMARY, TransitionLink } from '../TransitionLink'
import { MagneticWrap } from '../ui/MagneticWrap'
import { EditorialReveal, RuledDivider } from '../editorial/SectionPrimitives'

export function ClosingCtaBand(): ReactElement {
  const { showToast } = useToast()
  const [copied, setCopied] = useState<boolean>(false)

  const handleCopyEmail = (): void => {
    const email = CONTACT_INFO.email
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(email)
        .then(() => {
          setCopied(true)
          showToast('Email copied')
          window.setTimeout(() => setCopied(false), 1800)
        })
        .catch(() => {
          showToast(email)
        })
      return
    }
    showToast(email)
  }

  return (
    <section
      id="cta-band"
      aria-label="Closing call to action"
      className="pb-12 pt-16 md:pb-16 md:pt-24"
    >
      <RuledDivider label="SAY HELLO" className="mb-12 md:mb-16" />

      <div className="flex flex-col items-start gap-8">
        <EditorialReveal>
          <h2 className="max-w-4xl font-serif text-[clamp(2.4rem,6vw,5rem)] italic leading-[1.06] tracking-[-0.015em] text-ink text-balance">
            Building something interesting, or just want to trade notes?
          </h2>
        </EditorialReveal>

        <EditorialReveal delay={0.08} className="flex flex-wrap items-center gap-3.5">
          <MagneticWrap>
            <TransitionLink
              to="/connect"
              cursor="link"
              holdKey="home-closing-connect"
              strength={0.55}
              className={`${BUTTON_PRIMARY} pill-lift micro-tap`}
            >
              Write a note
              <ArrowUpRight size={15} strokeWidth={1.9} aria-hidden="true" />
            </TransitionLink>
          </MagneticWrap>

          <button
            type="button"
            onClick={handleCopyEmail}
            data-cursor="link"
            aria-label={`Copy email address ${CONTACT_INFO.email}`}
            className="pill-lift micro-tap inline-flex h-12 items-center gap-2.5 rounded-full border border-line-hairline bg-surface/80 px-5 font-mono text-[12px] text-ink"
          >
            {copied ? (
              <Check size={14} strokeWidth={2.2} aria-hidden="true" className="text-signal" />
            ) : (
              <Copy size={13} strokeWidth={1.9} aria-hidden="true" className="text-ink-muted" />
            )}
            <span className="truncate">{copied ? 'Copied email' : CONTACT_INFO.email}</span>
          </button>
        </EditorialReveal>
      </div>
    </section>
  )
}
