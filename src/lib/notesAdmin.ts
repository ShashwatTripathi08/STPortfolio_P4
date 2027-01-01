import type { NoteCategory, NoteEntry } from '../types/portfolio'

export const NOTES_STORAGE_KEY = 'st-portfolio-notes-v1'
export const NOTES_UPDATED_EVENT = 'st-notes-updated'
export const ADMIN_OPEN_EVENT = 'st-open-notes-admin'
export const ADMIN_SESSION_EVENT = 'st-notes-admin-session-changed'

export const ADMIN_LOCAL_HASH_KEY = 'st-portfolio-notes-admin-hash-v1'
export const ADMIN_SESSION_KEY = 'st-portfolio-notes-admin-unlocked'
export const GITHUB_PAT_SESSION_KEY = 'st-portfolio-notes-gh-pat-session'

export const GITHUB_OWNER = 'ShashwatTripathi08'
export const GITHUB_REPO = 'STPortfolio_P4'
export const GITHUB_NOTES_PATH = 'src/data/notes.json'
export const GITHUB_DEFAULT_BRANCH = 'main'

export const VALID_NOTE_CATEGORIES: readonly NoteCategory[] = [
  'Learning',
  'Bugs solved',
  'AI tools',
]

const DOUBLE_SLASH = '/' + '/'
const HTTP_PREFIX_REGEX = new RegExp('^https?:' + DOUBLE_SLASH + '\\S+', 'i')
const URL_SCHEME_GLOBAL_REGEX = new RegExp('https?:' + DOUBLE_SLASH, 'gi')

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const MONTH_YEAR_REGEX =
  /^(Jan|January|Feb|February|Mar|March|Apr|April|May|Jun|June|Jul|July|Aug|August|Sep|Sept|September|Oct|October|Nov|November|Dec|December)\s+\d{4}$/i

const FORBIDDEN_PRIVACY_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'TCET', regex: /\bTCET\b/i },
  { label: 'Thakur', regex: /\bThakur\b/i },
  { label: 'Thadomal', regex: /\bThadomal\b/i },
  { label: 'Shahani', regex: /\bShahani\b/i },
  { label: 'JEE', regex: /\bJEE\b/i },
  { label: 'MHT-CET', regex: /\bMHT-?CET\b/i },
  { label: '10th', regex: /\b10th\b/i },
  { label: '12th', regex: /\b12th\b/i },
  { label: 'CGPA', regex: /\bCGPA\b/i },
  { label: 'SGPA', regex: /\bSGPA\b/i },
]

const AI_CLICHE_PATTERNS: readonly string[] = [
  'delve',
  'tapestry',
  'synergy',
  'cutting-edge',
  'leveraging',
  'digital alchemist',
  'passionate innovator',
  'seamlessly orchestrating',
  'elevating experiences',
]

