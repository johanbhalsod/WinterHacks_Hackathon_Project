import { useMemo, useState } from 'react'
import { Badge } from '../../components/Badge'
import { EmptyState } from '../../components/EmptyState'
import { Icon, ITEM_TYPE_ICONS } from '../../components/Icons'
import {
  formatDateTime,
  formatRelativeTime,
  ITEM_TYPE_LABELS,
  itemLabel,
  sortRequestsByUrgency,
  URGENCIES,
  URGENCY_LABELS,
  urgencyTone,
} from '../../lib/format'
import type { ShelterRequest, Urgency } from '../../types/api'

interface RequestListProps {
  requests: ShelterRequest[]
}

function searchText(request: ShelterRequest): string {
  return `${request.shelterName} ${request.location} ${ITEM_TYPE_LABELS[request.itemType]}`.toLowerCase()
}

export function RequestList({ requests }: RequestListProps) {
  const [search, setSearch] = useState('')
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | Urgency>('all')

  const counts = useMemo(() => {
    const next: Record<Urgency, number> = { critical: 0, high: 0, normal: 0 }
    for (const request of requests) {
      next[request.urgency] += 1
    }
    return next
  }, [requests])

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = requests.filter((request) => {
      if (urgencyFilter !== 'all' && request.urgency !== urgencyFilter) return false
      if (query.length > 0 && !searchText(request).includes(query)) return false
      return true
    })
    return sortRequestsByUrgency(filtered)
  }, [requests, search, urgencyFilter])

  if (requests.length === 0) {
    return (
      <EmptyState
        icon="home"
        title="No shelter requests yet"
        description="When a shelter or NGO needs winter essentials, post the request here so it can be matched with available stock."
      />
    )
  }

  return (
    <div className="list-wrap">
      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" size={16} className="search-box__icon" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search shelter or location…"
            aria-label="Search shelter requests"
          />
        </div>
      </div>

      <div className="filter-chips" role="group" aria-label="Filter requests by urgency">
        <button
          type="button"
          className={`chip${urgencyFilter === 'all' ? ' chip--active' : ''}`}
          aria-pressed={urgencyFilter === 'all'}
          onClick={() => setUrgencyFilter('all')}
        >
          All
          <span className="chip__count">{requests.length}</span>
        </button>
        {URGENCIES.map((urgency) => (
          <button
            key={urgency}
            type="button"
            className={`chip${urgencyFilter === urgency ? ' chip--active' : ''}`}
            aria-pressed={urgencyFilter === urgency}
            onClick={() => setUrgencyFilter(urgency)}
            disabled={counts[urgency] === 0}
          >
            {URGENCY_LABELS[urgency]}
            <span className="chip__count">{counts[urgency]}</span>
          </button>
        ))}
      </div>

      <p className="list-summary" aria-live="polite">
        Showing {visible.length} of {requests.length}{' '}
        {requests.length === 1 ? 'request' : 'requests'} · sorted critical → high → normal.
      </p>

      {visible.length === 0 ? (
        <EmptyState
          compact
          icon="search"
          title="No requests match"
          description="Try a different shelter, location, or urgency level."
          action={
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setSearch('')
                setUrgencyFilter('all')
              }}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <ul className="card-list">
          {visible.map((request) => (
            <li key={request.requestId}>
              <article className={`request-card request-card--${request.urgency}`}>
                <div className="badge-row">
                  <Badge tone={urgencyTone(request.urgency)}>
                    {URGENCY_LABELS[request.urgency]} priority
                  </Badge>
                  <Badge tone="info">{request.status}</Badge>
                  <span className="request-card__type">
                    <Icon name={ITEM_TYPE_ICONS[request.itemType]} size={14} />
                    {ITEM_TYPE_LABELS[request.itemType]}
                  </span>
                </div>

                <h3 className="request-card__title">
                  {request.quantityNeeded} {itemLabel(request.itemType, request.quantityNeeded)}{' '}
                  needed
                </h3>
                <p className="request-card__shelter">{request.shelterName}</p>

                <div className="meta-row">
                  <span className="meta-item">
                    <Icon name="pin" size={15} />
                    {request.location}
                  </span>
                  <span className="meta-item" title={formatDateTime(request.createdAt)}>
                    <Icon name="clock" size={15} />
                    Raised {formatRelativeTime(request.createdAt)}
                  </span>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
