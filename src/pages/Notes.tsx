import { useCallback, useEffect, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactElement } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronDown, Lock, LockOpen, Pencil, Pin } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageShell, Reveal, SectionLabel } from '../components/PageShell'
import { BUTTON_OUTLINE, ExternalLink, TransitionLink } from '../components/TransitionLink'
import { InlineNoteText } from '../components/notes/InlineNoteText'
import { NotesAdminDrawer } from '../components/notes/NotesAdminDrawer'
import { useNotesStore } from '../hooks/useNotesStore'
import { usePointerFine } from '../hooks/usePointerFine'
import {
  ADMIN_OPEN_EVENT,
  ADMIN_SESSION_EVENT,
  isAdminSessionUnlocked,
} from '../lib/notesAdmin'
import { MOTION } from '../types/portfolio'
import type { NoteCategory, NoteEntry } from '../types/portfolio'

type NotesFilter = 'All' | NoteCategory

const NOTE_FILTERS: NotesFilter[] = ['All', 'Learning', 'Bugs solved', 'AI tools']

interface NoteRowProps {
  note: NoteEntry
  isOpen: boolean
  onToggle: (id: string) => void
  onQuickEdit: (id: string) => void
  adminUnlocked: boolean
  pointerFine: boolean
  reduceMotion: boolean
}

