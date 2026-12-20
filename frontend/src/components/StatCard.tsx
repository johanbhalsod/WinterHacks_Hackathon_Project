import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { AnimatedCounter } from './ScrollPrimitives'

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
    <motion.article
      className={`stat-card stat-card--${accent}`}
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -3 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        {icon ? (
          <span className="stat-card__icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="stat-card__value">
        {typeof value === 'number' ? <AnimatedCounter value={value} /> : value}
      </p>
      {hint ? <p className="stat-card__hint">{hint}</p> : null}
    </motion.article>
  )
}
