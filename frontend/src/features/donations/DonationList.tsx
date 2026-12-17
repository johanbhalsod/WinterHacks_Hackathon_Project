import { EmptyState } from '../../components/EmptyState'
import { Icon } from '../../components/Icons'
import { Badge } from '../../components/Badge'
import {
  formatDateTime,
  getSafeHttpUrl,
  itemLabel,
  sortDonationsNewestFirst,
} from '../../lib/format'
import type { Donation } from '../../types/api'

interface DonationListProps {
  donations: Donation[]
}

export function DonationList({ donations }: DonationListProps) {
  if (donations.length === 0) {
    return (
      <EmptyState
        icon="gift"
        title="No donations yet"
        description="Add the first donation using the form to start building available winter stock."
      />
    )
  }

  const sortedDonations = sortDonationsNewestFirst(donations)

  return (
    <ul className="card-list">
      {sortedDonations.map((donation) => {
        const imageUrl = getSafeHttpUrl(donation.imageUrl)

        return (
          <li key={donation.donationId}>
            <article className="item-card">
              <span
                className={`item-icon item-icon--${donation.itemType}`}
                aria-hidden="true"
              >
                <Icon name="box" size={22} />
              </span>

              <div className="item-card__main">
                <div className="item-card__head">
                  <div>
                    <h3 className="item-card__title">
                      {donation.quantity} {itemLabel(donation.itemType, donation.quantity)}
                    </h3>
                    <p className="item-card__sub">{donation.donorName}</p>
                  </div>
                  <Badge tone="success">{donation.status}</Badge>
                </div>

                <div className="meta-row">
                  <span className="meta-item">
                    <Icon name="pin" size={15} />
                    {donation.location}
                  </span>
                  <span className="meta-item">
                    <Icon name="clock" size={15} />
                    {formatDateTime(donation.createdAt)}
                  </span>
                  {imageUrl ? (
                    <a
                      className="meta-link"
                      href={imageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Icon name="image" size={15} />
                      View photo
                    </a>
                  ) : null}
                </div>
              </div>
            </article>
          </li>
        )
      })}
    </ul>
  )
}