const INLINE_TOKEN_REGEX = /(`[^`\n]+`|\[[^\]\n]+\]\(([^)\s]+)\))/g

export type InlineNoteToken =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string }

export interface PublishNotesParams {
  notes: NoteEntry[]
  token: string
  branch?: string
  message?: string
  owner?: string
  repo?: string
  path?: string
}

export type PublishNotesResult =
  | { ok: true; commitUrl: string; sha: string }
  | { ok: false; error: string }

function safeStorageGet(storage: Storage | null, key: string): string | null {
  if (!storage) {
    return null
  }
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function safeStorageSet(storage: Storage | null, key: string, value: string): void {
  if (!storage) {
    return
  }
  try {
    storage.setItem(key, value)
  } catch {
    return
  }
}

function safeStorageRemove(storage: Storage | null, key: string): void {
  if (!storage) {
    return
  }
  try {
    storage.removeItem(key)
  } catch {
    return
  }
}

function getLocalStorage(): Storage | null {
  return typeof window === 'undefined' ? null : window.localStorage
}

function getSessionStorage(): Storage | null {
  return typeof window === 'undefined' ? null : window.sessionStorage
}

export function isValidNoteCategory(value: unknown): value is NoteCategory {
  return typeof value === 'string' && (VALID_NOTE_CATEGORIES as readonly string[]).includes(value)
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim()
  if (!HTTP_PREFIX_REGEX.test(trimmed)) {
    return false
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function isValidNoteDate(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) {
    return false
  }
  if (ISO_DATE_REGEX.test(trimmed)) {
    const [yearRaw, monthRaw, dayRaw] = trimmed.split('-')
    const year = Number(yearRaw)
    const month = Number(monthRaw)
    const day = Number(dayRaw)
    const candidate = new Date(Date.UTC(year, month - 1, day))
    return (
      candidate.getUTCFullYear() === year &&
      candidate.getUTCMonth() === month - 1 &&
      candidate.getUTCDate() === day
    )
  }
  return MONTH_YEAR_REGEX.test(trimmed)
}

export function getTodayIsoDate(): string {
  const now = new Date()
  const year = String(now.getFullYear())
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function slugifyNoteId(title: string, existingIds: ReadonlySet<string>): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  const fallback = base || `note-${getTodayIsoDate()}`
  if (!existingIds.has(fallback)) {
    return fallback
  }
  let suffix = 2
  while (existingIds.has(`${fallback}-${suffix}`)) {
    suffix += 1
  }
  return `${fallback}-${suffix}`
}

export async function sha256Hex(value: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Secure hashing is not available in this browser context.')
  }
  const encoded = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', encoded)
  const bytes = new Uint8Array(digest)
  let hex = ''
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0')
  }
  return hex
}

export function getConfiguredEnvHash(): string | null {
  const raw: unknown = import.meta.env.VITE_NOTES_ADMIN_HASH
  if (typeof raw !== 'string') {
    return null
  }
  const trimmed = raw.trim().toLowerCase()
  return /^[a-f0-9]{64}$/.test(trimmed) ? trimmed : null
}

export function getLocalPasscodeHash(): string | null {
  const raw = safeStorageGet(getLocalStorage(), ADMIN_LOCAL_HASH_KEY)
  if (!raw) {
    return null
  }
  const trimmed = raw.trim().toLowerCase()
  return /^[a-f0-9]{64}$/.test(trimmed) ? trimmed : null
}

export function setLocalPasscodeHash(hash: string): void {
  safeStorageSet(getLocalStorage(), ADMIN_LOCAL_HASH_KEY, hash.trim().toLowerCase())
}

export function clearLocalPasscodeHash(): void {
  safeStorageRemove(getLocalStorage(), ADMIN_LOCAL_HASH_KEY)
}

export function getActivePasscodeHash(): {
  hash: string | null
  source: 'env' | 'local' | 'none'
} {
  const envHash = getConfiguredEnvHash()
  if (envHash) {
    return { hash: envHash, source: 'env' }
  }
  const localHash = getLocalPasscodeHash()
  if (localHash) {
    return { hash: localHash, source: 'local' }
  }
  return { hash: null, source: 'none' }
}

export function isAdminSessionUnlocked(): boolean {
  return safeStorageGet(getSessionStorage(), ADMIN_SESSION_KEY) === '1'
}

export function setAdminSessionUnlocked(unlocked: boolean): void {
  if (unlocked) {
    safeStorageSet(getSessionStorage(), ADMIN_SESSION_KEY, '1')
  } else {
    safeStorageRemove(getSessionStorage(), ADMIN_SESSION_KEY)
    clearSessionGithubPat()
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(ADMIN_SESSION_EVENT))
  }
}

export function getSessionGithubPat(): string {
  return safeStorageGet(getSessionStorage(), GITHUB_PAT_SESSION_KEY) ?? ''
}

export function setSessionGithubPat(pat: string): void {
  const trimmed = pat.trim()
  if (trimmed) {
    safeStorageSet(getSessionStorage(), GITHUB_PAT_SESSION_KEY, trimmed)
  } else {
    safeStorageRemove(getSessionStorage(), GITHUB_PAT_SESSION_KEY)
  }
}

export function clearSessionGithubPat(): void {
  safeStorageRemove(getSessionStorage(), GITHUB_PAT_SESSION_KEY)
}

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function validateNoteContent(note: Partial<NoteEntry>): string[] {
  const warnings: string[] = []

  const title = typeof note.title === 'string' ? note.title.trim() : ''
  const summary = typeof note.summary === 'string' ? note.summary.trim() : ''
  const detail = typeof note.detail === 'string' ? note.detail.trim() : ''
  const date = typeof note.date === 'string' ? note.date.trim() : ''
  const repoUrl = typeof note.repoUrl === 'string' ? note.repoUrl.trim() : ''
  const linkLabel = typeof note.linkLabel === 'string' ? note.linkLabel.trim() : ''

  if (!title) {
    warnings.push('Title is required.')
  }
  if (!summary) {
    warnings.push('Summary is required.')
  }
  if (!detail) {
    warnings.push('Detail body is required.')
  }
  if (!isValidNoteDate(date)) {
    warnings.push('Date should be YYYY-MM-DD (or a readable month and year like Dec 2026).')
  }
  if (!isValidNoteCategory(note.category)) {
    warnings.push('Category must be Learning, Bugs solved, or AI tools.')
  }

  if (repoUrl && !isValidHttpUrl(repoUrl)) {
    warnings.push('Link URL must start with https:// or http://.')
  }

  const inlineUrlFields = [summary, detail].join('\n')
  const linkMatcher = new RegExp(INLINE_TOKEN_REGEX.source, 'g')
  let match: RegExpExecArray | null = linkMatcher.exec(inlineUrlFields)
  while (match !== null) {
    const candidateHref = match[2]
    if (candidateHref && !isValidHttpUrl(candidateHref)) {
      warnings.push(`Inline link "${candidateHref}" must start with https:// or http://.`)
    }
    match = linkMatcher.exec(inlineUrlFields)
  }

  const combinedFields = [
    title,
    summary,
    detail,
    date,
    linkLabel,
    repoUrl,
    ...(Array.isArray(note.tags) ? note.tags : []),
  ].join('\n')

  const strippedUrls = combinedFields.replace(URL_SCHEME_GLOBAL_REGEX, '')
  if (strippedUrls.includes(DOUBLE_SLASH)) {
    warnings.push(
      'Rule reminder: remove accidental double-slash characters outside https:// or http:// links.',
    )
  }

  const matchedPrivacy: string[] = []
  for (const item of FORBIDDEN_PRIVACY_PATTERNS) {
    if (item.regex.test(combinedFields)) {
      matchedPrivacy.push(item.label)
    }
  }
  if (matchedPrivacy.length > 0) {
    warnings.push(
      `Privacy rule warning: avoid private college or exam terms (${matchedPrivacy.join(', ')}).`,
    )
  }

  const matchedCliches: string[] = []
  for (const phrase of AI_CLICHE_PATTERNS) {
    const regex = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'i')
    if (regex.test(combinedFields)) {
      matchedCliches.push(phrase)
    }
  }
  if (matchedCliches.length > 0) {
    warnings.push(
      `Tone warning: consider swapping AI cliché wording (${matchedCliches.join(', ')}).`,
    )
  }

  return warnings
}

