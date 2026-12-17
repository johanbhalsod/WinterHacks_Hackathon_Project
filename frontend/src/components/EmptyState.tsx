import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icons'

interface EmptyStateProps {
  icon?: IconName
  title: string
  description: string
  action?: ReactNode
  compact?: boolean
}

export function EmptyState({
  icon = 'box',
  title,
  description,
  action,
  compact = false,
}: EmptyStateProps) {
  return (
    <div className={`empty-state${compact ? ' empty-state--compact' : ''}`}>
      <span className="empty-state__icon" aria-hidden="true">
        <Icon name={icon} size={compact ? 20 : 24} />
      </span>
      <p className="empty-state__title">{title}</p>
      <p className="empty-state__description">{description}</p>
      {action ? <div className="empty-state__action">{action}</div> : null}
    </div>
  )
}
