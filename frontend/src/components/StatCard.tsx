import type { ReactNode } from 'react'

export type StatAccent = 'blue' | 'amber' | 'green' | 'rose' | 'slate'

interface StatCardProps {
  label: string
  value: string | number
  hint?: ReactNode
  accent?: StatAccent
  icon?: ReactNode
}

export function StatCard({ label, value, hint, accent = 'blue', icon }: StatCardProps) {
  return (
    <article className={`stat-card stat-card--${accent}`}>
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        {icon ? (
          <span className="stat-card__icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="stat-card__value">{value}</p>
      {hint ? <p className="stat-card__hint">{hint}</p> : null}
    </article>
  )
}
