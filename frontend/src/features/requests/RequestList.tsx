import { Badge } from '../../components/Badge'
import { EmptyState } from '../../components/EmptyState'
import { Icon } from '../../components/Icons'
import {
  formatDateTime,
  ITEM_TYPE_LABELS,
  itemLabel,
  sortRequestsByUrgency,
  URGENCY_LABELS,
  urgencyTone,
} from '../../lib/format'
import type { ShelterRequest } from '../../types/api'

interface RequestListProps {
  requests: ShelterRequest[]
}

export function RequestList({ requests }: RequestListProps) {
  if (requests.length === 0) {
    return (
      <EmptyState
        icon="home"
        title="No shelter requests yet"
        description="When a shelter or NGO needs winter essentials, post the request here so it can be matched with available stock."
      />
    )
  }

  const sortedRequests = sortRequestsByUrgency(requests)

  return (
    <ul className="card-list">
      {sortedRequests.map((request) => (
        <li key={request.requestId}>
          <article className={`request-card request-card--${request.urgency}`}>
            <div className="badge-row">
              <Badge tone={urgencyTone(request.urgency)}>
                {URGENCY_LABELS[request.urgency]} priority
              </Badge>
              <Badge tone="info">{request.status}</Badge>
              <span className="request-card__type">{ITEM_TYPE_LABELS[request.itemType]}</span>
            </div>

            <h3 className="request-card__title">
              {request.quantityNeeded} {itemLabel(request.itemType, request.quantityNeeded)} needed
            </h3>
            <p className="request-card__shelter">{request.shelterName}</p>

            <div className="meta-row">
              <span className="meta-item">
                <Icon name="pin" size={15} />
                {request.location}
              </span>
              <span className="meta-item">
                <Icon name="clock" size={15} />
                Raised {formatDateTime(request.createdAt)}
              </span>
            </div>
          </article>
        </li>
      ))}
    </ul>
  )
}
