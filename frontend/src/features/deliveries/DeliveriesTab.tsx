import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert } from '../../components/Alert'
import { Icon } from '../../components/Icons'
import { celebrateDelivery } from '../../lib/celebrate'
import { getErrorMessage, isApiError } from '../../api/errors'
import { ITEM_TYPE_LABELS, sortDeliveriesByUrgency } from '../../lib/format'
import type {
  ClaimDeliveryResponse,
  Delivery,
  DeliveryStatus,
  UpdateDeliveryStatusResponse,
} from '../../types/api'
import { DeliveryCard } from './DeliveryCard'
import { DeliveryColumn } from './DeliveryColumn'

const VOLUNTEER_STORAGE_KEY = 'givetogether.volunteer-name.v1'

interface DeliveriesTabProps {
  deliveries: Delivery[]
  onClaim: (deliveryId: string, volunteerName: string) => Promise<ClaimDeliveryResponse>
  onMarkDelivered: (deliveryId: string) => Promise<UpdateDeliveryStatusResponse>
}

interface Feedback {
  tone: 'success' | 'error'
  title: string
  message: string
  isConflict?: boolean
  code?: string
}

const COLUMNS: Array<{
  status: DeliveryStatus
  title: string
  description: string
  emptyMessage: string
}> = [
  {
    status: 'Pending',
    title: 'Pending',
    description: 'Ready for a volunteer to claim.',
    emptyMessage: 'No pending deliveries. Run smart matching from Admin Overview to create matches.',
  },
  {
    status: 'Claimed',
    title: 'Claimed',
    description: 'A volunteer is on pickup or drop-off.',
    emptyMessage: 'No deliveries are on the road right now.',
  },
  {
    status: 'Delivered',
    title: 'Delivered',
    description: 'Warmth that made it to the shelter.',
    emptyMessage: 'Completed deliveries will appear here.',
  },
]

