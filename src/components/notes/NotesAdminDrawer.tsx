import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ChangeEvent, FormEvent, ReactElement } from 'react'
import { InlineNoteText } from './InlineNoteText'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileUp,
  GitBranch,
  Lock,
  LockOpen,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { useSmoothScroll } from '../../context/SmoothScrollContext'
import { useToast } from '../../context/ToastContext'
import type { NotesStoreValue } from '../../hooks/useNotesStore'
import {
  GITHUB_DEFAULT_BRANCH,
  GITHUB_NOTES_PATH,
  GITHUB_OWNER,
  GITHUB_REPO,
  VALID_NOTE_CATEGORIES,
  clearLocalPasscodeHash,
  clearSessionGithubPat,
  formatNotesAsTs,
  getActivePasscodeHash,
  getConfiguredEnvHash,
  getRequiredNoteError,
  getSessionGithubPat,
  getTodayIsoDate,
  publishNotesToGitHub,
  setAdminSessionUnlocked,
  setLocalPasscodeHash,
  setSessionGithubPat,
  sha256Hex,
  validateNoteContent,
} from '../../lib/notesAdmin'
import { MOTION } from '../../types/portfolio'
import type { NoteCategory, NoteEntry } from '../../types/portfolio'

type DrawerTab = 'curate' | 'edit' | 'sync'

interface NoteFormState {
  id: string | null
  title: string
  category: NoteCategory
  date: string
  status: 'Published' | 'Draft'
  pinned: boolean
  tagsInput: string
  summary: string
  detail: string
  repoUrl: string
  linkLabel: string
}

interface NotesAdminDrawerProps {
  open: boolean
  onClose: () => void
  store: NotesStoreValue
  unlocked: boolean
  onUnlockedChange: (unlocked: boolean) => void
  initialEditNoteId: string | null
  onConsumeInitialEdit: () => void
}

function createEmptyForm(): NoteFormState {
  return {
    id: null,
    title: '',
    category: 'Learning',
    date: getTodayIsoDate(),
    status: 'Published',
    pinned: false,
    tagsInput: '',
    summary: '',
    detail: '',
    repoUrl: '',
    linkLabel: '',
  }
}

function formFromNote(note: NoteEntry): NoteFormState {
  return {
    id: note.id,
    title: note.title,
    category: note.category,
    date: note.date,
    status: note.status === 'Draft' ? 'Draft' : 'Published',
    pinned: Boolean(note.pinned),
    tagsInput: (note.tags ?? []).join(', '),
    summary: note.summary,
    detail: note.detail,
    repoUrl: note.repoUrl ?? '',
    linkLabel: note.linkLabel ?? '',
  }
}

function parseTagsInput(raw: string): string[] {
  const result: string[] = []
  for (const part of raw.split(',')) {
    const cleaned = part.trim()
    if (cleaned && !result.includes(cleaned)) {
      result.push(cleaned)
    }
  }
  return result
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    return fallbackCopyText(text)
  }
  return fallbackCopyText(text)
}

