import type {
  Delivery,
  DeliveryStatus,
  Donation,
  ItemType,
  ShelterRequest,
  Urgency,
} from '../types/api'

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export const ITEM_TYPES: ItemType[] = ['blankets', 'jackets', 'sweaters', 'socks', 'other']
export const URGENCIES: Urgency[] = ['critical', 'high', 'normal']

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  blankets: 'Blankets',
  jackets: 'Jackets',
  sweaters: 'Sweaters',
  socks: 'Socks',
  other: 'Other essentials',
}

export const URGENCY_LABELS: Record<Urgency, string> = {
  critical: 'Critical',
  high: 'High',
  normal: 'Normal',
}

export const URGENCY_OPTION_LABELS: Record<Urgency, string> = {
  critical: 'Critical — immediate need',
  high: 'High — needed soon',
  normal: 'Normal — routine support',
}

const ITEM_SINGULAR_LABELS: Record<ItemType, string> = {
  blankets: 'blanket',
  jackets: 'jacket',
  sweaters: 'sweater',
  socks: 'pair of socks',
  other: 'essential kit',
}

const ITEM_PLURAL_LABELS: Record<ItemType, string> = {
  blankets: 'blankets',
  jackets: 'jackets',
  sweaters: 'sweaters',
  socks: 'pairs of socks',
  other: 'essential kits',
}

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function itemLabel(itemType: ItemType, quantity: number): string {
  return quantity === 1 ? ITEM_SINGULAR_LABELS[itemType] : ITEM_PLURAL_LABELS[itemType]
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate)

  if (Number.isNaN(date.getTime())) {
    return isoDate
  }

  return dateTimeFormatter.format(date)
}

/** Short, human-friendly age such as "4m ago" or "2d ago"; falls back to date text if old. */
export function formatRelativeTime(isoDate: string, now: number = Date.now()): string {
  const timestamp = Date.parse(isoDate)

  if (Number.isNaN(timestamp)) {
    return isoDate
  }

  const seconds = Math.round((now - timestamp) / 1000)
  if (seconds < 60) return 'just now'

  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`

  const days = Math.round(hours / 24)
  if (days < 7) return `${days}d ago`

  return formatDateTime(isoDate)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value)
}

export function getSafeHttpUrl(value: string): string | null {
  const trimmed = value.trim()

  if (!/^https?:\/\//i.test(trimmed)) {
    return null
  }

  try {
    const url = new URL(trimmed)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null
  } catch {
    return null
  }
}

function toTimestamp(isoDate: string): number {
  const timestamp = Date.parse(isoDate)
  return Number.isNaN(timestamp) ? 0 : timestamp
}

export function urgencyRank(urgency: Urgency): number {
  if (urgency === 'critical') return 0
  if (urgency === 'high') return 1
  return 2
}

export function sortRequestsByUrgency(requests: ShelterRequest[]): ShelterRequest[] {
  return [...requests].sort((a, b) => {
    const urgencyDifference = urgencyRank(a.urgency) - urgencyRank(b.urgency)
    if (urgencyDifference !== 0) {
      return urgencyDifference
    }

    return toTimestamp(a.createdAt) - toTimestamp(b.createdAt)
  })
}

export function sortDeliveriesByUrgency(deliveries: Delivery[]): Delivery[] {
  return [...deliveries].sort((a, b) => {
    const urgencyDifference = urgencyRank(a.urgency) - urgencyRank(b.urgency)
    if (urgencyDifference !== 0) {
      return urgencyDifference
    }

    return toTimestamp(a.createdAt) - toTimestamp(b.createdAt)
  })
}

export function sortDonationsNewestFirst(donations: Donation[]): Donation[] {
  return [...donations].sort((a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt))
}

export function urgencyTone(urgency: Urgency): BadgeTone {
  if (urgency === 'critical') return 'danger'
  if (urgency === 'high') return 'warning'
  return 'neutral'
}

export function deliveryTone(status: DeliveryStatus): BadgeTone {
  if (status === 'Pending') return 'warning'
  if (status === 'Claimed') return 'info'
  return 'success'
}
