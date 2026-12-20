import type {
  ApiErrorResponse,
  ClaimDeliveryInput,
  ClaimDeliveryResponse,
  DeliveriesResponse,
  Donation,
  DonationInput,
  DonationsResponse,
  MatchResponse,
  RequestsResponse,
  ShelterRequest,
  ShelterRequestInput,
  UpdateDeliveryStatusResponse,
} from '../types/api'
import { ApiError } from './errors'
import * as mockBackend from './mockBackend'

export type ApiMode = 'mock' | 'live'

const baseUrl = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

/** Blank VITE_API_URL uses the in-browser mock API; anything else uses the live AWS API. */
export const apiMode: ApiMode = baseUrl.length > 0 ? 'live' : 'mock'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

async function liveRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
      },
    })
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Could not reach the API. Check your connection and VITE_API_URL.',
    )
  }

  const rawBody = await response.text()
  let payload: unknown = null

  if (rawBody.length > 0) {
    try {
      payload = JSON.parse(rawBody)
    } catch {
      if (response.ok) {
        throw new ApiError(
          response.status,
          'INVALID_RESPONSE',
          'The API returned a response that was not valid JSON.',
        )
      }
    }
  }

  if (!response.ok) {
    const errorBody: Partial<ApiErrorResponse> = isRecord(payload) ? payload : {}
    const code = typeof errorBody.error === 'string' ? errorBody.error : 'REQUEST_FAILED'
    const message =
      typeof errorBody.message === 'string'
        ? errorBody.message
        : `The API returned status ${response.status}.`

    throw new ApiError(response.status, code, message)
  }

  return payload as T
}

export function getDonations(): Promise<DonationsResponse> {
  return apiMode === 'mock'
    ? mockBackend.getDonations()
    : liveRequest<DonationsResponse>('/donations')
}

export function createDonation(input: DonationInput): Promise<Donation> {
  return apiMode === 'mock'
    ? mockBackend.createDonation(input)
    : liveRequest<Donation>('/donations', {
        method: 'POST',
        body: JSON.stringify(input),
      })
}

export function getRequests(): Promise<RequestsResponse> {
  return apiMode === 'mock'
    ? mockBackend.getRequests()
    : liveRequest<RequestsResponse>('/requests')
}

export function createRequest(input: ShelterRequestInput): Promise<ShelterRequest> {
  return apiMode === 'mock'
    ? mockBackend.createRequest(input)
    : liveRequest<ShelterRequest>('/requests', {
        method: 'POST',
        body: JSON.stringify(input),
      })
}

export function runMatching(): Promise<MatchResponse> {
  return apiMode === 'mock'
    ? mockBackend.runMatching()
    : liveRequest<MatchResponse>('/match', {
        method: 'POST',
        body: JSON.stringify({}),
      })
}

export function getDeliveries(): Promise<DeliveriesResponse> {
  return apiMode === 'mock'
    ? mockBackend.getDeliveries()
    : liveRequest<DeliveriesResponse>('/deliveries')
}

export function claimDelivery(
  deliveryId: string,
  input: ClaimDeliveryInput,
): Promise<ClaimDeliveryResponse> {
  const path = `/deliveries/${encodeURIComponent(deliveryId)}/claim`

  return apiMode === 'mock'
    ? mockBackend.claimDelivery(deliveryId, input)
    : liveRequest<ClaimDeliveryResponse>(path, {
        method: 'POST',
        body: JSON.stringify(input),
      })
}

export function markDelivered(deliveryId: string): Promise<UpdateDeliveryStatusResponse> {
  const path = `/deliveries/${encodeURIComponent(deliveryId)}/status`

  return apiMode === 'mock'
    ? mockBackend.updateDeliveryStatus(deliveryId, { status: 'Delivered' })
    : liveRequest<UpdateDeliveryStatusResponse>(path, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Delivered' }),
      })
}

export async function resetDemoData(): Promise<void> {
  if (apiMode === 'mock') {
    await mockBackend.resetMockData()
  }
}