function fallbackCopyText(text: string): boolean {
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

function triggerJsonDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const INPUT_CLASS =
  'min-h-[42px] w-full rounded-lg border border-line-hairline bg-canvas/80 px-3 py-2 font-sans text-[14px] text-ink placeholder:text-ink-muted/80 transition-colors focus:border-line-strong focus:outline-none'

const LABEL_CLASS =
  'block font-mono text-[10.5px] uppercase tracking-index text-ink-muted'

const ICON_BTN_CLASS =
  'inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg border border-line-hairline bg-canvas/60 text-ink-secondary transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-35'

export function NotesAdminDrawer({
  open,
  onClose,
  store,
  unlocked,
  onUnlockedChange,
  initialEditNoteId,
  onConsumeInitialEdit,
}: NotesAdminDrawerProps): ReactElement {
  const reduceMotion = Boolean(useReducedMotion())
  const { setLocked } = useSmoothScroll()
  const { showToast } = useToast()

  const [tab, setTab] = useState<DrawerTab>('curate')
  const [form, setForm] = useState<NoteFormState>(() => createEmptyForm())
  const [showPreview, setShowPreview] = useState<boolean>(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [confirmResetSeed, setConfirmResetSeed] = useState<boolean>(false)
  const [confirmResetPasscode, setConfirmResetPasscode] = useState<boolean>(false)

  const [hashInfo, setHashInfo] = useState(() => getActivePasscodeHash())
  const [passcodeInput, setPasscodeInput] = useState<string>('')
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState<string>('')
  const [showPasscode, setShowPasscode] = useState<boolean>(false)
  const [gateError, setGateError] = useState<string | null>(null)
  const [gateBusy, setGateBusy] = useState<boolean>(false)
  const [showEnvHelper, setShowEnvHelper] = useState<boolean>(false)

  const [importText, setImportText] = useState<string>('')
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [showGithubCard, setShowGithubCard] = useState<boolean>(false)
  const [ghBranch, setGhBranch] = useState<string>(GITHUB_DEFAULT_BRANCH)
  const [ghMessage, setGhMessage] = useState<string>('notes: update curated build notes')
  const [ghPat, setGhPat] = useState<string>(() => getSessionGithubPat())
  const [showGhPat, setShowGhPat] = useState<boolean>(false)
  const [rememberPatInTab, setRememberPatInTab] = useState<boolean>(() =>
    Boolean(getSessionGithubPat()),
  )
  const [publishBusy, setPublishBusy] = useState<boolean>(false)
  const [publishResult, setPublishResult] = useState<
    { ok: true; commitUrl: string } | { ok: false; error: string } | null
  >(null)

  const scrollBodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) {
      return undefined
    }
    setHashInfo(getActivePasscodeHash())
    setGateError(null)
    setLocked(true)

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      setLocked(false)
    }
  }, [open, onClose, setLocked])

  useEffect(() => {
    if (!open || !unlocked || !initialEditNoteId) {
      return
    }
    const target = store.notes.find((item) => item.id === initialEditNoteId)
    if (target) {
      setForm(formFromNote(target))
      setFormError(null)
      setShowPreview(false)
      setTab('edit')
      scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' })
    }
    onConsumeInitialEdit()
  }, [open, unlocked, initialEditNoteId, store.notes, onConsumeInitialEdit])

  const draftTags = useMemo(() => parseTagsInput(form.tagsInput), [form.tagsInput])

  const liveWarnings = useMemo(() => {
    const partial: Partial<NoteEntry> = {
      title: form.title,
      category: form.category,
      date: form.date,
      summary: form.summary,
      detail: form.detail,
      repoUrl: form.repoUrl || undefined,
      linkLabel: form.linkLabel || undefined,
      tags: draftTags,
    }
    return validateNoteContent(partial)
  }, [form, draftTags])

  const handleLock = useCallback((): void => {
    setAdminSessionUnlocked(false)
    clearSessionGithubPat()
    setGhPat('')
    setRememberPatInTab(false)
    setPasscodeInput('')
    setConfirmPasscodeInput('')
    setGateError(null)
    setPublishResult(null)
    setConfirmDeleteId(null)
    setConfirmResetSeed(false)
    onUnlockedChange(false)
    showToast('Notes editor locked')
  }, [onUnlockedChange, showToast])

  const handleUnlockSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (gateBusy) {
      return
    }
    setGateError(null)
    const active = getActivePasscodeHash()
    if (!active.hash) {
      setHashInfo(active)
      return
    }
    if (!passcodeInput) {
      setGateError('Enter your passcode to unlock.')
      return
    }
    setGateBusy(true)
    try {
      const digest = await sha256Hex(passcodeInput)
      if (digest !== active.hash) {
        setGateError('Passcode did not match. Try again.')
        return
      }
      setAdminSessionUnlocked(true)
      setPasscodeInput('')
      onUnlockedChange(true)
      showToast('Notes studio unlocked')
    } catch (error) {
      setGateError(error instanceof Error ? error.message : 'Unable to verify passcode.')
    } finally {
      setGateBusy(false)
    }
  }

  const handleSetupSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (gateBusy) {
      return
    }
    setGateError(null)
    if (passcodeInput.length < 6) {
      setGateError('Choose a passcode with at least 6 characters.')
      return
    }
    if (passcodeInput !== confirmPasscodeInput) {
      setGateError('Passcodes do not match.')
      return
    }
    setGateBusy(true)
    try {
      const digest = await sha256Hex(passcodeInput)
      setLocalPasscodeHash(digest)
      setAdminSessionUnlocked(true)
      setHashInfo(getActivePasscodeHash())
      setPasscodeInput('')
      setConfirmPasscodeInput('')
      setShowEnvHelper(true)
      onUnlockedChange(true)
      showToast('Device passcode set and unlocked')
    } catch (error) {
      setGateError(error instanceof Error ? error.message : 'Unable to save passcode hash.')
    } finally {
      setGateBusy(false)
    }
  }

  const handleResetLocalPasscode = (): void => {
    if (!confirmResetPasscode) {
      setConfirmResetPasscode(true)
      return
    }
    clearLocalPasscodeHash()
    setConfirmResetPasscode(false)
    setPasscodeInput('')
    setConfirmPasscodeInput('')
    setGateError(null)
    setHashInfo(getActivePasscodeHash())
    showToast('Local device passcode cleared')
  }

  const handleStartNewNote = (): void => {
    setForm(createEmptyForm())
    setFormError(null)
    setShowPreview(false)
    setTab('edit')
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleEditNote = (note: NoteEntry): void => {
    setForm(formFromNote(note))
    setFormError(null)
    setShowPreview(false)
    setTab('edit')
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleSaveNote = (event: FormEvent): void => {
    event.preventDefault()
    const candidate: Partial<NoteEntry> = {
      title: form.title,
      category: form.category,
      date: form.date,
      summary: form.summary,
      detail: form.detail,
      repoUrl: form.repoUrl || undefined,
      linkLabel: form.linkLabel || undefined,
      tags: draftTags,
    }
    const blockingError = getRequiredNoteError(candidate)
    if (blockingError) {
      setFormError(blockingError)
      return
    }

    setFormError(null)
    if (form.id) {
      store.updateNote(form.id, {
        title: form.title,
        category: form.category,
        date: form.date,
        status: form.status,
        pinned: form.pinned,
        tags: draftTags,
        summary: form.summary,
        detail: form.detail,
        repoUrl: form.repoUrl,
        linkLabel: form.linkLabel,
      })
      showToast('Note updated locally')
    } else {
      store.addNote({
        title: form.title,
        category: form.category,
        date: form.date,
        status: form.status,
        pinned: form.pinned,
        tags: draftTags,
        summary: form.summary,
        detail: form.detail,
        repoUrl: form.repoUrl,
        linkLabel: form.linkLabel,
      })
      showToast('Note added locally')
    }

    setForm(createEmptyForm())
    setShowPreview(false)
    setTab('curate')
  }

  const handleCopyEnvVar = async (): Promise<void> => {
    if (!hashInfo.hash) {
      return
    }
    const ok = await copyToClipboard(`VITE_NOTES_ADMIN_HASH=${hashInfo.hash}`)
    showToast(ok ? 'Copied Vercel env variable' : 'Could not copy automatically')
  }

  const handleCopyJson = async (): Promise<void> => {
    const ok = await copyToClipboard(store.exportJson())
    showToast(ok ? 'Copied notes.json' : 'Could not copy JSON')
  }

  const handleCopyTs = async (): Promise<void> => {
    const ok = await copyToClipboard(formatNotesAsTs(store.notes))
    showToast(ok ? 'Copied TypeScript snippet' : 'Could not copy TypeScript snippet')
  }

  const handleDownloadJson = (): void => {
    triggerJsonDownload('notes.json', store.exportJson())
    showToast('Downloaded notes.json')
  }

  const handleImportSubmit = (): void => {
    const trimmed = importText.trim()
    if (!trimmed) {
      setImportFeedback({ ok: false, text: 'Paste a JSON array of notes or choose a .json file.' })
      return
    }
    const result = store.importJson(trimmed)
    if (!result.ok) {
      setImportFeedback({ ok: false, text: result.error })
      return
    }
    setImportText('')
    setImportFeedback({ ok: true, text: `Imported ${result.count} notes into local preview.` })
    showToast(`Imported ${result.count} notes`)
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) {
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : ''
      const result = store.importJson(content)
      if (!result.ok) {
        setImportFeedback({ ok: false, text: result.error })
        return
      }
      setImportFeedback({
        ok: true,
        text: `Imported ${result.count} notes from ${file.name}.`,
      })
      showToast(`Imported ${result.count} notes`)
    }
    reader.onerror = () => {
      setImportFeedback({ ok: false, text: 'Could not read the selected file.' })
    }
    reader.readAsText(file)
  }

  const handlePatChange = (value: string): void => {
    setGhPat(value)
    if (rememberPatInTab) {
      setSessionGithubPat(value)
    }
  }

  const handleRememberPatToggle = (checked: boolean): void => {
    setRememberPatInTab(checked)
    if (checked) {
      setSessionGithubPat(ghPat)
    } else {
      clearSessionGithubPat()
    }
  }

  const handlePublish = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (publishBusy) {
      return
    }
    setPublishResult(null)
    setPublishBusy(true)
    try {
      const result = await publishNotesToGitHub({
        notes: store.notes,
        token: ghPat,
        branch: ghBranch,
        message: ghMessage,
      })
      if (result.ok) {
        setPublishResult({ ok: true, commitUrl: result.commitUrl })
        showToast('Committed notes.json to GitHub')
      } else {
        setPublishResult({ ok: false, error: result.error })
      }
    } finally {
      setPublishBusy(false)
    }
  }

  const pinnedCount = useMemo(
    () => store.notes.filter((note) => Boolean(note.pinned)).length,
    [store.notes],
  )
  const draftCount = useMemo(
    () => store.notes.filter((note) => note.status === 'Draft').length,
    [store.notes],
  )
  const envConfigured = Boolean(getConfiguredEnvHash())

  const drawerNode = (
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Notes Admin Studio"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2, ease: MOTION.PAGE_REVEAL_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-end justify-end bg-black/45 backdrop-blur-sm md:items-stretch"
        >
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { y: 40, x: 0, opacity: 0.96 }}
            animate={{ y: 0, x: 0, opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { y: 36, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.28, ease: MOTION.PAGE_REVEAL_EASE }}
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-line-strong bg-elevated text-ink shadow-[0_24px_80px_rgba(0,0,0,0.34)] md:h-full md:max-h-none md:w-full md:max-w-[580px] md:rounded-none md:border-l md:border-t-0"
          >
            <span
              aria-hidden="true"
              className="crop-mark left-3 top-3 hidden opacity-45 md:block"
            />

            <header className="flex-none border-b border-line-hairline bg-elevated/95 px-4 pb-3.5 pt-4 backdrop-blur-sm sm:px-6 md:pl-8">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-index text-ink-muted">
                      NOTES STUDIO
                    </span>
                    {unlocked ? (
                      <span
                        className={
                          'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-index ' +
                          (store.hasLocalChanges
                            ? 'border-amber-600/40 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                            : 'border-line-hairline bg-canvas/70 text-ink-secondary')
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={
                            'h-1.5 w-1.5 rounded-full ' +
                            (store.hasLocalChanges ? 'bg-amber-500' : 'bg-signal')
                          }
                        />
                        {store.hasLocalChanges ? 'LOCAL EDITS UNSAVED' : 'MATCHES LIVE SITE'}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-1 font-display text-[20px] font-semibold tracking-[-0.025em] text-ink">
                    {unlocked ? 'Curate build notes' : 'Unlock Notes Admin'}
                  </h2>
                </div>

                <div className="flex flex-none items-center gap-2">
                  {unlocked ? (
                    <button
                      type="button"
                      onClick={handleLock}
                      data-cursor="link"
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-line-hairline bg-canvas/60 px-3 font-mono text-[10px] uppercase tracking-index text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
                    >
                      <Lock size={13} aria-hidden="true" />
                      <span>Lock</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close Notes Admin"
                    data-cursor="link"
                    className={ICON_BTN_CLASS}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {unlocked ? (
                <div
                  role="tablist"
                  aria-label="Notes studio sections"
                  className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-line-hairline bg-canvas/60 p-1"
                >
                  {(
                    [
                      { id: 'curate', label: 'Curate' },
                      { id: 'edit', label: form.id ? 'Edit note' : 'Add / Edit' },
                      { id: 'sync', label: 'Sync & Publish' },
                    ] as ReadonlyArray<{ id: DrawerTab; label: string }>
                  ).map((item) => {
                    const active = tab === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        data-cursor="link"
                        onClick={() => {
                          setTab(item.id)
                          scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' })
                        }}
                        className={
                          'relative min-h-[40px] rounded-lg px-2 font-sans text-[12.5px] font-medium transition-colors ' +
                          (active ? 'text-ink-inverted' : 'text-ink-secondary hover:text-ink')
                        }
                      >
                        {active ? (
                          <motion.span
                            layoutId="notes-admin-tab"
                            transition={
                              reduceMotion
                                ? { duration: 0 }
                                : { type: 'spring', ...MOTION.NAV_PILL_SPRING }
                            }
                            className="absolute inset-0 rounded-lg bg-inverted"
                          />
                        ) : null}
                        <span className="relative z-[1] truncate">{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              ) : null}
            </header>

            <div
              ref={scrollBodyRef}
              data-lenis-prevent
              className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 pb-10 sm:px-6 md:pl-8"
            >
              {!unlocked ? (
                <div className="space-y-5">
                  <div className="rounded-xl border border-line-hairline bg-canvas/55 p-4 text-[13px] leading-[1.6] text-ink-secondary">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck
                        size={16}
                        className="mt-0.5 flex-none text-ink-muted"
                        aria-hidden="true"
                      />
                      <p>
                        This passcode keeps the editor tucked away on your device. Live publishing
                        permissions are verified by GitHub using your own personal access token.
                      </p>
                    </div>
                  </div>

                  {hashInfo.source === 'none' ? (
                    <form onSubmit={(event) => void handleSetupSubmit(event)} className="space-y-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-index text-ink-muted">
                          FIRST-TIME SETUP · NO VERCEL HASH SET
                        </p>
                        <p className="mt-1.5 text-[14px] leading-[1.55] text-ink-secondary">
                          Set a device passcode (at least 6 characters). Only its SHA-256 hash is
                          saved locally on this browser, and you can copy it for Vercel right after.
                        </p>
                      </div>

                      <div>
                        <label htmlFor="notes-setup-pass" className={LABEL_CLASS}>
                          New passcode
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            id="notes-setup-pass"
                            type={showPasscode ? 'text' : 'password'}
                            value={passcodeInput}
                            onChange={(event) => setPasscodeInput(event.target.value)}
                            autoComplete="new-password"
                            placeholder="At least 6 characters"
                            className={INPUT_CLASS + ' pr-11'}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasscode((value) => !value)}
                            aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                            data-cursor="link"
                            className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:text-ink"
                          >
                            {showPasscode ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="notes-setup-confirm" className={LABEL_CLASS}>
                          Confirm passcode
                        </label>
                        <input
                          id="notes-setup-confirm"
                          type={showPasscode ? 'text' : 'password'}
                          value={confirmPasscodeInput}
                          onChange={(event) => setConfirmPasscodeInput(event.target.value)}
                          autoComplete="new-password"
                          placeholder="Type it again"
                          className={INPUT_CLASS + ' mt-1.5'}
                        />
                      </div>

                      {gateError ? (
                        <p
                          role="alert"
                          className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-[13px] text-red-700 dark:text-red-300"
                        >
                          {gateError}
                        </p>
                      ) : null}

                      <button
                        type="submit"
                        disabled={gateBusy}
                        data-cursor="link"
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-inverted px-5 font-sans text-[14px] font-medium text-ink-inverted transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        <LockOpen size={15} aria-hidden="true" />
                        <span>{gateBusy ? 'Hashing...' : 'Set passcode & unlock'}</span>
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={(event) => void handleUnlockSubmit(event)} className="space-y-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-index text-ink-muted">
                          {hashInfo.source === 'env'
                            ? 'VERCEL ENV PASSCODE ACTIVE'
                            : 'LOCAL DEVICE PASSCODE ACTIVE'}
                        </p>
                      </div>

                      <div>
                        <label htmlFor="notes-unlock-pass" className={LABEL_CLASS}>
                          Passcode
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            id="notes-unlock-pass"
                            type={showPasscode ? 'text' : 'password'}
                            value={passcodeInput}
                            onChange={(event) => setPasscodeInput(event.target.value)}
                            autoComplete="current-password"
                            placeholder="Enter passcode"
                            className={INPUT_CLASS + ' pr-11'}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasscode((value) => !value)}
                            aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                            data-cursor="link"
                            className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:text-ink"
                          >
                            {showPasscode ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                      </div>

                      {gateError ? (
                        <p
                          role="alert"
                          className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-[13px] text-red-700 dark:text-red-300"
                        >
                          {gateError}
                        </p>
                      ) : null}

                      <button
                        type="submit"
                        disabled={gateBusy}
                        data-cursor="link"
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-inverted px-5 font-sans text-[14px] font-medium text-ink-inverted transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        <LockOpen size={15} aria-hidden="true" />
                        <span>{gateBusy ? 'Checking...' : 'Unlock studio'}</span>
                      </button>

                      {hashInfo.source === 'local' ? (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={handleResetLocalPasscode}
                            data-cursor="link"
                            className="inline-flex min-h-[40px] items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-index text-ink-muted underline underline-offset-4 hover:text-ink"
                          >
                            {confirmResetPasscode
                              ? 'Tap again to clear local passcode'
                              : 'Forgot device passcode? Reset'}
                          </button>
                          {confirmResetPasscode ? (
                            <button
                              type="button"
                              onClick={() => setConfirmResetPasscode(false)}
                              className="ml-3 font-mono text-[10.5px] uppercase tracking-index text-ink-secondary hover:text-ink"
                            >
                              Cancel
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </form>
                  )}

                  {hashInfo.source === 'local' && hashInfo.hash ? (
                    <div className="rounded-xl border border-line-hairline bg-canvas/45">
                      <button
                        type="button"
                        onClick={() => setShowEnvHelper((value) => !value)}
                        data-cursor="link"
                        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left font-mono text-[10.5px] uppercase tracking-index text-ink-secondary hover:text-ink"
                      >
                        <span>Site-wide Vercel env var</span>
                        <ChevronDown
                          size={14}
                          className={
                            'transition-transform duration-200 ' +
                            (showEnvHelper ? 'rotate-180' : '')
                          }
                        />
                      </button>
                      {showEnvHelper ? (
                        <div className="space-y-3 border-t border-line-hairline px-4 py-3.5 text-[12.5px] leading-[1.55] text-ink-secondary">
                          <p>
                            Add this environment variable in Vercel to lock the editor with the same
                            passcode across your phone, iPad, and laptop.
                          </p>
                          <div className="overflow-x-auto rounded-lg border border-line-hairline bg-canvas px-3 py-2 font-mono text-[11px] text-ink">
                            VITE_NOTES_ADMIN_HASH={hashInfo.hash}
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopyEnvVar()}
                            data-cursor="link"
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line-strong px-4 font-sans text-[12.5px] font-medium text-ink hover:bg-surface"
                          >
                            <Copy size={13} aria-hidden="true" />
                            <span>Copy env line</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {unlocked && tab === 'curate' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10.5px] uppercase tracking-index text-ink-muted tabular-nums">
                      <span>{store.publishedNotes.length} PUBLISHED</span>
                      <span>·</span>
                      <span>{draftCount} DRAFT</span>
                      <span>·</span>
                      <span>{pinnedCount} PINNED</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartNewNote}
                      data-cursor="link"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-inverted px-4 font-sans text-[13px] font-medium text-ink-inverted transition-opacity hover:opacity-90"
                    >
                      <Plus size={14} aria-hidden="true" />
                      <span>New note</span>
                    </button>
                  </div>

                  {store.notes.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-line-hairline px-4 py-10 text-center text-[14px] text-ink-muted">
                      No notes yet. Tap New note to write your first entry.
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {store.notes.map((note, idx) => {
                        const prev = idx > 0 ? store.notes[idx - 1] : null
                        const next = idx < store.notes.length - 1 ? store.notes[idx + 1] : null
                        const canMoveUp =
                          prev !== null && Boolean(prev.pinned) === Boolean(note.pinned)
                        const canMoveDown =
                          next !== null && Boolean(next.pinned) === Boolean(note.pinned)
                        const isDraft = note.status === 'Draft'
                        const confirmingDelete = confirmDeleteId === note.id

                        return (
                          <li
                            key={note.id}
                            className={
                              'rounded-xl border p-3.5 transition-colors ' +
                              (isDraft
                                ? 'border-dashed border-line-strong/45 bg-canvas/45'
                                : 'border-line-hairline bg-canvas/70')
                            }
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[10px] uppercase tracking-index text-ink-muted tabular-nums">
                                {note.date}
                              </span>
                              <span className="rounded-full border border-line-hairline bg-elevated px-2 py-0.5 text-[10.5px] font-medium text-ink-secondary">
                                {note.category}
                              </span>
                              {note.pinned ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-line-strong/40 bg-elevated px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-index text-ink">
                                  <Pin size={10} aria-hidden="true" />
                                  PINNED
                                </span>
                              ) : null}
                              {isDraft ? (
                                <span className="rounded-full border border-amber-600/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-index text-amber-800 dark:text-amber-200">
                                  DRAFT
                                </span>
                              ) : null}
                            </div>

                            <h3 className="mt-2 font-sans text-[15px] font-semibold leading-[1.35] text-ink">
                              {note.title}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-[12.5px] leading-[1.5] text-ink-secondary">
                              {note.summary}
                            </p>

                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={!canMoveUp}
                                onClick={() => store.moveNote(note.id, 'up')}
                                aria-label={`Move "${note.title}" up`}
                                title="Move up"
                                data-cursor="link"
                                className={ICON_BTN_CLASS}
                              >
                                <ArrowUp size={14} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={!canMoveDown}
                                onClick={() => store.moveNote(note.id, 'down')}
                                aria-label={`Move "${note.title}" down`}
                                title="Move down"
                                data-cursor="link"
                                className={ICON_BTN_CLASS}
                              >
                                <ArrowDown size={14} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  store.togglePin(note.id)
                                  showToast(note.pinned ? 'Unpinned note' : 'Pinned note to top')
                                }}
                                aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                                title={note.pinned ? 'Unpin' : 'Pin to top'}
                                data-cursor="link"
                                className={
                                  ICON_BTN_CLASS +
                                  (note.pinned ? ' border-line-strong text-ink' : '')
                                }
                              >
                                {note.pinned ? (
                                  <PinOff size={14} aria-hidden="true" />
                                ) : (
                                  <Pin size={14} aria-hidden="true" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  store.toggleStatus(note.id)
                                  showToast(isDraft ? 'Marked as Published' : 'Moved to Draft')
                                }}
                                data-cursor="link"
                                className="inline-flex min-h-[40px] items-center rounded-lg border border-line-hairline bg-canvas/60 px-2.5 font-mono text-[10px] uppercase tracking-index text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
                              >
                                {isDraft ? 'Publish' : 'Set Draft'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEditNote(note)}
                                aria-label={`Edit "${note.title}"`}
                                title="Edit"
                                data-cursor="link"
                                className={ICON_BTN_CLASS}
                              >
                                <Pencil size={14} aria-hidden="true" />
                              </button>

                              {confirmingDelete ? (
                                <div className="ml-auto flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      store.deleteNote(note.id)
                                      setConfirmDeleteId(null)
                                      showToast('Note deleted locally')
                                    }}
                                    data-cursor="link"
                                    className="inline-flex min-h-[40px] items-center rounded-lg border border-red-500/50 bg-red-500/15 px-2.5 font-mono text-[10px] uppercase tracking-index text-red-700 hover:bg-red-500/25 dark:text-red-300"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    data-cursor="link"
                                    className="inline-flex min-h-[40px] items-center rounded-lg border border-line-hairline px-2.5 font-mono text-[10px] uppercase tracking-index text-ink-secondary hover:text-ink"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(note.id)}
                                  aria-label={`Delete "${note.title}"`}
                                  title="Delete"
                                  data-cursor="link"
                                  className={ICON_BTN_CLASS + ' ml-auto hover:border-red-500/50 hover:text-red-600'}
                                >
                                  <Trash2 size={14} aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              ) : null}

              {unlocked && tab === 'edit' ? (
                <form onSubmit={handleSaveNote} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[10.5px] uppercase tracking-index text-ink-muted">
                      {form.id ? `EDITING · ${form.id}` : 'NEW NOTE ENTRY'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowPreview((value) => !value)}
                      data-cursor="link"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line-hairline bg-canvas/70 px-3 font-mono text-[10px] uppercase tracking-index text-ink-secondary hover:border-line-strong hover:text-ink"
                    >
                      {showPreview ? <Pencil size={12} /> : <Eye size={12} />}
                      <span>{showPreview ? 'Back to form' : 'Live preview'}</span>
                    </button>
                  </div>

                  {showPreview ? (
                    <div className="rounded-xl border border-line-hairline bg-canvas/85 p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <time className="font-mono text-[11px] tracking-index text-ink-muted tabular-nums">
                          {(form.date || getTodayIsoDate()).toUpperCase()}
                        </time>
                        <span className="rounded-full border border-line-hairline bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                          {form.category}
                        </span>
                        {form.pinned ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-line-strong/40 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-index text-ink">
                            <Pin size={10} aria-hidden="true" />
                            PINNED
                          </span>
                        ) : null}
                        {form.status === 'Draft' ? (
                          <span className="rounded-full border border-amber-600/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-index text-amber-800 dark:text-amber-200">
                            DRAFT
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-3 font-sans text-[20px] font-semibold leading-[1.3] tracking-[-0.02em] text-ink">
                        {form.title || 'Untitled note'}
                      </h3>
                      <p className="mt-2 text-[14.5px] leading-[1.65] text-ink-secondary">
                        <InlineNoteText text={form.summary || 'Your short summary appears here.'} />
                      </p>
                      <div className="mt-4 border-t border-line-hairline pt-4 text-[14.5px] leading-[1.72] text-ink-secondary">
                        <InlineNoteText
                          text={
                            form.detail ||
                            'Your full note body appears here with inline `code` and [links](https://github.com/ShashwatTripathi08).'
                          }
                        />
                      </div>
                      {draftTags.length > 0 ? (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {draftTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-line-hairline bg-surface/80 px-2.5 py-0.5 font-mono text-[10px] tracking-index text-ink-muted"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      {form.repoUrl.trim() ? (
                        <div className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-ink underline underline-offset-4">
                          <span>{form.linkLabel.trim() || 'View link'}</span>
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <>
                      <div>
                        <label htmlFor="note-field-title" className={LABEL_CLASS}>
                          Title *
                        </label>
                        <input
                          id="note-field-title"
                          type="text"
                          value={form.title}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, title: event.target.value }))
                          }
                          placeholder="What did you learn or fix?"
                          className={INPUT_CLASS + ' mt-1.5'}
                        />
                      </div>

                      <div>
                        <span className={LABEL_CLASS}>Category *</span>
                        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                          {VALID_NOTE_CATEGORIES.map((cat) => {
                            const active = form.category === cat
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setForm((prev) => ({ ...prev, category: cat }))}
                                data-cursor="link"
                                className={
                                  'min-h-[40px] rounded-lg border px-2 text-[12px] font-medium transition-colors ' +
                                  (active
                                    ? 'border-line-strong bg-inverted text-ink-inverted'
                                    : 'border-line-hairline bg-canvas/70 text-ink-secondary hover:border-line-strong hover:text-ink')
                                }
                              >
                                {cat}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="note-field-date" className={LABEL_CLASS}>
                            Date *
                          </label>
                          <input
                            id="note-field-date"
                            type="text"
                            value={form.date}
                            onChange={(event) =>
                              setForm((prev) => ({ ...prev, date: event.target.value }))
                            }
                            placeholder="YYYY-MM-DD or Dec 2026"
                            className={INPUT_CLASS + ' mt-1.5 font-mono text-[13px]'}
                          />
                        </div>

                        <div>
                          <span className={LABEL_CLASS}>Visibility</span>
                          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                            {(['Published', 'Draft'] as const).map((statusOption) => {
                              const active = form.status === statusOption
                              return (
                                <button
                                  key={statusOption}
                                  type="button"
                                  onClick={() =>
                                    setForm((prev) => ({ ...prev, status: statusOption }))
                                  }
                                  data-cursor="link"
                                  className={
                                    'min-h-[42px] rounded-lg border px-2 text-[12.5px] font-medium transition-colors ' +
                                    (active
                                      ? 'border-line-strong bg-inverted text-ink-inverted'
                                      : 'border-line-hairline bg-canvas/70 text-ink-secondary hover:border-line-strong hover:text-ink')
                                  }
                                >
                                  {statusOption}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      </div>

                      <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-line-hairline bg-canvas/55 px-3.5 py-2">
                        <span className="flex items-center gap-2 text-[13.5px] font-medium text-ink">
                          <Pin size={14} className="text-ink-muted" aria-hidden="true" />
                          Pin this note to the top
                        </span>
                        <input
                          type="checkbox"
                          checked={form.pinned}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, pinned: event.target.checked }))
                          }
                          className="h-5 w-5 accent-[var(--ink-primary)]"
                        />
                      </label>

                      <div>
                        <label htmlFor="note-field-tags" className={LABEL_CLASS}>
                          Tags (comma separated)
                        </label>
                        <input
                          id="note-field-tags"
                          type="text"
                          value={form.tagsInput}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, tagsInput: event.target.value }))
                          }
                          placeholder="TypeScript, CSS, Debugging"
                          className={INPUT_CLASS + ' mt-1.5'}
                        />
                        {draftTags.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {draftTags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-line-hairline bg-canvas px-2.5 py-0.5 font-mono text-[10px] tracking-index text-ink-muted"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div>
                        <label htmlFor="note-field-summary" className={LABEL_CLASS}>
                          Summary *
                        </label>
                        <textarea
                          id="note-field-summary"
                          rows={2}
                          value={form.summary}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, summary: event.target.value }))
                          }
                          placeholder="One crisp takeaway line shown on cards."
                          className={INPUT_CLASS + ' mt-1.5 min-h-[74px] resize-y leading-[1.5]'}
                        />
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label htmlFor="note-field-detail" className={LABEL_CLASS}>
                            Detail body *
                          </label>
                          <span className="font-mono text-[10px] text-ink-muted">
                            Supports `code` and [label](https://...)
                          </span>
                        </div>
                        <textarea
                          id="note-field-detail"
                          rows={5}
                          value={form.detail}
                          onChange={(event) =>
                            setForm((prev) => ({ ...prev, detail: event.target.value }))
                          }
                          placeholder="Explain what tripped you up, what clicked, and what you kept."
                          className={INPUT_CLASS + ' mt-1.5 min-h-[120px] resize-y leading-[1.6]'}
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="note-field-url" className={LABEL_CLASS}>
                            Optional link URL
                          </label>
                          <input
                            id="note-field-url"
                            type="url"
                            value={form.repoUrl}
                            onChange={(event) =>
                              setForm((prev) => ({ ...prev, repoUrl: event.target.value }))
                            }
                            placeholder="https://github.com/..."
                            className={INPUT_CLASS + ' mt-1.5 text-[13px]'}
                          />
                        </div>
                        <div>
                          <label htmlFor="note-field-link-label" className={LABEL_CLASS}>
                            Link label
                          </label>
                          <input
                            id="note-field-link-label"
                            type="text"
                            value={form.linkLabel}
                            onChange={(event) =>
                              setForm((prev) => ({ ...prev, linkLabel: event.target.value }))
                            }
                            placeholder="STPortfolio_P4"
                            className={INPUT_CLASS + ' mt-1.5'}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {liveWarnings.length > 0 ? (
                    <div
                      role="status"
                      className="rounded-xl border border-amber-600/40 bg-amber-500/10 p-3.5 text-[12.5px] leading-[1.5] text-amber-900 dark:text-amber-200"
                    >
                      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-index">
                        <AlertTriangle size={13} aria-hidden="true" />
                        <span>Checks ({liveWarnings.length})</span>
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-4">
                        {liveWarnings.map((warning, idx) => (
                          <li key={`warn-${idx}`}>{warning}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {formError ? (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-[13px] text-red-700 dark:text-red-300"
                    >
                      {formError}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      data-cursor="link"
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-inverted px-5 font-sans text-[14px] font-medium text-ink-inverted transition-opacity hover:opacity-90"
                    >
                      <Check size={15} aria-hidden="true" />
                      <span>{form.id ? 'Save changes' : 'Save note'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setForm(createEmptyForm())
                        setFormError(null)
                        setShowPreview(false)
                        setTab('curate')
                      }}
                      data-cursor="link"
                      className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong px-5 font-sans text-[14px] font-medium text-ink hover:bg-surface"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : null}

              {unlocked && tab === 'sync' ? (
                <div className="space-y-4">
                  <section className="space-y-3 rounded-xl border border-line-hairline bg-canvas/65 p-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-index text-ink-muted">
                        ZERO-TOKEN SYNC
                      </p>
                      <p className="mt-1 text-[13px] leading-[1.55] text-ink-secondary">
                        Export your curated notes to commit into{' '}
                        <code className="rounded border border-line-hairline bg-elevated px-1 font-mono text-[11px] text-ink">
                          {GITHUB_NOTES_PATH}
                        </code>{' '}
                        manually, or import a backup JSON anytime.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2 xs:grid-cols-3">
                      <button
                        type="button"
                        onClick={() => void handleCopyJson()}
                        data-cursor="link"
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-line-hairline bg-elevated px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong"
                      >
                        <Copy size={14} aria-hidden="true" />
                        <span>Copy JSON</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadJson}
                        data-cursor="link"
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-line-hairline bg-elevated px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong"
                      >
                        <Download size={14} aria-hidden="true" />
                        <span>Download</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyTs()}
                        data-cursor="link"
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-line-hairline bg-elevated px-3 text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong"
                      >
                        <Code2 size={14} aria-hidden="true" />
                        <span>Copy TS</span>
                      </button>
                    </div>

                    <div className="space-y-2 border-t border-line-hairline pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="notes-import-json" className={LABEL_CLASS}>
                          Import JSON
                        </label>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          data-cursor="link"
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line-hairline bg-elevated px-3 font-mono text-[10px] uppercase tracking-index text-ink-secondary hover:border-line-strong hover:text-ink"
                        >
                          <FileUp size={12} aria-hidden="true" />
                          <span>Upload .json</span>
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".json,application/json"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </div>
                      <textarea
                        id="notes-import-json"
                        rows={4}
                        value={importText}
                        onChange={(event) => setImportText(event.target.value)}
                        placeholder="Paste a notes.json array here..."
                        className={INPUT_CLASS + ' font-mono text-[12px] leading-[1.45]'}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleImportSubmit}
                          data-cursor="link"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line-strong px-4 text-[12.5px] font-medium text-ink hover:bg-surface"
                        >
                          <span>Validate &amp; import</span>
                        </button>

                        {confirmResetSeed ? (
                          <div className="ml-auto flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                store.resetToSeed()
                                setConfirmResetSeed(false)
                                setImportFeedback(null)
                                showToast('Reset to live notes.json')
                              }}
                              data-cursor="link"
                              className="inline-flex min-h-[40px] items-center rounded-full border border-red-500/50 bg-red-500/15 px-3.5 font-mono text-[10px] uppercase tracking-index text-red-700 dark:text-red-300"
                            >
                              Confirm reset
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmResetSeed(false)}
                              className="inline-flex min-h-[40px] items-center px-2 font-mono text-[10px] uppercase tracking-index text-ink-secondary hover:text-ink"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!store.hasLocalChanges}
                            onClick={() => setConfirmResetSeed(true)}
                            data-cursor="link"
                            className="ml-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line-hairline px-3.5 text-[12px] font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <RotateCcw size={13} aria-hidden="true" />
                            <span>Reset to live site</span>
                          </button>
                        )}
                      </div>

                      {importFeedback ? (
                        <p
                          role="status"
                          className={
                            'rounded-lg border px-3 py-2 text-[12.5px] ' +
                            (importFeedback.ok
                              ? 'border-signal/40 bg-signal/10 text-ink'
                              : 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300')
                          }
                        >
                          {importFeedback.text}
                        </p>
                      ) : null}
                    </div>
                  </section>

                  <section className="rounded-xl border border-line-hairline bg-canvas/55">
                    <button
                      type="button"
                      onClick={() => setShowGithubCard((value) => !value)}
                      data-cursor="link"
                      className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
                    >
                      <span className="flex items-center gap-2">
                        <GitBranch size={15} className="text-ink-muted" aria-hidden="true" />
                        <span className="font-mono text-[10.5px] uppercase tracking-index text-ink">
                          Direct live publish via GitHub
                        </span>
                      </span>
                      <ChevronDown
                        size={15}
                        className={
                          'text-ink-muted transition-transform duration-200 ' +
                          (showGithubCard ? 'rotate-180' : '')
                        }
                      />
                    </button>

                    {showGithubCard ? (
                      <form
                        onSubmit={(event) => void handlePublish(event)}
                        className="space-y-3.5 border-t border-line-hairline px-4 py-4"
                      >
                        <div className="rounded-lg border border-line-hairline bg-elevated/80 px-3 py-2 font-mono text-[11px] text-ink-secondary">
                          {GITHUB_OWNER}/{GITHUB_REPO} · {GITHUB_NOTES_PATH}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="gh-branch-input" className={LABEL_CLASS}>
                              Branch
                            </label>
                            <input
                              id="gh-branch-input"
                              type="text"
                              value={ghBranch}
                              onChange={(event) => setGhBranch(event.target.value)}
                              placeholder="main"
                              className={INPUT_CLASS + ' mt-1.5 font-mono text-[12.5px]'}
                            />
                          </div>
                          <div>
                            <label htmlFor="gh-commit-msg" className={LABEL_CLASS}>
                              Commit message
                            </label>
                            <input
                              id="gh-commit-msg"
                              type="text"
                              value={ghMessage}
                              onChange={(event) => setGhMessage(event.target.value)}
                              className={INPUT_CLASS + ' mt-1.5 text-[12.5px]'}
                            />
                          </div>
                        </div>

                        <div>
                          <label htmlFor="gh-pat-input" className={LABEL_CLASS}>
                            Fine-grained GitHub PAT
                          </label>
                          <p className="mt-1 text-[12px] leading-[1.45] text-ink-muted">
                            Scope strictly to <strong className="font-medium text-ink-secondary">{GITHUB_REPO}</strong>{' '}
                            with <strong className="font-medium text-ink-secondary">Contents: Read and write</strong>.
                            Never saved in localStorage.
                          </p>
                          <div className="relative mt-1.5">
                            <input
                              id="gh-pat-input"
                              type={showGhPat ? 'text' : 'password'}
                              value={ghPat}
                              onChange={(event) => handlePatChange(event.target.value)}
                              autoComplete="off"
                              spellCheck={false}
                              placeholder="github_pat_..."
                              className={INPUT_CLASS + ' pr-11 font-mono text-[12.5px]'}
                            />
                            <button
                              type="button"
                              onClick={() => setShowGhPat((value) => !value)}
                              aria-label={showGhPat ? 'Hide token' : 'Show token'}
                              data-cursor="link"
                              className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:text-ink"
                            >
                              {showGhPat ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                          </div>
                        </div>

                        <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-[12.5px] text-ink-secondary">
                          <input
                            type="checkbox"
                            checked={rememberPatInTab}
                            onChange={(event) => handleRememberPatToggle(event.target.checked)}
                            className="h-4 w-4 accent-[var(--ink-primary)]"
                          />
                          <span>Remember for this tab only (cleared on Lock or tab close)</span>
                        </label>

                        <button
                          type="submit"
                          disabled={publishBusy}
                          data-cursor="link"
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-inverted px-5 font-sans text-[14px] font-medium text-ink-inverted transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                          <GitBranch size={15} aria-hidden="true" />
                          <span>{publishBusy ? 'Committing to GitHub...' : 'Commit & deploy'}</span>
                        </button>

                        {publishResult ? (
                          publishResult.ok ? (
                            <div
                              role="status"
                              className="space-y-1.5 rounded-lg border border-signal/40 bg-signal/10 px-3.5 py-3 text-[13px] text-ink"
                            >
                              <p className="font-medium">
                                Published! Vercel will rebuild in ~30–45s.
                              </p>
                              <a
                                href={publishResult.commitUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                data-cursor="link"
                                className="inline-flex items-center gap-1 font-mono text-[11px] underline underline-offset-4 hover:opacity-75"
                              >
                                <span>View commit on GitHub</span>
                                <ArrowUpRight size={12} aria-hidden="true" />
                              </a>
                            </div>
                          ) : (
                            <p
                              role="alert"
                              className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12.5px] leading-[1.5] text-red-700 dark:text-red-300"
                            >
                              {publishResult.error}
                            </p>
                          )
                        ) : null}
                      </form>
                    ) : null}
                  </section>

                  <section className="rounded-xl border border-line-hairline bg-canvas/45">
                    <button
                      type="button"
                      onClick={() => setShowEnvHelper((value) => !value)}
                      data-cursor="link"
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left font-mono text-[10.5px] uppercase tracking-index text-ink-secondary hover:text-ink"
                    >
                      <span>Site-wide Vercel env var</span>
                      <ChevronDown
                        size={14}
                        className={
                          'transition-transform duration-200 ' +
                          (showEnvHelper ? 'rotate-180' : '')
                        }
                      />
                    </button>
                    {showEnvHelper ? (
                      <div className="space-y-3 border-t border-line-hairline px-4 py-3.5 text-[12.5px] leading-[1.55] text-ink-secondary">
                        {envConfigured ? (
                          <p>
                            <code className="rounded border border-line-hairline bg-elevated px-1 font-mono text-[11px] text-ink">
                              VITE_NOTES_ADMIN_HASH
                            </code>{' '}
                            is already configured in this build, so every device uses the same
                            passcode.
                          </p>
                        ) : hashInfo.hash ? (
                          <>
                            <p>
                              Currently using a local device passcode hash. Add this variable in
                              Vercel to apply it site-wide.
                            </p>
                            <div className="overflow-x-auto rounded-lg border border-line-hairline bg-canvas px-3 py-2 font-mono text-[11px] text-ink">
                              VITE_NOTES_ADMIN_HASH={hashInfo.hash}
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleCopyEnvVar()}
                              data-cursor="link"
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line-strong px-4 font-sans text-[12.5px] font-medium text-ink hover:bg-surface"
                            >
                              <Copy size={13} aria-hidden="true" />
                              <span>Copy env line</span>
                            </button>
                          </>
                        ) : (
                          <p>No passcode hash configured yet.</p>
                        )}
                      </div>
                    ) : null}
                  </section>
                </div>
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )

  if (typeof document === 'undefined') {
    return drawerNode
  }
  return createPortal(drawerNode, document.body)
}
