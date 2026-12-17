import { Badge } from '../../components/Badge'
import { Icon } from '../../components/Icons'
import {
  formatDateTime,
  itemLabel,
  URGENCY_LABELS,
  urgencyTone,
} from '../../lib/format'
import type { Delivery } from '../../types/api'

interface DeliveryCardProps {
  delivery: Delivery
  busyAction: 'claim' | 'deliver' | null
  actionsDisabled: boolean
  onClaim: (deliveryId: string) => void
  onMarkDelivered: (deliveryId: string) => void
}

export function DeliveryCard({
  delivery,
  busyAction,
  actionsDisabled,
  onClaim,
  onMarkDelivered,
}: DeliveryCardProps) {
  return (
    <article className="delivery-card">
      <div className="delivery-card__top">
        <Badge tone={urgencyTone(delivery.urgency)}>
          {URGENCY_LABELS[delivery.urgency]} priority
        </Badge>
        <span
          className="score-pill"
          title="Smart match score"
          aria-label={`Match score ${delivery.matchScore}`}
        >
          <Icon name="sparkles" size={13} />
          <span className="score-pill__label">Match</span>
          {delivery.matchScore}
        </span>
      </div>

      <h3 className="delivery-card__title">
        {delivery.quantity} {itemLabel(delivery.itemType, delivery.quantity)}
      </h3>

      <div className="route">
        <div className="route__stop">
          <span className="route__marker route__marker--pickup" aria-hidden="true" />
          <div className="route__content">
            <span className="route__label">Pickup</span>
            <p className="route__place">{delivery.pickupLocation}</p>
            <p className="route__name">{delivery.donorName}</p>
          </div>
        </div>

        <div className="route__connector" aria-hidden="true" />

        <div className="route__stop">
          <span className="route__marker route__marker--dropoff" aria-hidden="true" />
          <div className="route__content">
            <span className="route__label">Drop-off</span>
            <p className="route__place">{delivery.dropoffLocation}</p>
            <p className="route__name">{delivery.shelterName}</p>
          </div>
        </div>
      </div>

      {delivery.claimedBy ? (
        <p className="delivery-card__claimed">
          <Icon name="user" size={15} />
          <span>
            Claimed by <strong>{delivery.claimedBy}</strong>
          </span>
        </p>
      ) : null}

      <p className="delivery-card__time">
        <Icon name="clock" size={14} />
        Created {formatDateTime(delivery.createdAt)}
      </p>

      <div className="delivery-card__actions">
        {delivery.status === 'Pending' ? (
          <button
            type="button"
            className="btn btn--primary btn--full"
            onClick={() => onClaim(delivery.deliveryId)}
            disabled={actionsDisabled}
            aria-busy={busyAction === 'claim'}
          >
            {busyAction === 'claim' ? (
              <>
                <span className="spinner spinner--sm" aria-hidden="true" />
                Claiming…
              </>
            ) : (
              <>
                <Icon name="truck" size={17} />
                Claim delivery
              </>
            )}
          </button>
        ) : null}

        {delivery.status === 'Claimed' ? (
          <button
            type="button"
            className="btn btn--success btn--full"
            onClick={() => onMarkDelivered(delivery.deliveryId)}
            disabled={actionsDisabled}
            aria-busy={busyAction === 'deliver'}
          >
            {busyAction === 'deliver' ? (
              <>
                <span className="spinner spinner--sm" aria-hidden="true" />
                Updating…
              </>
            ) : (
              <>
                <Icon name="checkCircle" size={17} />
                Mark as delivered
              </>
            )}
          </button>
        ) : null}

        {delivery.status === 'Delivered' ? (
          <p className="delivery-card__complete">
            <Icon name="checkCircle" size={17} />
            Delivery completed
          </p>
        ) : null}
      </div>
    </article>
  )
}
