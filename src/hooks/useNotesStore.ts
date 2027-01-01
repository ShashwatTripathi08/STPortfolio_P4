import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import seedNotesRaw from '../data/notes.json'
import {
  NOTES_STORAGE_KEY,
  NOTES_UPDATED_EVENT,
  getTodayIsoDate,
  serializeNotesJson,
  slugifyNoteId,
  sortNotesPinnedFirst,
  validateNotesArray,
} from '../lib/notesAdmin'
import type { NoteEntry } from '../types/portfolio'

const SEED_NOTES: NoteEntry[] = (() => {
  const checked = validateNotesArray(seedNotesRaw)
  return checked.ok ? sortNotesPinnedFirst(checked.notes) : []
})()

const SEED_SERIALIZED = serializeNotesJson(SEED_NOTES)

export type AddNoteInput = Omit<NoteEntry, 'id' | 'updatedAt'> & {
  id?: string
  updatedAt?: string
}

export type UpdateNotePatch = Partial<Omit<NoteEntry, 'id'>>

export interface NotesStoreValue {
  notes: NoteEntry[]
  publishedNotes: NoteEntry[]
  addNote: (input: AddNoteInput) => NoteEntry
  updateNote: (id: string, patch: UpdateNotePatch) => void
  deleteNote: (id: string) => void
  moveNote: (id: string, direction: 'up' | 'down') => void
  togglePin: (id: string) => void
  toggleStatus: (id: string) => void
  resetToSeed: () => void
  importJson: (raw: string) => { ok: true; count: number } | { ok: false; error: string }
  exportJson: () => string
  hasLocalChanges: boolean
}

function readStoredNotes(): NoteEntry[] {
  if (typeof window === 'undefined') {
    return SEED_NOTES
  }
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY)
    if (!raw) {
      return SEED_NOTES
    }
    const parsed: unknown = JSON.parse(raw)
    const validated = validateNotesArray(parsed)
    if (!validated.ok) {
      return SEED_NOTES
    }
    return sortNotesPinnedFirst(validated.notes)
  } catch {
    return SEED_NOTES
  }
}

function persistNotes(next: NoteEntry[]): void {
  if (typeof window === 'undefined') {
    return
  }
  try {
    const serialized = serializeNotesJson(next)
    if (serialized === SEED_SERIALIZED) {
      window.localStorage.removeItem(NOTES_STORAGE_KEY)
    } else {
      window.localStorage.setItem(NOTES_STORAGE_KEY, serialized)
    }
  } catch {
    return
  }
  window.dispatchEvent(new Event(NOTES_UPDATED_EVENT))
}

function cleanOptionalText(value: string | undefined): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed ? trimmed : undefined
}

function cleanTags(tags: string[] | undefined): string[] | undefined {
  if (!Array.isArray(tags)) {
    return undefined
  }
  const unique: string[] = []
  for (const raw of tags) {
    const trimmed = raw.trim()
    if (trimmed && !unique.includes(trimmed)) {
      unique.push(trimmed)
    }
  }
  return unique.length > 0 ? unique : undefined
}