export function getRequiredNoteError(note: Partial<NoteEntry>): string | null {
  if (typeof note.title !== 'string' || !note.title.trim()) {
    return 'Please add a title before saving.'
  }
  if (typeof note.summary !== 'string' || !note.summary.trim()) {
    return 'Please add a short summary before saving.'
  }
  if (typeof note.detail !== 'string' || !note.detail.trim()) {
    return 'Please add the full note body before saving.'
  }
  if (typeof note.date !== 'string' || !isValidNoteDate(note.date)) {
    return 'Please enter a valid date (YYYY-MM-DD or e.g. Dec 2026).'
  }
  if (!isValidNoteCategory(note.category)) {
    return 'Please choose a valid category.'
  }
  if (typeof note.repoUrl === 'string' && note.repoUrl.trim() && !isValidHttpUrl(note.repoUrl)) {
    return 'Link URL must start with https:// or http://.'
  }
  return null
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function validateNotesArray(
  data: unknown,
): { ok: true; notes: NoteEntry[] } | { ok: false; error: string } {
  if (!Array.isArray(data)) {
    return { ok: false, error: 'Expected a JSON array of notes.' }
  }

  const normalized: NoteEntry[] = []
  const seenIds = new Set<string>()

  for (let i = 0; i < data.length; i += 1) {
    const raw: unknown = data[i]
    if (!isPlainRecord(raw)) {
      return { ok: false, error: `Entry #${i + 1} is not an object.` }
    }

    const id = typeof raw.id === 'string' ? raw.id.trim() : ''
    const date = typeof raw.date === 'string' ? raw.date.trim() : ''
    const title = typeof raw.title === 'string' ? raw.title.trim() : ''
    const summary = typeof raw.summary === 'string' ? raw.summary.trim() : ''
    const detail = typeof raw.detail === 'string' ? raw.detail.trim() : ''

    if (!id) {
      return { ok: false, error: `Entry #${i + 1} is missing a valid id.` }
    }
    if (seenIds.has(id)) {
      return { ok: false, error: `Duplicate note id "${id}" found at entry #${i + 1}.` }
    }
    if (!isValidNoteCategory(raw.category)) {
      return {
        ok: false,
        error: `Entry "${id}" has an invalid category. Expected Learning, Bugs solved, or AI tools.`,
      }
    }
    if (!date || !isValidNoteDate(date)) {
      return { ok: false, error: `Entry "${id}" has an invalid date.` }
    }
    if (!title) {
      return { ok: false, error: `Entry "${id}" is missing a title.` }
    }
    if (!summary) {
      return { ok: false, error: `Entry "${id}" is missing a summary.` }
    }
    if (!detail) {
      return { ok: false, error: `Entry "${id}" is missing detail content.` }
    }

    const entry: NoteEntry = {
      id,
      date,
      category: raw.category,
      title,
      summary,
      detail,
    }

    if (typeof raw.repoUrl === 'string' && raw.repoUrl.trim()) {
      const url = raw.repoUrl.trim()
      if (!isValidHttpUrl(url)) {
        return {
          ok: false,
          error: `Entry "${id}" has an invalid repoUrl (must use https:// or http://).`,
        }
      }
      entry.repoUrl = url
    } else if (raw.repoUrl !== undefined && raw.repoUrl !== '') {
      return { ok: false, error: `Entry "${id}" has a non-string repoUrl.` }
    }

    if (typeof raw.linkLabel === 'string' && raw.linkLabel.trim()) {
      entry.linkLabel = raw.linkLabel.trim()
    }

    if (typeof raw.pinned === 'boolean') {
      entry.pinned = raw.pinned
    } else if (raw.pinned !== undefined) {
      return { ok: false, error: `Entry "${id}" has a non-boolean pinned field.` }
    }

    if (Array.isArray(raw.tags)) {
      const cleanedTags: string[] = []
      for (const tag of raw.tags) {
        if (typeof tag !== 'string') {
          return { ok: false, error: `Entry "${id}" contains a non-string tag.` }
        }
        const trimmedTag = tag.trim()
        if (trimmedTag && !cleanedTags.includes(trimmedTag)) {
          cleanedTags.push(trimmedTag)
        }
      }
      entry.tags = cleanedTags
    } else if (raw.tags !== undefined) {
      return { ok: false, error: `Entry "${id}" has a non-array tags field.` }
    }

    if (raw.status === 'Published' || raw.status === 'Draft') {
      entry.status = raw.status
    } else if (raw.status !== undefined) {
      return {
        ok: false,
        error: `Entry "${id}" has an invalid status. Expected Published or Draft.`,
      }
    }

    if (typeof raw.updatedAt === 'string' && raw.updatedAt.trim()) {
      entry.updatedAt = raw.updatedAt.trim()
    }

    seenIds.add(id)
    normalized.push(entry)
  }

  return { ok: true, notes: normalized }
}

export function sortNotesPinnedFirst(notes: readonly NoteEntry[]): NoteEntry[] {
  const pinned: NoteEntry[] = []
  const regular: NoteEntry[] = []
  for (const note of notes) {
    if (note.pinned) {
      pinned.push(note)
    } else {
      regular.push(note)
    }
  }
  return [...pinned, ...regular]
}

export function serializeNotesJson(notes: readonly NoteEntry[]): string {
  return JSON.stringify(sortNotesPinnedFirst(notes), null, 2) + '\n'
}

export function formatNotesAsTs(notes: readonly NoteEntry[]): string {
  const serialized = JSON.stringify(sortNotesPinnedFirst(notes), null, 2)
  return `import type { NoteEntry } from '../types/portfolio'\n\nexport const BUILD_NOTES: NoteEntry[] = ${serialized}\n`
}

export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  const chunkSize = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode(...slice)
  }
  return btoa(binary)
}