function NoteRow({
  note,
  isOpen,
  onToggle,
  onQuickEdit,
  adminUnlocked,
  pointerFine,
  reduceMotion,
}: NoteRowProps): ReactElement {
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  })

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLLIElement>): void => {
      if (!pointerFine || reduceMotion) {
        return
      }
      const rect = event.currentTarget.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) {
        return
      }
      const x = ((event.clientX - rect.left) / rect.width) * 100
      const y = ((event.clientY - rect.top) / rect.height) * 100
      setSpot({ x, y, active: true })
    },
    [pointerFine, reduceMotion],
  )

  const handlePointerLeave = useCallback((): void => {
    setSpot((current) => (current.active ? { ...current, active: false } : current))
  }, [])

  const isDraft = note.status === 'Draft'

  return (
    <motion.li
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : 0.28,
        ease: MOTION.PAGE_REVEAL_EASE,
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={
        'relative overflow-hidden transition-colors ' +
        (isOpen ? 'bg-surface/75' : isDraft ? 'bg-surface/35 hover:bg-surface/55' : 'hover:bg-surface/45')
      }
    >
      {pointerFine && !reduceMotion && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, color-mix(in srgb, var(--ink-primary) 5%, transparent) 0%, transparent 72%)`,
          }}
        />
      )}

      <div className="relative z-[1]">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={`note-detail-${note.id}`}
          data-cursor="link"
          onClick={() => onToggle(note.id)}
          className="grid w-full gap-4 py-7 text-left sm:py-8 md:grid-cols-[minmax(0,180px)_minmax(0,1fr)_auto] md:items-start md:gap-8"
        >
          <div className="flex flex-wrap items-center gap-2.5 md:flex-col md:items-start md:gap-2">
            <time className="font-mono text-[11px] tracking-index text-ink-muted tabular-nums">
              {note.date.toUpperCase()}
            </time>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center rounded-full border border-line-hairline bg-canvas/80 px-2.5 py-0.5 font-sans text-[11px] font-medium text-ink-secondary">
                {note.category}
              </span>
              {note.pinned ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-line-strong/35 bg-canvas/90 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-index text-ink">
                  <Pin size={10} strokeWidth={2} aria-hidden="true" />
                  PINNED
                </span>
              ) : null}
              {isDraft ? (
                <span className="inline-flex items-center rounded-full border border-amber-600/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-index text-amber-800 dark:text-amber-200">
                  DRAFT
                </span>
              ) : null}
            </div>
            <span
              aria-hidden="true"
              className={
                'ml-auto inline-flex h-7 w-7 flex-none items-center justify-center rounded-full border border-line-hairline text-ink-muted transition-colors md:hidden ' +
                (isOpen ? 'border-line-strong bg-canvas text-ink' : '')
              }
            >
              <ChevronDown
                size={14}
                className={'transition-transform duration-300 ' + (isOpen ? 'rotate-180' : '')}
              />
            </span>
          </div>

          <div className="min-w-0">
            <h2 className="font-sans text-[19px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink sm:text-[22px]">
              {note.title}
            </h2>
            <p className="mt-2 max-w-[66ch] font-sans text-[14.5px] leading-[1.65] text-ink-secondary sm:text-[15.5px]">
              <InlineNoteText text={note.summary} />
            </p>
            {note.tags && note.tags.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {note.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-line-hairline bg-canvas/55 px-2 py-0.5 font-mono text-[9.5px] tracking-index text-ink-muted"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <span
            aria-hidden="true"
            className={
              'mt-0.5 hidden h-8 w-8 flex-none items-center justify-center rounded-full border border-line-hairline text-ink-muted transition-colors md:inline-flex ' +
              (isOpen ? 'border-line-strong bg-canvas text-ink' : '')
            }
          >
            <ChevronDown
              size={15}
              className={'transition-transform duration-300 ' + (isOpen ? 'rotate-180' : '')}
            />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              id={`note-detail-${note.id}`}
              key="detail"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.3,
                ease: MOTION.PAGE_REVEAL_EASE,
              }}
              className="overflow-hidden"
            >
              <div className="grid gap-4 pb-8 md:grid-cols-[minmax(0,180px)_minmax(0,1fr)_auto] md:gap-8">
                <div className="hidden md:block" aria-hidden="true" />
                <div className="min-w-0 border-t border-line-hairline pt-5">
                  <p className="max-w-[66ch] whitespace-pre-line font-sans text-[14.5px] leading-[1.72] text-ink-secondary sm:text-[15.5px]">
                    <InlineNoteText text={note.detail} />
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    {note.repoUrl ? (
                      <ExternalLink
                        href={note.repoUrl}
                        className="inline-flex items-center gap-1.5 font-sans text-[13.5px] font-medium text-ink underline underline-offset-4 transition-opacity hover:opacity-75"
                      >
                        {note.linkLabel ?? 'View on GitHub'}
                      </ExternalLink>
                    ) : null}
                    {adminUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onQuickEdit(note.id)}
                        data-cursor="link"
                        className="inline-flex items-center gap-1.5 rounded-full border border-line-hairline bg-canvas/75 px-3 py-1 font-mono text-[10px] uppercase tracking-index text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
                      >
                        <Pencil size={11} aria-hidden="true" />
                        <span>Edit note</span>
                      </button>
                    ) : null}
                  </div>
                </div>
                <div className="hidden w-8 md:block" aria-hidden="true" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.li>
  )
}

export function Notes(): ReactElement {
  const pointerFine = usePointerFine()
  const reduceMotion = Boolean(useReducedMotion())
  const [searchParams, setSearchParams] = useSearchParams()
  const store = useNotesStore()

  const [filter, setFilter] = useState<NotesFilter>('All')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [adminOpen, setAdminOpen] = useState<boolean>(false)
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => isAdminSessionUnlocked())
  const [initialEditNoteId, setInitialEditNoteId] = useState<string | null>(null)

  useEffect(() => {
    const syncSession = (): void => {
      setAdminUnlocked(isAdminSessionUnlocked())
    }
    window.addEventListener(ADMIN_SESSION_EVENT, syncSession)
    return () => {
      window.removeEventListener(ADMIN_SESSION_EVENT, syncSession)
    }
  }, [])

  useEffect(() => {
    if (searchParams.get('admin') !== '1') {
      return
    }
    setAdminOpen(true)
    const next = new URLSearchParams(searchParams)
    next.delete('admin')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    const handleOpenEvent = (): void => {
      setAdminOpen(true)
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat) {
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        setAdminOpen(true)
      }
    }
    window.addEventListener(ADMIN_OPEN_EVENT, handleOpenEvent)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener(ADMIN_OPEN_EVENT, handleOpenEvent)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const visibleNotes = adminUnlocked ? store.notes : store.publishedNotes

  const filteredNotes =
    filter === 'All' ? visibleNotes : visibleNotes.filter((note) => note.category === filter)

  const handleToggle = useCallback((id: string): void => {
    setExpandedId((current) => (current === id ? null : id))
  }, [])

  const handleQuickEdit = useCallback((id: string): void => {
    setInitialEditNoteId(id)
    setAdminOpen(true)
  }, [])

  const handleConsumeInitialEdit = useCallback((): void => {
    setInitialEditNoteId(null)
  }, [])

  const countLabel = `${String(filteredNotes.length).padStart(2, '0')} ${
    filteredNotes.length === 1 ? 'ENTRY' : 'ENTRIES'
  }`

  return (
    <PageShell title="Notes — Shashwat Tripathi">
      <header className="pb-10 md:pb-12">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <SectionLabel index="03" label="Notes" />
            <h1 className="mt-4 font-sculpt text-[clamp(3rem,10.5vw,8rem)] font-extrabold leading-[0.88] tracking-sculpt">
              Notes
            </h1>
            <p className="mt-4 max-w-2xl font-sans text-[clamp(1.05rem,1.9vw,1.35rem)] font-medium leading-[1.5] text-ink-secondary">
              Things I&apos;m learning, bugs that actually tripped me up, and AI tools I&apos;ve
              tried.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] tracking-index text-ink-muted tabular-nums">
              {countLabel}
            </span>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              aria-label="Open Notes Admin"
              title="Manage notes"
              data-cursor="link"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-line-hairline bg-canvas/70 text-ink-muted opacity-60 transition-all hover:border-line-strong hover:text-ink hover:opacity-100"
            >
              {adminUnlocked ? (
                <LockOpen size={13} strokeWidth={1.9} aria-hidden="true" />
              ) : (
                <Lock size={13} strokeWidth={1.9} aria-hidden="true" />
              )}
              {store.hasLocalChanges ? (
                <span
                  aria-hidden="true"
                  className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-500"
                />
              ) : null}
            </button>
          </div>
        </div>

        <Reveal delay={0.08}>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Filter notes by category"
              className="inline-flex flex-wrap items-center gap-1 rounded-full border border-line-hairline bg-surface/60 p-1"
            >
              {NOTE_FILTERS.map((category) => {
                const active = filter === category
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-cursor="link"
                    onClick={() => {
                      setFilter(category)
                      setExpandedId(null)
                    }}
                    className={
                      'relative rounded-full px-3.5 py-1.5 font-sans text-[12.5px] font-medium tracking-[-0.01em] transition-colors ' +
                      (active ? 'text-ink-inverted' : 'text-ink-secondary hover:text-ink')
                    }
                  >
                    {active && (
                      <motion.span
                        layoutId="notes-filter"
                        transition={
                          reduceMotion ? { duration: 0 } : { type: 'spring', ...MOTION.NAV_PILL_SPRING }
                        }
                        className="absolute inset-0 rounded-full bg-inverted"
                      />
                    )}
                    <span className="relative z-[1]">{category}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </Reveal>
      </header>

      <section aria-label="Build notes">
        {filteredNotes.length === 0 ? (
          <div className="border-y border-line-hairline py-14 text-center font-mono text-[11px] uppercase tracking-index text-ink-muted">
            No notes in this category yet.
          </div>
        ) : (
          <ul className="divide-y divide-line-hairline border-y border-line-hairline">
            {filteredNotes.map((note) => (
              <NoteRow
                key={note.id}
                note={note}
                isOpen={expandedId === note.id}
                onToggle={handleToggle}
                onQuickEdit={handleQuickEdit}
                adminUnlocked={adminUnlocked}
                pointerFine={pointerFine}
                reduceMotion={reduceMotion}
              />
            ))}
          </ul>
        )}
      </section>

      <section
        aria-label="Continue conversation"
        className="mt-16 flex flex-wrap items-end justify-between gap-6 pt-4"
      >
        <Reveal>
          <p className="font-mono text-[11px] tracking-index text-ink-muted">SWAP NOTES</p>
          <h2 className="mt-2 font-serif text-[clamp(1.7rem,3.6vw,2.6rem)] italic leading-tight text-ink">
            Run into something similar recently?
          </h2>
        </Reveal>

        <Reveal delay={0.06}>
          <TransitionLink to="/connect" className={BUTTON_OUTLINE} holdKey="notes-connect">
            Write a note
          </TransitionLink>
        </Reveal>
      </section>

      <NotesAdminDrawer
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        store={store}
        unlocked={adminUnlocked}
        onUnlockedChange={setAdminUnlocked}
        initialEditNoteId={initialEditNoteId}
        onConsumeInitialEdit={handleConsumeInitialEdit}
      />
    </PageShell>
  )
}

export default Notes
