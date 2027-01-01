import type { ReactElement } from 'react'

export function RegistrationGrid(): ReactElement {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="reg-grid" />
      <div className="reg-grid-highlight" />

      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: 'calc(0.035 + var(--pointer-energy) * 0.08)',
          background:
            'radial-gradient(560px circle at var(--pointer-x) var(--pointer-y), var(--ink-primary), transparent 68%)',
        }}
      />

      <span
        className="crop-mark transition-opacity duration-300"
        style={{
          top: 'max(1.25rem, env(safe-area-inset-top))',
          left: 'var(--page-gutter)',
          opacity: 'calc(0.38 + var(--pointer-energy) * 0.35)',
        }}
      />
      <span
        className="crop-mark transition-opacity duration-300"
        style={{
          top: 'max(1.25rem, env(safe-area-inset-top))',
          right: 'var(--page-gutter)',
          opacity: 'calc(0.38 + var(--pointer-energy) * 0.35)',
        }}
      />
      <span
        className="crop-mark transition-opacity duration-300"
        style={{
          bottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          left: 'var(--page-gutter)',
          opacity: 'calc(0.28 + var(--pointer-energy) * 0.32)',
        }}
      />
      <span
        className="crop-mark transition-opacity duration-300"
        style={{
          bottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          right: 'var(--page-gutter)',
          opacity: 'calc(0.28 + var(--pointer-energy) * 0.32)',
        }}
      />
    </div>
  )
}
