import type { ReactNode } from 'react'
import type { DeliveryStatus } from '../../types/api'

interface DeliveryColumnProps {
  status: DeliveryStatus
  title: string
  description: string
  count: number
  emptyMessage: string
  children: ReactNode
}

export function DeliveryColumn({
  status,
  title,
  description,
  count,
  emptyMessage,
  children,
}: DeliveryColumnProps) {
  const modifier = status.toLowerCase()

  return (
    <section
      className={`delivery-column delivery-column--${modifier}`}
      aria-labelledby={`delivery-column-${modifier}`}
    >
      <header className="delivery-column__head">
        <div className="delivery-column__title-row">
          <span className={`status-dot status-dot--${modifier}`} aria-hidden="true" />
          <h2 id={`delivery-column-${modifier}`}>{title}</h2>
          <span
            className="delivery-column__count"
            aria-label={`${count} ${title.toLowerCase()} ${count === 1 ? 'delivery' : 'deliveries'}`}
          >
            {count}
          </span>
        </div>
        <p className="delivery-column__description">{description}</p>
      </header>

      <div className="delivery-column__body">
        {count === 0 ? <p className="delivery-column__empty">{emptyMessage}</p> : children}
      </div>
    </section>
  )
}
