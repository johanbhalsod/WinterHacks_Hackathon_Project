import type { Delivery, Donation, ItemType, ShelterRequest, Urgency } from '../types/api'
import { ITEM_TYPES, urgencyRank } from './format'

export interface MatchPreview {
  donation: Donation
  request: ShelterRequest
  score: number
}

export interface ItemCoverage {
  itemType: ItemType
  available: number
  needed: number
  coverage: number
  remaining: number
}

const URGENCY_SCORE: Record<Urgency, number> = {
  critical: 50,
  high: 35,
  normal: 20,
}

/** Mirrors the mock/live matching score: urgency + location + quantity fit. */
export function scoreMatch(donation: Donation, request: ShelterRequest): number {
  const urgencyScore = URGENCY_SCORE[request.urgency]
  const locationScore = donation.location === request.location ? 25 : 0
  const coverage = donation.quantity / request.quantityNeeded
  const quantityScore = coverage >= 1 ? 20 : coverage >= 0.75 ? 10 : 5

  return Math.min(100, urgencyScore + locationScore + quantityScore)
}

/** Donations that are Available and not already tied to a delivery. */
export function getUnassignedDonations(
  donations: Donation[],
  deliveries: Delivery[],
): Donation[] {
  const usedDonationIds = new Set(deliveries.map((delivery) => delivery.donationId))
  return donations.filter(
    (donation) => donation.status === 'Available' && !usedDonationIds.has(donation.donationId),
  )
}

/** Open shelter requests that do not have a delivery yet. */
export function getUnmatchedRequests(
  requests: ShelterRequest[],
  deliveries: Delivery[],
): ShelterRequest[] {
  const usedRequestIds = new Set(deliveries.map((delivery) => delivery.requestId))
  return requests.filter(
    (request) => request.status === 'Open' && !usedRequestIds.has(request.requestId),
  )
}

/**
 * Forecasts which deliveries POST /match would create right now, using the
 * same greedy urgency-first strategy as the backend/mock implementation.
 */
export function previewMatches(
  donations: Donation[],
  requests: ShelterRequest[],
  deliveries: Delivery[],
): MatchPreview[] {
  const usedDonationIds = new Set(deliveries.map((delivery) => delivery.donationId))
  const usedRequestIds = new Set(deliveries.map((delivery) => delivery.requestId))
  const candidateDonations = getUnassignedDonations(donations, deliveries)
  const candidateRequests = getUnmatchedRequests(requests, deliveries).sort(
    (a, b) => urgencyRank(a.urgency) - urgencyRank(b.urgency) || Date.parse(a.createdAt) - Date.parse(b.createdAt),
  )

  const previews: MatchPreview[] = []

  for (const request of candidateRequests) {
    const candidates = candidateDonations.filter(
      (donation) =>
        !usedDonationIds.has(donation.donationId) && donation.itemType === request.itemType,
    )

    if (candidates.length === 0) continue

    let bestDonation = candidates[0]
    let bestScore = scoreMatch(bestDonation, request)

    for (const donation of candidates.slice(1)) {
      const score = scoreMatch(donation, request)
      if (score > bestScore) {
        bestDonation = donation
        bestScore = score
      }
    }

    previews.push({ donation: bestDonation, request, score: bestScore })
    usedDonationIds.add(bestDonation.donationId)
    usedRequestIds.add(request.requestId)
  }

  return previews
}

/** Unassigned stock versus unmatched open need for each item type. */
export function computeCoverage(
  donations: Donation[],
  requests: ShelterRequest[],
  deliveries: Delivery[],
): ItemCoverage[] {
  const unassigned = getUnassignedDonations(donations, deliveries)
  const unmatched = getUnmatchedRequests(requests, deliveries)

  return ITEM_TYPES.map((itemType) => {
    const available = unassigned
      .filter((donation) => donation.itemType === itemType)
      .reduce((sum, donation) => sum + donation.quantity, 0)
    const needed = unmatched
      .filter((request) => request.itemType === itemType)
      .reduce((sum, request) => sum + request.quantityNeeded, 0)

    const coverage = needed === 0 ? (available > 0 ? 1 : 0) : Math.min(1, available / needed)
    const remaining = needed === 0 ? available : available - needed

    return { itemType, available, needed, coverage, remaining }
  })
}
