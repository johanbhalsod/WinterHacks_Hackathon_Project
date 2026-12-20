import { useMemo, useState } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { Icon, ITEM_TYPE_ICONS } from '../../components/Icons'
import { Badge } from '../../components/Badge'
import {
  formatDateTime,
  formatNumber,
  formatRelativeTime,
  getSafeHttpUrl,
  itemLabel,
  ITEM_TYPES,
  ITEM_TYPE_LABELS,
  sortDonationsNewestFirst,
} from '../../lib/format'
import type { Donation, ItemType } from '../../types/api'

interface DonationListProps {
  donations: Donation[]
}

type SortMode = 'newest' | 'oldest' | 'largest'

function searchText(donation: Donation): string {
  return `${donation.donorName} ${donation.location} ${ITEM_TYPE_LABELS[donation.itemType]}`.toLowerCase()
}

export function DonationList({ donations }: DonationListProps) {
  const [search, setSearch] = useState('')
  const [itemFilter, setItemFilter] = useState<'all' | ItemType>('all')
  const [sort, setSort] = useState<SortMode>('newest')

  const counts = useMemo(() => {
    const next: Record<ItemType, number> = {
      blankets: 0,
      jackets: 0,
      sweaters: 0,
      socks: 0,
      other: 0,
    }
    for (const donation of donations) {
      next[donation.itemType] += 1
    }
    return next
  }, [donations])

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    let result = donations.filter((donation) => {
      if (itemFilter !== 'all' && donation.itemType !== itemFilter) return false
      if (query.length > 0 && !searchText(donation).includes(query)) return false
      return true
    })

    if (sort === 'newest') {
      result = sortDonationsNewestFirst(result)
    } else if (sort === 'oldest') {
      result = sortDonationsNewestFirst(result).reverse()
    } else {
      result = [...result].sort((a, b) => b.quantity - a.quantity)
    }

    return result
  }, [donations, itemFilter, search, sort])

  if (donations.length === 0) {
    return (
      <EmptyState
        icon="gift"
        title="No donations yet"
        description="Add the first donation using the form to start building available winter stock."
      />
    )
  }

  const visibleItems = visible.reduce((sum, donation) => sum + donation.quantity, 0)
  const totalItems = donations.reduce((sum, donation) => sum + donation.quantity, 0)
  const isFiltered = search.trim().length > 0 || itemFilter !== 'all'

  return (
    <div className="list-wrap">
      <div className="toolbar">
        <div className="search-box">
          <Icon name="search" size={16} className="search-box__icon" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search donor or location…"
            aria-label="Search donations"
          />
        </div>
        <label className="toolbar__sort">
          <span className="sr-only">Sort donations</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortMode)}
            aria-label="Sort donations"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="largest">Largest quantity</option>
          </select>
        </label>
      </div>

      <div className="filter-chips" role="group" aria-label="Filter donations by item type">
        <button
          type="button"
          className={`chip${itemFilter === 'all' ? ' chip--active' : ''}`}
          aria-pressed={itemFilter === 'all'}
          onClick={() => setItemFilter('all')}
        >
          All
          <span className="chip__count">{donations.length}</span>
        </button>
        {ITEM_TYPES.map((itemType) => (
          <button
            key={itemType}
            type="button"
            className={`chip${itemFilter === itemType ? ' chip--active' : ''}`}
            aria-pressed={itemFilter === itemType}
            onClick={() => setItemFilter(itemType)}
            disabled={counts[itemType] === 0}
          >
            {ITEM_TYPE_LABELS[itemType]}
            <span className="chip__count">{counts[itemType]}</span>
          </button>
        ))}
      </div>

      <p className="list-summary" aria-live="polite">
        Showing {visible.length} of {donations.length}{' '}
        {donations.length === 1 ? 'donation' : 'donations'} ·{' '}
        {formatNumber(isFiltered ? visibleItems : totalItems)}{' '}
        {(isFiltered ? visibleItems : totalItems) === 1 ? 'item' : 'items'}
      </p>

      {visible.length === 0 ? (
        <EmptyState
          compact
          icon="search"
          title="No donations match"
          description="Try a different donor, location, or item type."
          action={
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setSearch('')
                setItemFilter('all')
              }}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <ul className="card-list">
          {visible.map((donation) => {
            const imageUrl = getSafeHttpUrl(donation.imageUrl)

            return (
              <li key={donation.donationId}>
                <article className="item-card">
                  <span
                    className={`item-icon item-icon--${donation.itemType}`}
                    aria-hidden="true"
                  >
                    <Icon name={ITEM_TYPE_ICONS[donation.itemType]} size={22} />
                  </span>

                  <div className="item-card__main">
                    <div className="item-card__head">
                      <div>
                        <h3 className="item-card__title">
                          {formatNumber(donation.quantity)}{' '}
                          {itemLabel(donation.itemType, donation.quantity)}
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
                      <span
                        className="meta-item"
                        title={formatDateTime(donation.createdAt)}
                      >
                        <Icon name="clock" size={15} />
                        {formatRelativeTime(donation.createdAt)}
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

                  {imageUrl ? (
                    <img
                      className="item-card__thumb"
                      src={imageUrl}
                      alt=""
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.hidden = true
                      }}
                    />
                  ) : null}
                </article>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