function readStoredVolunteerName(): string {
  if (typeof window === 'undefined') {
    return ''
  }

  try {
    return window.localStorage.getItem(VOLUNTEER_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

function deliverySearchText(delivery: Delivery): string {
  return [
    ITEM_TYPE_LABELS[delivery.itemType],
    delivery.pickupLocation,
    delivery.dropoffLocation,
    delivery.shelterName,
    delivery.donorName,
    delivery.claimedBy ?? '',
  ]
    .join(' ')
    .toLowerCase()
}

export function DeliveriesTab({ deliveries, onClaim, onMarkDelivered }: DeliveriesTabProps) {
  const [volunteerName, setVolunteerName] = useState(readStoredVolunteerName)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState<{ deliveryId: string; action: 'claim' | 'deliver' } | null>(
    null,
  )
  const [search, setSearch] = useState('')
  const [mineOnly, setMineOnly] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      if (volunteerName.length > 0) {
        window.localStorage.setItem(VOLUNTEER_STORAGE_KEY, volunteerName)
      } else {
        window.localStorage.removeItem(VOLUNTEER_STORAGE_KEY)
      }
    } catch {
      // Saving the name is a convenience; claiming still works without storage access.
    }
  }, [volunteerName])

  const trimmedVolunteerName = volunteerName.trim()
  const hasVolunteerName = trimmedVolunteerName.length > 0
  const effectiveMineOnly = mineOnly && hasVolunteerName
  const query = search.trim().toLowerCase()

  const visibleDeliveries = useMemo(() => {
    return deliveries.filter((delivery) => {
      if (
        effectiveMineOnly &&
        (delivery.claimedBy ?? '').toLowerCase() !== trimmedVolunteerName.toLowerCase()
      ) {
        return false
      }
      if (query.length > 0 && !deliverySearchText(delivery).includes(query)) {
        return false
      }
      return true
    })
  }, [deliveries, effectiveMineOnly, query, trimmedVolunteerName])

  const grouped = useMemo(() => {
    const groups: Record<DeliveryStatus, Delivery[]> = {
      Pending: [],
      Claimed: [],
      Delivered: [],
    }

    for (const delivery of visibleDeliveries) {
      groups[delivery.status].push(delivery)
    }

    return {
      Pending: sortDeliveriesByUrgency(groups.Pending),
      Claimed: sortDeliveriesByUrgency(groups.Claimed),
      Delivered: sortDeliveriesByUrgency(groups.Delivered),
    }
  }, [visibleDeliveries])

  const totals = useMemo(() => {
    const next: Record<DeliveryStatus, number> = { Pending: 0, Claimed: 0, Delivered: 0 }
    for (const delivery of deliveries) {
      next[delivery.status] += 1
    }
    return next
  }, [deliveries])

  const deliveredPercent =
    deliveries.length === 0 ? 0 : Math.round((totals.Delivered / deliveries.length) * 100)
  const isFiltering = query.length > 0 || effectiveMineOnly

  function handleNameChange(value: string) {
    setVolunteerName(value)
    if (value.trim().length === 0) {
      setMineOnly(false)
    }
    if (feedback?.code === 'VOLUNTEER_NAME_REQUIRED') {
      setFeedback(null)
    }
  }

  async function handleClaim(deliveryId: string) {
    const trimmedName = volunteerName.trim()

    if (trimmedName.length === 0) {
      setFeedback({
        tone: 'error',
        title: 'Add your volunteer name first',
        message:
          'Enter your name above the board so the shelter knows who is bringing the delivery.',
        code: 'VOLUNTEER_NAME_REQUIRED',
      })
      nameInputRef.current?.focus()
      return
    }

    setBusy({ deliveryId, action: 'claim' })
    setFeedback(null)

    try {
      const result = await onClaim(deliveryId, trimmedName)
      setFeedback({
        tone: 'success',
        title: 'Delivery claimed',
        message: `${result.claimedBy}, this delivery is now yours. Pick up the items and mark it as delivered once they reach the shelter.`,
      })
    } catch (error) {
      if (isApiError(error) && error.status === 409) {
        setFeedback({
          tone: 'error',
          title: 'Delivery already claimed',
          message: error.message,
          isConflict: true,
          code: error.code,
        })
      } else {
        setFeedback({
          tone: 'error',
          title: 'Could not claim this delivery',
          message: getErrorMessage(error, 'Please try again.'),
        })
      }
    } finally {
      setBusy(null)
    }
  }

  async function handleMarkDelivered(deliveryId: string) {
    setBusy({ deliveryId, action: 'deliver' })
    setFeedback(null)

    try {
      await onMarkDelivered(deliveryId)
      celebrateDelivery()
      setFeedback({
        tone: 'success',
        title: 'Delivery completed',
        message: 'This delivery is now marked as Delivered. Thank you for bringing the warmth!',
      })
    } catch (error) {
      if (isApiError(error) && error.status === 409) {
        setFeedback({
          tone: 'error',
          title: 'Delivery status changed',
          message: error.message,
          isConflict: true,
          code: error.code,
        })
      } else {
        setFeedback({
          tone: 'error',
          title: 'Could not update this delivery',
          message: getErrorMessage(error, 'Please try again.'),
        })
      }
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">Volunteer Deliveries</p>
          <h1>Pick up, deliver, and keep the city warm.</h1>
          <p className="page-heading__sub">
            Claim a pending task, collect the donation from the pickup point, and mark it delivered
            once it reaches the shelter.
          </p>
        </div>
      </header>

      {feedback ? (
        <Alert tone={feedback.tone} title={feedback.title} onDismiss={() => setFeedback(null)}>
          <p>{feedback.message}</p>
          {feedback.isConflict ? (
            <p className="alert__meta">
              <span className="code-chip">409 Conflict</span>
              {feedback.code ? (
                <span>
                  Error code: <code>{feedback.code}</code>
                </span>
              ) : null}
              <span>The delivery board has been refreshed.</span>
            </p>
          ) : null}
        </Alert>
      ) : null}

      <div className="volunteer-strip">
        <div className="field volunteer-strip__field">
          <label htmlFor="volunteer-name">Your volunteer name</label>
          <div className="input-with-icon">
            <Icon name="user" size={17} className="input-with-icon__icon" />
            <input
              ref={nameInputRef}
              id="volunteer-name"
              name="volunteerName"
              type="text"
              value={volunteerName}
              onChange={(event) => handleNameChange(event.target.value)}
              placeholder="e.g. Aarav Patel"
              autoComplete="name"
              maxLength={80}
            />
          </div>
        </div>
        <p className="volunteer-strip__hint">
          Your name is sent with the claim request and remembered on this device.
          {hasVolunteerName ? (
            <span className="saved-note">
              <Icon name="checkCircle" size={14} /> Saved locally
            </span>
          ) : null}
        </p>
      </div>

      <div className="board-summary panel">
        <div className="board-summary__stats">
          <div className="board-stat">
            <span className="board-stat__dot status-dot--pending" aria-hidden="true" />
            <span className="board-stat__label">Pending</span>
            <strong>{totals.Pending}</strong>
          </div>
          <div className="board-stat">
            <span className="board-stat__dot status-dot--claimed" aria-hidden="true" />
            <span className="board-stat__label">Claimed</span>
            <strong>{totals.Claimed}</strong>
          </div>
          <div className="board-stat">
            <span className="board-stat__dot status-dot--delivered" aria-hidden="true" />
            <span className="board-stat__label">Delivered</span>
            <strong>{totals.Delivered}</strong>
          </div>
        </div>
        <div className="board-summary__progress">
          <div className="board-summary__progress-head">
            <span>Delivery progress</span>
            <strong>{deliveredPercent}%</strong>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-label="Deliveries completed"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={deliveredPercent}
          >
            <span
              className="progress__bar progress__bar--delivered"
              style={{ width: `${deliveredPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="board-toolbar">
        <div className="search-box">
          <Icon name="search" size={16} className="search-box__icon" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search shelter, donor, or area…"
            aria-label="Search deliveries"
          />
        </div>
        <button
          type="button"
          className={`chip${effectiveMineOnly ? ' chip--active' : ''}`}
          aria-pressed={effectiveMineOnly}
          disabled={!hasVolunteerName}
          title={
            hasVolunteerName
              ? 'Show only deliveries claimed under your volunteer name'
              : 'Enter your volunteer name to filter your deliveries'
          }
          onClick={() => setMineOnly((current) => !current)}
        >
          <Icon name="user" size={14} />
          Only my deliveries
        </button>
      </div>

      <div className="delivery-board">
        {COLUMNS.map((column) => (
          <DeliveryColumn
            key={column.status}
            status={column.status}
            title={column.title}
            description={column.description}
            count={grouped[column.status].length}
            emptyMessage={
              isFiltering ? 'No deliveries match your filters.' : column.emptyMessage
            }
          >
            {grouped[column.status].map((delivery) => (
              <DeliveryCard
                key={delivery.deliveryId}
                delivery={delivery}
                busyAction={busy?.deliveryId === delivery.deliveryId ? busy.action : null}
                actionsDisabled={busy !== null}
                isMine={
                  hasVolunteerName &&
                  delivery.claimedBy?.toLowerCase() === trimmedVolunteerName.toLowerCase()
                }
                onClaim={(deliveryId) => {
                  void handleClaim(deliveryId)
                }}
                onMarkDelivered={(deliveryId) => {
                  void handleMarkDelivered(deliveryId)
                }}
              />
            ))}
          </DeliveryColumn>
        ))}
      </div>
    </>
  )
}