export function useNotesStore(): NotesStoreValue {
  const [notes, setNotes] = useState<NoteEntry[]>(() => readStoredNotes())
  const notesRef = useRef<NoteEntry[]>(notes)

  useEffect(() => {
    notesRef.current = notes
  }, [notes])

  useEffect(() => {
    const syncFromStorage = (): void => {
      const synced = readStoredNotes()
      notesRef.current = synced
      setNotes(synced)
    }
    const handleStorage = (event: StorageEvent): void => {
      if (event.key === null || event.key === NOTES_STORAGE_KEY) {
        syncFromStorage()
      }
    }
    window.addEventListener(NOTES_UPDATED_EVENT, syncFromStorage)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener(NOTES_UPDATED_EVENT, syncFromStorage)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const commit = useCallback((updater: (current: NoteEntry[]) => NoteEntry[]): void => {
    const next = sortNotesPinnedFirst(updater(notesRef.current))
    notesRef.current = next
    setNotes(next)
    persistNotes(next)
  }, [])

  const addNote = useCallback((input: AddNoteInput): NoteEntry => {
    const current = notesRef.current
    const existingIds = new Set(current.map((item) => item.id))
    const requestedId = typeof input.id === 'string' ? input.id.trim() : ''
    const id =
      requestedId && !existingIds.has(requestedId)
        ? requestedId
        : slugifyNoteId(input.title, existingIds)
    const nextEntry: NoteEntry = {
      id,
      date: input.date.trim() || getTodayIsoDate(),
      category: input.category,
      title: input.title.trim(),
      summary: input.summary.trim(),
      detail: input.detail.trim(),
      pinned: Boolean(input.pinned),
      status: input.status ?? 'Published',
      updatedAt: input.updatedAt?.trim() || getTodayIsoDate(),
    }
    const cleanedUrl = cleanOptionalText(input.repoUrl)
    if (cleanedUrl) {
      nextEntry.repoUrl = cleanedUrl
    }
    const cleanedLabel = cleanOptionalText(input.linkLabel)
    if (cleanedLabel) {
      nextEntry.linkLabel = cleanedLabel
    }
    const cleanedTags = cleanTags(input.tags)
    if (cleanedTags) {
      nextEntry.tags = cleanedTags
    }
    const next = sortNotesPinnedFirst([nextEntry, ...current])
    notesRef.current = next
    setNotes(next)
    persistNotes(next)
    return nextEntry
  }, [])

  const updateNote = useCallback(
    (id: string, patch: UpdateNotePatch): void => {
      commit((current) =>
        current.map((note) => {
          if (note.id !== id) {
            return note
          }
          const updated: NoteEntry = {
            ...note,
            ...patch,
            id: note.id,
            updatedAt: patch.updatedAt?.trim() || getTodayIsoDate(),
          }
          if (patch.title !== undefined) {
            updated.title = patch.title.trim()
          }
          if (patch.summary !== undefined) {
            updated.summary = patch.summary.trim()
          }
          if (patch.detail !== undefined) {
            updated.detail = patch.detail.trim()
          }
          if (patch.date !== undefined) {
            updated.date = patch.date.trim()
          }
          if ('repoUrl' in patch) {
            const url = cleanOptionalText(patch.repoUrl)
            if (url) {
              updated.repoUrl = url
            } else {
              delete updated.repoUrl
            }
          }
          if ('linkLabel' in patch) {
            const label = cleanOptionalText(patch.linkLabel)
            if (label) {
              updated.linkLabel = label
            } else {
              delete updated.linkLabel
            }
          }
          if ('tags' in patch) {
            const cleaned = cleanTags(patch.tags)
            if (cleaned) {
              updated.tags = cleaned
            } else {
              delete updated.tags
            }
          }
          return updated
        }),
      )
    },
    [commit],
  )

  const deleteNote = useCallback(
    (id: string): void => {
      commit((current) => current.filter((note) => note.id !== id))
    },
    [commit],
  )

  const moveNote = useCallback(
    (id: string, direction: 'up' | 'down'): void => {
      commit((current) => {
        const ordered = sortNotesPinnedFirst(current)
        const index = ordered.findIndex((item) => item.id === id)
        if (index === -1) {
          return ordered
        }
        const targetIndex = direction === 'up' ? index - 1 : index + 1
        if (targetIndex < 0 || targetIndex >= ordered.length) {
          return ordered
        }
        if (Boolean(ordered[index].pinned) !== Boolean(ordered[targetIndex].pinned)) {
          return ordered
        }
        const swapped = [...ordered]
        const moved = swapped[index]
        swapped[index] = swapped[targetIndex]
        swapped[targetIndex] = moved
        return swapped
      })
    },
    [commit],
  )

  const togglePin = useCallback(
    (id: string): void => {
      commit((current) =>
        current.map((note) =>
          note.id === id
            ? { ...note, pinned: !note.pinned, updatedAt: getTodayIsoDate() }
            : note,
        ),
      )
    },
    [commit],
  )

  const toggleStatus = useCallback(
    (id: string): void => {
      commit((current) =>
        current.map((note) =>
          note.id === id
            ? {
                ...note,
                status: note.status === 'Draft' ? 'Published' : 'Draft',
                updatedAt: getTodayIsoDate(),
              }
            : note,
        ),
      )
    },
    [commit],
  )

  const resetToSeed = useCallback((): void => {
    notesRef.current = SEED_NOTES
    setNotes(SEED_NOTES)
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(NOTES_STORAGE_KEY)
      } catch {
        return
      }
      window.dispatchEvent(new Event(NOTES_UPDATED_EVENT))
    }
  }, [])

  const importJson = useCallback(
    (raw: string): { ok: true; count: number } | { ok: false; error: string } => {
      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch {
        return { ok: false, error: 'Invalid JSON syntax. Check commas, quotes, and brackets.' }
      }
      const validated = validateNotesArray(parsed)
      if (!validated.ok) {
        return validated
      }
      const sorted = sortNotesPinnedFirst(validated.notes)
      notesRef.current = sorted
      setNotes(sorted)
      persistNotes(sorted)
      return { ok: true, count: sorted.length }
    },
    [],
  )

  const exportJson = useCallback((): string => {
    return serializeNotesJson(notes)
  }, [notes])

  const publishedNotes = useMemo<NoteEntry[]>(
    () => notes.filter((note) => note.status !== 'Draft'),
    [notes],
  )

  const hasLocalChanges = useMemo<boolean>(
    () => serializeNotesJson(notes) !== SEED_SERIALIZED,
    [notes],
  )

  return {
    notes,
    publishedNotes,
    addNote,
    updateNote,
    deleteNote,
    moveNote,
    togglePin,
    toggleStatus,
    resetToSeed,
    importJson,
    exportJson,
    hasLocalChanges,
  }
}