function buildGithubErrorMessage(status: number, apiMessage: string | null, branch: string): string {
  const suffix = apiMessage ? ` (${apiMessage})` : ''
  if (status === 401) {
    return `GitHub rejected the token (401). Check that the PAT is valid and not expired${suffix}.`
  }
  if (status === 403) {
    return `Permission denied (403). Make sure the fine-grained PAT grants Contents: Read and write on ${GITHUB_OWNER}/${GITHUB_REPO}${suffix}.`
  }
  if (status === 404) {
    return `Branch "${branch}" or file "${GITHUB_NOTES_PATH}" was not found (404)${suffix}.`
  }
  if (status === 409) {
    return `Conflict (409): notes.json changed on GitHub while publishing. Wait a moment and try again${suffix}.`
  }
  if (status === 422) {
    return `GitHub could not process the commit payload (422)${suffix}.`
  }
  return `GitHub request failed with status ${status}${suffix}.`
}

async function readGithubApiMessage(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json()
    if (isPlainRecord(body) && typeof body.message === 'string' && body.message.trim()) {
      return body.message.trim()
    }
    return null
  } catch {
    return null
  }
}

export async function publishNotesToGitHub(
  params: PublishNotesParams,
): Promise<PublishNotesResult> {
  const owner = (params.owner ?? GITHUB_OWNER).trim()
  const repo = (params.repo ?? GITHUB_REPO).trim()
  const path = (params.path ?? GITHUB_NOTES_PATH).trim().replace(/^\/+/, '')
  const branch = (params.branch ?? GITHUB_DEFAULT_BRANCH).trim() || GITHUB_DEFAULT_BRANCH
  const token = params.token.trim()
  const message = (params.message ?? 'notes: update curated build notes').trim()

  if (!token) {
    return {
      ok: false,
      error: 'Enter a fine-grained GitHub personal access token before publishing.',
    }
  }

  const encodedPath = path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
  const apiBase = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  }

  try {
    const getResponse = await fetch(`${apiBase}?ref=${encodeURIComponent(branch)}`, {
      method: 'GET',
      headers,
    })

    if (!getResponse.ok) {
      const apiMessage = await readGithubApiMessage(getResponse)
      return { ok: false, error: buildGithubErrorMessage(getResponse.status, apiMessage, branch) }
    }

    const currentPayload: unknown = await getResponse.json()
    if (!isPlainRecord(currentPayload) || typeof currentPayload.sha !== 'string') {
      return {
        ok: false,
        error: 'Unexpected response from GitHub while reading current notes.json SHA.',
      }
    }

    const jsonContent = serializeNotesJson(params.notes)
    const putResponse = await fetch(apiBase, {
      method: 'PUT',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        content: encodeUtf8Base64(jsonContent),
        sha: currentPayload.sha,
        branch,
      }),
    })

    if (!putResponse.ok) {
      const apiMessage = await readGithubApiMessage(putResponse)
      return { ok: false, error: buildGithubErrorMessage(putResponse.status, apiMessage, branch) }
    }

    const resultPayload: unknown = await putResponse.json()
    let commitUrl = `https://github.com/${owner}/${repo}/commits/${encodeURIComponent(branch)}`
    let newSha = currentPayload.sha

    if (isPlainRecord(resultPayload)) {
      if (isPlainRecord(resultPayload.commit) && typeof resultPayload.commit.html_url === 'string') {
        commitUrl = resultPayload.commit.html_url
      }
      if (isPlainRecord(resultPayload.content) && typeof resultPayload.content.sha === 'string') {
        newSha = resultPayload.content.sha
      }
    }

    return { ok: true, commitUrl, sha: newSha }
  } catch (error) {
    const detail = error instanceof Error && error.message ? ` ${error.message}` : ''
    return {
      ok: false,
      error: `Could not reach api.github.com. Check your connection and try again.${detail}`,
    }
  }
}

export function parseInlineNoteTokens(text: string): InlineNoteToken[] {
  if (!text) {
    return []
  }
  const tokens: InlineNoteToken[] = []
  const regex = new RegExp(INLINE_TOKEN_REGEX.source, 'g')
  let lastIndex = 0
  let match: RegExpExecArray | null = regex.exec(text)

  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) })
    }

    const rawToken = match[0]
    if (rawToken.startsWith('`') && rawToken.endsWith('`') && rawToken.length > 2) {
      tokens.push({ type: 'code', value: rawToken.slice(1, -1) })
    } else if (rawToken.startsWith('[') && match[2]) {
      const labelEnd = rawToken.indexOf('](')
      const label = labelEnd > 1 ? rawToken.slice(1, labelEnd) : match[2]
      const href = match[2]
      if (isValidHttpUrl(href)) {
        tokens.push({ type: 'link', label, href })
      } else {
        tokens.push({ type: 'text', value: rawToken })
      }
    } else {
      tokens.push({ type: 'text', value: rawToken })
    }

    lastIndex = regex.lastIndex
    match = regex.exec(text)
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) })
  }

  return tokens
}
