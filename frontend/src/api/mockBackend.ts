import { seedDeliveries, seedDonations, seedRequests } from '../data/mockData'
import type {
  ClaimDeliveryInput,
  ClaimDeliveryResponse,
  DeliveriesResponse,
  Delivery,
  DeliveryStatus,
  Donation,
  DonationInput,
  DonationsResponse,
  ItemType,
  MatchResponse,
  RequestsResponse,
  ShelterRequest,
  ShelterRequestInput,
  UpdateDeliveryStatusInput,
  UpdateDeliveryStatusResponse,
  Urgency,
} from '../types/api'
import { ApiError } from './errors'

const STORAGE_KEY = 'givetogether.mock.v1'
const MOCK_LATENCY_MS = 140

interface MockState {
  donations: Donation[]
  requests: ShelterRequest[]
  deliveries: Delivery[]
}

const ITEM_TYPES: ItemType[] = ['blankets', 'jackets', 'sweaters', 'socks', 'other']
const URGENCIES: Urgency[] = ['critical', 'high', 'normal']
const URGENCY_RANK: Record<Urgency, number> = {
  critical: 0,
  high: 1,
  normal: 2,
}

let memoryState: MockState | null = null

function cloneState(state: MockState): MockState {
  return {
    donations: state.donations.map((donation) => ({ ...donation })),
    requests: state.requests.map((request) => ({ ...request })),
    deliveries: state.deliveries.map((delivery) => ({ ...delivery })),
  }
}

function createSeedState(): MockState {
  return cloneState({
    donations: seedDonations,
    requests: seedRequests,
    deliveries: seedDeliveries,
  })
}

function isMockState(value: unknown): value is MockState {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const candidate = value as Record<string, unknown>
  return (
    Array.isArray(candidate.donations) &&
    Array.isArray(candidate.requests) &&
    Array.isArray(candidate.deliveries)
  )
}

function readState(): MockState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (isMockState(parsed)) {
          memoryState = cloneState(parsed)
          return cloneState(parsed)
        }
      }
    } catch {
      // Storage can be unavailable or hold invalid JSON; use the in-memory fallback.
    }
  }

  if (!memoryState) {
    memoryState = createSeedState()
  }

  return cloneState(memoryState)
}

function writeState(state: MockState): void {
  memoryState = cloneState(state)

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // If storage is full or blocked, the in-memory state still keeps the app usable.
    }
  }
}

function delay(): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, MOCK_LATENCY_MS)
  })
}

function nowIso(): string {
  return new Date().toISOString()
}

function nextId(prefix: 'don' | 'req' | 'del', existingIds: string[]): string {
  let max = 0

  for (const id of existingIds) {
    const match = /_(\d+)$/.exec(id)
    if (match) {
      const value = Number(match[1])
      if (Number.isFinite(value) && value > max) {
        max = value
      }
    }
  }

  return `${prefix}_${String(max + 1).padStart(3, '0')}`
}

function requireText(value: unknown, fieldLabel: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${fieldLabel} is required.`)
  }

  return value.trim()
}

function optionalText(value: unknown, fieldLabel: string): string {
  if (value === undefined || value === null) {
    return ''
  }

  if (typeof value !== 'string') {
    throw new ApiError(400, 'VALIDATION_ERROR', `${fieldLabel} must be a string.`)
  }

  return value.trim()
}

function requirePositiveInteger(value: unknown, fieldLabel: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${fieldLabel} must be a whole number greater than 0.`)
  }

  return value
}

function requireItemType(value: unknown): ItemType {
  if (typeof value !== 'string' || !ITEM_TYPES.includes(value as ItemType)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'itemType must be one of the supported item types.')
  }

  return value as ItemType
}

function requireUrgency(value: unknown): Urgency {
  if (typeof value !== 'string' || !URGENCIES.includes(value as Urgency)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'urgency must be critical, high, or normal.')
  }

  return value as Urgency
}

function sortRequestsByUrgency(requests: ShelterRequest[]): ShelterRequest[] {
  return [...requests].sort((a, b) => {
    const urgencyDifference = URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency]
    if (urgencyDifference !== 0) {
      return urgencyDifference
    }

    return Date.parse(a.createdAt) - Date.parse(b.createdAt)
  })
}

function scoreMatch(donation: Donation, request: ShelterRequest): number {
  const urgencyScore = request.urgency === 'critical' ? 50 : request.urgency === 'high' ? 35 : 20
  const locationScore = donation.location === request.location ? 25 : 0
  const coverage = donation.quantity / request.quantityNeeded
  const quantityScore = coverage >= 1 ? 20 : coverage >= 0.75 ? 10 : 5

  return Math.min(100, urgencyScore + locationScore + quantityScore)
}

export async function getDonations(): Promise<DonationsResponse> {
  await delay()
  const state = readState()
  return { donations: state.donations.map((donation) => ({ ...donation })) }
}

export async function createDonation(input: DonationInput): Promise<Donation> {
  await delay()
  const state = readState()

  const donation: Donation = {
    donationId: nextId(
      'don',
      state.donations.map((existing) => existing.donationId),
    ),
    donorName: requireText(input.donorName, 'Donor name'),
    itemType: requireItemType(input.itemType),
    quantity: requirePositiveInteger(input.quantity, 'Quantity'),
    location: requireText(input.location, 'Location'),
    imageUrl: optionalText(input.imageUrl, 'Image URL'),
    status: 'Available',
    createdAt: nowIso(),
  }

  state.donations.unshift(donation)
  writeState(state)
  return { ...donation }
}

