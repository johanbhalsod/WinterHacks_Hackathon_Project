import { useMemo, useState } from 'react'
import { getErrorMessage } from '../../api/errors'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/Badge'
import { EmptyState } from '../../components/EmptyState'
import { Icon, ITEM_TYPE_ICONS } from '../../components/Icons'
import { StatCard } from '../../components/StatCard'
import {
  deliveryTone,
  formatDateTime,
  formatNumber,
  formatRelativeTime,
  itemLabel,
  sortDonationsNewestFirst,
  sortRequestsByUrgency,
  URGENCY_LABELS,
  urgencyTone,
} from '../../lib/format'
import { computeCoverage, previewMatches } from '../../lib/matching'
import type { Delivery, Donation, MatchResponse, ShelterRequest } from '../../types/api'

interface AdminTabProps {
  donations: Donation[]
  requests: ShelterRequest[]
  deliveries: Delivery[]
  onRunMatch: () => Promise<MatchResponse>
  onViewDeliveries: () => void
}

interface Feedback {
  tone: 'success' | 'info' | 'error'
  title: string
  message: string
  showDeliveriesAction?: boolean
}

type StageKey = 'pending' | 'claimed' | 'delivered'

export function AdminTab({
  donations,
  requests,
  deliveries,
  onRunMatch,
  onViewDeliveries,
}: AdminTabProps) {
  const [matching, setMatching] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const pendingCount = deliveries.filter((delivery) => delivery.status === 'Pending').length
  const claimedCount = deliveries.filter((delivery) => delivery.status === 'Claimed').length
  const deliveredCount = deliveries.filter((delivery) => delivery.status === 'Delivered').length
  const totalDeliveries = deliveries.length
  const inMotionCount = pendingCount + claimedCount
  const deliveredPercent =
    totalDeliveries === 0 ? 0 : Math.round((deliveredCount / totalDeliveries) * 100)

  const openRequests = requests.filter((request) => request.status === 'Open')
  const criticalCount = openRequests.filter((request) => request.urgency === 'critical').length
  const highCount = openRequests.filter((request) => request.urgency === 'high').length
  const totalItems = donations.reduce((sum, donation) => sum + donation.quantity, 0)

  const urgentRequests = useMemo(
    () =>
      sortRequestsByUrgency(requests).filter(
        (request) => request.status === 'Open' && request.urgency !== 'normal',
      ),
    [requests],
  )

  const recentDonations = useMemo(
    () => sortDonationsNewestFirst(donations).slice(0, 5),
    [donations],
  )

  const recentDeliveries = useMemo(
    () =>
      [...deliveries]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 5),
    [deliveries],
  )

  const matchPreview = useMemo(
    () => previewMatches(donations, requests, deliveries),
    [deliveries, donations, requests],
  )

  const coverage = useMemo(
    () => computeCoverage(donations, requests, deliveries),
    [deliveries, donations, requests],
  )
  const coverageRows = coverage.filter((row) => row.available > 0 || row.needed > 0)

  const stages: Array<{
    key: StageKey
    label: string
    description: string
    count: number
  }> = [
    {
      key: 'pending',
      label: 'Pending',
      description: 'Waiting for a volunteer',
      count: pendingCount,
    },
    {
      key: 'claimed',
      label: 'Claimed',
      description: 'On the way to a shelter',
      count: claimedCount,
    },
    {
      key: 'delivered',
      label: 'Delivered',
      description: 'Warmth delivered',
      count: deliveredCount,
    },
  ]

  async function handleRunMatching() {
    setMatching(true)
    setFeedback(null)

    try {
      const result = await onRunMatch()

      if (result.matchedCount > 0) {
        setFeedback({
          tone: 'success',
          title: 'Smart matching complete',
          message: `Created ${result.matchedCount} new pending ${
            result.matchedCount === 1 ? 'delivery' : 'deliveries'
          } from available donations and open requests.`,
          showDeliveriesAction: true,
        })
      } else {
        setFeedback({
          tone: 'info',
          title: 'No new matches found',
          message:
            'Every open request already has a delivery, or there is no matching available stock right now.',
        })
      }
    } catch (error) {
      setFeedback({
        tone: 'error',
        title: 'Smart matching failed',
        message: getErrorMessage(error, 'Could not run smart matching. Please try again.'),
      })
    } finally {
      setMatching(false)
    }
  }

  return (
    <>
      <header className="page-heading page-heading--with-action">
        <div>
          <p className="eyebrow">Admin Overview</p>
          <h1>The warmth at a glance.</h1>
          <p className="page-heading__sub">
            Track donated stock, urgent shelter needs, and every delivery from pickup to drop-off.
            Run smart matching when you are ready to create new delivery tasks.
          </p>
        </div>

        <button
          type="button"
          className="btn btn--primary page-heading__action"
          onClick={() => {
            void handleRunMatching()
          }}
          disabled={matching}
          aria-busy={matching}
        >
          {matching ? (
            <>
              <span className="spinner spinner--sm" aria-hidden="true" />
              Matching…
            </>
          ) : (
            <>
              <Icon name="sparkles" size={18} />
              Run smart matching
            </>
          )}
        </button>
      </header>

      {feedback ? (
        <Alert
          tone={feedback.tone}
          title={feedback.title}
          onDismiss={() => setFeedback(null)}
          action={
            feedback.showDeliveriesAction
              ? { label: 'View deliveries', onClick: onViewDeliveries }
              : undefined
          }
        >
          <p>{feedback.message}</p>
        </Alert>
      ) : null}

      <div className="stats-grid">
        <StatCard
          label="Items donated"
          value={formatNumber(totalItems)}
          hint={
            donations.length === 1 ? '1 donation record' : `${donations.length} donation records`
          }
          accent="blue"
          icon={<Icon name="gift" size={20} />}
        />
        <StatCard
          label="Open shelter requests"
          value={openRequests.length}
          hint={`${criticalCount} critical · ${highCount} high urgency`}
          accent="rose"
          icon={<Icon name="home" size={20} />}
        />
        <StatCard
          label="Deliveries in motion"
          value={inMotionCount}
          hint={`${pendingCount} pending · ${claimedCount} claimed`}
          accent="amber"
          icon={<Icon name="truck" size={20} />}
        />
        <StatCard
          label="Delivered"
          value={deliveredCount}
          hint={`${deliveredPercent}% of ${
            totalDeliveries === 1 ? '1 delivery' : `${totalDeliveries} deliveries`
          }`}
          accent="green"
          icon={<Icon name="checkCircle" size={20} />}
        />
      </div>

      <div className="admin-grid">
        <section className="panel" aria-labelledby="admin-pipeline-heading">
          <div className="panel__head panel__head--row">
            <div>
              <h2 id="admin-pipeline-heading">Delivery pipeline</h2>
              <p>How warmth is moving from pickup to shelter.</p>
            </div>
            <span className="panel__badge">{deliveredPercent}% delivered</span>
          </div>

          {totalDeliveries === 0 ? (
            <EmptyState
              compact
              icon="truck"
              title="No deliveries yet"
              description="Run smart matching to turn available donations and open requests into pending delivery tasks."
            />
          ) : (
            <ul className="pipeline">
              {stages.map((stage) => {
                const width =
                  totalDeliveries === 0
                    ? 0
                    : Math.round((stage.count / totalDeliveries) * 100)

                return (
                  <li className="pipeline-row" key={stage.key}>
                    <div className="pipeline-row__head">
                      <span className="pipeline-row__label">
                        <span
                          className={`status-dot status-dot--${stage.key}`}
                          aria-hidden="true"
                        />
                        {stage.label}
                        <span className="pipeline-row__hint">{stage.description}</span>
                      </span>
                      <strong className="pipeline-row__count">{stage.count}</strong>
                    </div>
                    <div
                      className="progress"
                      role="progressbar"
                      aria-label={`${stage.label} deliveries`}
                      aria-valuemin={0}
                      aria-valuemax={Math.max(totalDeliveries, 1)}
                      aria-valuenow={stage.count}
                    >
                      <span
                        className={`progress__bar progress__bar--${stage.key}`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="panel" aria-labelledby="admin-preview-heading">
          <div className="panel__head panel__head--row">
            <div>
              <h2 id="admin-preview-heading">Smart matching preview</h2>
              <p>What the next matching run would create, scored by urgency, location, and fit.</p>
            </div>
            <span className="panel__badge panel__badge--blue">
              {matchPreview.length} ready
            </span>
          </div>

          {matchPreview.length === 0 ? (
            <EmptyState
              compact
              icon="sparkles"
              title="Nothing left to match"
              description="Every open request already has a delivery, or no available stock matches the items still needed."
            />
          ) : (
            <>
              <ul className="preview-list">
                {matchPreview.slice(0, 4).map(({ donation, request, score }) => (
                  <li className="preview-row" key={`${donation.donationId}-${request.requestId}`}>
                    <span
                      className={`item-icon item-icon--sm item-icon--${request.itemType}`}
                      aria-hidden="true"
                    >
                      <Icon name={ITEM_TYPE_ICONS[request.itemType]} size={16} />
                    </span>
                    <div className="preview-row__main">
                      <p className="preview-row__title">
                        {Math.min(donation.quantity, request.quantityNeeded)}{' '}
                        {itemLabel(request.itemType, Math.min(donation.quantity, request.quantityNeeded))}{' '}
                        for {request.shelterName}
                      </p>
                      <p className="preview-row__meta">
                        {donation.donorName} ({donation.location}) → {request.location}
                      </p>
                    </div>
                    <span
                      className="score-pill"
                      aria-label={`Projected match score ${score}`}
                      title="Projected match score"
                    >
                      <Icon name="sparkles" size={13} />
                      {score}
                    </span>
                  </li>
                ))}
              </ul>
              {matchPreview.length > 4 ? (
                <p className="panel__footnote">
                  Showing 4 of {matchPreview.length} projected matches.
                </p>
              ) : null}
            </>
          )}
        </section>
      </div>

      <div className="admin-grid">
        <section className="panel" aria-labelledby="admin-urgent-heading">
          <div className="panel__head">
            <h2 id="admin-urgent-heading">Most urgent requests</h2>
            <p>Critical and high-priority shelter needs, sorted by urgency.</p>
          </div>

          {urgentRequests.length === 0 ? (
            <EmptyState
              compact
              icon="checkCircle"
              title="No urgent requests"
              description="There are no critical or high-priority requests waiting right now."
            />
          ) : (
            <>
              <ul className="compact-list">
                {urgentRequests.slice(0, 5).map((request) => (
                  <li className="compact-row" key={request.requestId}>
                    <div className="badge-row">
                      <Badge tone={urgencyTone(request.urgency)}>
                        {URGENCY_LABELS[request.urgency]} priority
                      </Badge>
                      <Badge tone="info">{request.status}</Badge>
                    </div>
                    <p className="compact-row__title">
                      {request.quantityNeeded} {itemLabel(request.itemType, request.quantityNeeded)}{' '}
                      for {request.shelterName}
                    </p>
                    <p className="compact-row__meta">
                      <span className="meta-item">
                        <Icon name="pin" size={14} />
                        {request.location}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="meta-item" title={formatDateTime(request.createdAt)}>
                        <Icon name="clock" size={14} />
                        {formatRelativeTime(request.createdAt)}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
              {urgentRequests.length > 5 ? (
                <p className="panel__footnote">
                  Showing 5 of {urgentRequests.length} urgent requests.
                </p>
              ) : null}
            </>
          )}
        </section>

        <section className="panel" aria-labelledby="admin-coverage-heading">
          <div className="panel__head">
            <h2 id="admin-coverage-heading">Stock vs. shelter need</h2>
            <p>
              Unassigned available donations compared with open requests that still need a
              delivery.
            </p>
          </div>

          {coverageRows.length === 0 ? (
            <EmptyState
              compact
              icon="checkCircle"
              title="Everything is assigned"
              description="Every available donation already has a delivery. New donations or requests will appear here immediately."
            />
          ) : (
            <>
              <ul className="coverage-list">
                {coverageRows.map((row) => {
                  const percent = Math.round(row.coverage * 100)
                  const isShort = row.needed > 0 && row.available < row.needed
                  const isCovered = row.needed > 0 && row.available >= row.needed

                  return (
                    <li className="coverage-row" key={row.itemType}>
                      <div className="coverage-row__head">
                        <span className="coverage-row__label">
                          <span
                            className={`item-icon item-icon--sm item-icon--${row.itemType}`}
                            aria-hidden="true"
                          >
                            <Icon name={ITEM_TYPE_ICONS[row.itemType]} size={15} />
                          </span>
                          <span>
                            <strong>{formatNumber(row.available)}</strong> available
                            <span className="coverage-row__divider" aria-hidden="true">
                              ·
                            </span>
                            <strong>{formatNumber(row.needed)}</strong> needed
                          </span>
                        </span>
                        {row.needed === 0 ? (
                          <Badge tone="success">Stock ready</Badge>
                        ) : isShort ? (
                          <Badge tone="danger">Short by {formatNumber(-row.remaining)}</Badge>
                        ) : isCovered ? (
                          <Badge tone="success">Covered</Badge>
                        ) : null}
                      </div>
                      <div
                        className="progress"
                        role="progressbar"
                        aria-label={`${row.itemType} coverage`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percent}
                      >
                        <span
                          className={`progress__bar ${isShort ? 'progress__bar--short' : 'progress__bar--covered'}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
              <p className="panel__footnote">
                Coverage updates automatically whenever donations, requests, or deliveries change.
              </p>
            </>
          )}
        </section>
      </div>

      <div className="admin-grid">
        <section className="panel" aria-labelledby="admin-recent-heading">
          <div className="panel__head">
            <h2 id="admin-recent-heading">Recent donations</h2>
            <p>The latest winter stock added to the donation centre.</p>
          </div>

          {recentDonations.length === 0 ? (
            <EmptyState
              compact
              icon="gift"
              title="No donations yet"
              description="New donations from the Donation Centre will show up here."
            />
          ) : (
            <ul className="recent-list">
              {recentDonations.map((donation) => (
                <li className="recent-row" key={donation.donationId}>
                  <span
                    className={`item-icon item-icon--sm item-icon--${donation.itemType}`}
                    aria-hidden="true"
                  >
                    <Icon name={ITEM_TYPE_ICONS[donation.itemType]} size={17} />
                  </span>
                  <div className="recent-row__main">
                    <p className="recent-row__title">
                      {donation.quantity} {itemLabel(donation.itemType, donation.quantity)}
                    </p>
                    <p className="recent-row__meta">
                      {donation.donorName} · {donation.location} ·{' '}
                      {formatRelativeTime(donation.createdAt)}
                    </p>
                  </div>
                  <Badge tone="success">{donation.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-labelledby="admin-recent-deliveries-heading">
          <div className="panel__head">
            <h2 id="admin-recent-deliveries-heading">Recent deliveries</h2>
            <p>The latest tasks created by smart matching.</p>
          </div>

          {recentDeliveries.length === 0 ? (
            <EmptyState
              compact
              icon="truck"
              title="No deliveries yet"
              description="Matched deliveries will appear here as soon as smart matching runs."
            />
          ) : (
            <ul className="recent-list">
              {recentDeliveries.map((delivery) => (
                <li className="recent-row" key={delivery.deliveryId}>
                  <span
                    className={`item-icon item-icon--sm item-icon--${delivery.itemType}`}
                    aria-hidden="true"
                  >
                    <Icon name={ITEM_TYPE_ICONS[delivery.itemType]} size={17} />
                  </span>
                  <div className="recent-row__main">
                    <p className="recent-row__title">
                      {delivery.quantity} {itemLabel(delivery.itemType, delivery.quantity)} ·{' '}
                      {delivery.shelterName}
                    </p>
                    <p className="recent-row__meta">
                      {delivery.donorName} → {delivery.dropoffLocation} ·{' '}
                      {formatRelativeTime(delivery.createdAt)}
                    </p>
                  </div>
                  <Badge tone={deliveryTone(delivery.status)}>{delivery.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
