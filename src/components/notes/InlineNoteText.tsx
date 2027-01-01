import { Fragment, useMemo } from 'react'
import type { ReactElement } from 'react'
import { ArrowUpRight } from 'lucide-react'

interface InlineNoteToken {
  type: 'text' | 'code' | 'link'
  value?: string
  label?: string
  href?: string
}

const INLINE_TOKEN_REGEX = new RegExp('`([^`\\n]+)`|\\[([^\\]\\n]+)\\]\\((https?:' + String.fromCharCode(47, 47) + '[^\\s)]+)\\)', 'g')

function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim()
  const lower = trimmed.toLowerCase()
  const schemeSep = String.fromCharCode(47, 47)
  if (!lower.startsWith('https:' + schemeSep) && !lower.startsWith('http:' + schemeSep)) {
    return false
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

function parseInlineNoteTokens(text: string): InlineNoteToken[] {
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
    } else if (rawToken.startsWith('[') && match[3]) {
      const label = match[2] || match[3]
      const href = match[3]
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

export function InlineNoteText({ text }: { text: string }): ReactElement {
  const tokens = useMemo(() => parseInlineNoteTokens(text), [text])
  return (
    <Fragment>
      {tokens.map((token, idx) => {
        if (token.type === 'code') {
          return (
            <code
              key={`code-${idx}`}
              className="rounded border border-line-hairline bg-canvas/85 px-1.5 py-0.5 font-mono text-[0.86em] text-ink"
            >
              {token.value}
            </code>
          )
        }
        if (token.type === 'link' && token.href) {
          return (
            <a
              key={`link-${idx}`}
              href={token.href}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="link"
              className="inline-flex items-baseline gap-0.5 font-medium text-ink underline underline-offset-4 transition-opacity hover:opacity-75"
            >
              <span>{token.label}</span>
              <ArrowUpRight size={12} strokeWidth={2} className="inline translate-y-[1px]" aria-hidden="true" />
            </a>
          )
        }
        return <Fragment key={`txt-${idx}`}>{token.value}</Fragment>
      })}
    </Fragment>
  )
}