export async function getRequests(): Promise<RequestsResponse> {
  await delay()
  const state = readState()
  return {
    requests: sortRequestsByUrgency(state.requests).map((request) => ({ ...request })),
  }
}

export async function createRequest(input: ShelterRequestInput): Promise<ShelterRequest> {
  await delay()
  const state = readState()

  const request: ShelterRequest = {
    requestId: nextId(
      'req',
      state.requests.map((existing) => existing.requestId),
    ),
    shelterName: requireText(input.shelterName, 'Shelter name'),
    itemType: requireItemType(input.itemType),
    quantityNeeded: requirePositiveInteger(input.quantityNeeded, 'Quantity needed'),
    urgency: requireUrgency(input.urgency),
    location: requireText(input.location, 'Location'),
    status: 'Open',
    createdAt: nowIso(),
  }

  state.requests.unshift(request)
  writeState(state)
  return { ...request }
}

export async function runMatching(): Promise<MatchResponse> {
  await delay()
  const state = readState()

  const usedDonationIds = new Set(state.deliveries.map((delivery) => delivery.donationId))
  const usedRequestIds = new Set(state.deliveries.map((delivery) => delivery.requestId))
  const candidateDonations = state.donations.filter(
    (donation) => donation.status === 'Available' && !usedDonationIds.has(donation.donationId),
  )
  const candidateRequests = state.requests.filter(
    (request) => request.status === 'Open' && !usedRequestIds.has(request.requestId),
  )

  const existingDeliveryIds = state.deliveries.map((delivery) => delivery.deliveryId)
  const createdDeliveries: Delivery[] = []

  for (const request of sortRequestsByUrgency(candidateRequests)) {
    const candidates = candidateDonations.filter(
      (donation) =>
        !usedDonationIds.has(donation.donationId) && donation.itemType === request.itemType,
    )

    if (candidates.length === 0) {
      continue
    }

    let bestDonation = candidates[0]
    let bestScore = scoreMatch(bestDonation, request)

    for (const donation of candidates.slice(1)) {
      const score = scoreMatch(donation, request)
      if (score > bestScore) {
        bestDonation = donation
        bestScore = score
      }
    }

    const delivery: Delivery = {
      deliveryId: nextId('del', existingDeliveryIds),
      donationId: bestDonation.donationId,
      requestId: request.requestId,
      itemType: request.itemType,
      quantity: Math.min(bestDonation.quantity, request.quantityNeeded),
      pickupLocation: bestDonation.location,
      dropoffLocation: request.location,
      shelterName: request.shelterName,
      donorName: bestDonation.donorName,
      urgency: request.urgency,
      matchScore: bestScore,
      status: 'Pending',
      claimedBy: null,
      createdAt: nowIso(),
    }

    createdDeliveries.push(delivery)
    existingDeliveryIds.push(delivery.deliveryId)
    usedDonationIds.add(bestDonation.donationId)
    usedRequestIds.add(request.requestId)
  }

  if (createdDeliveries.length > 0) {
    state.deliveries.unshift(...createdDeliveries)
    writeState(state)
  }

  return {
    matchedCount: createdDeliveries.length,
    createdDeliveries: createdDeliveries.map((delivery) => ({ ...delivery })),
  }
}

export async function getDeliveries(status?: DeliveryStatus): Promise<DeliveriesResponse> {
  await delay()
  const state = readState()
  const deliveries = status
    ? state.deliveries.filter((delivery) => delivery.status === status)
    : state.deliveries

  return { deliveries: deliveries.map((delivery) => ({ ...delivery })) }
}

export async function claimDelivery(
  deliveryId: string,
  input: ClaimDeliveryInput,
): Promise<ClaimDeliveryResponse> {
  await delay()
  const state = readState()
  const delivery = state.deliveries.find((item) => item.deliveryId === deliveryId)

  if (!delivery) {
    throw new ApiError(404, 'DELIVERY_NOT_FOUND', 'This delivery could not be found.')
  }

  if (delivery.status !== 'Pending') {
    throw new ApiError(
      409,
      'ALREADY_CLAIMED',
      'This delivery has already been claimed by another volunteer.',
    )
  }

  const volunteerName = requireText(input.volunteerName, 'Volunteer name')
  const claimedAt = nowIso()

  delivery.status = 'Claimed'
  delivery.claimedBy = volunteerName
  writeState(state)

  return {
    deliveryId: delivery.deliveryId,
    status: 'Claimed',
    claimedBy: volunteerName,
    claimedAt,
  }
}

export async function updateDeliveryStatus(
  deliveryId: string,
  input: UpdateDeliveryStatusInput,
): Promise<UpdateDeliveryStatusResponse> {
  await delay()
  const state = readState()
  const delivery = state.deliveries.find((item) => item.deliveryId === deliveryId)

  if (!delivery) {
    throw new ApiError(404, 'DELIVERY_NOT_FOUND', 'This delivery could not be found.')
  }

  if (input.status !== 'Delivered') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'status must be "Delivered".')
  }

  if (delivery.status === 'Delivered') {
    throw new ApiError(409, 'ALREADY_DELIVERED', 'This delivery has already been delivered.')
  }

  if (delivery.status !== 'Claimed') {
    throw new ApiError(
      409,
      'INVALID_STATUS',
      'Only a claimed delivery can be marked as delivered.',
    )
  }

  delivery.status = 'Delivered'
  writeState(state)

  return {
    deliveryId: delivery.deliveryId,
    status: 'Delivered',
    updatedAt: nowIso(),
  }
}

export async function resetMockData(): Promise<void> {
  await delay()

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore storage restrictions; in-memory state is still reset below.
    }
  }

  writeState(createSeedState())
}
