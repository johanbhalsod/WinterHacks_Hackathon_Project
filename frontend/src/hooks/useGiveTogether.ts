import { useCallback, useEffect, useState } from 'react'
import * as api from '../api/client'
import { getErrorMessage, isApiError } from '../api/errors'
import type {
  ClaimDeliveryResponse,
  Delivery,
  Donation,
  DonationInput,
  MatchResponse,
  ShelterRequest,
  ShelterRequestInput,
  UpdateDeliveryStatusResponse,
} from '../types/api'

export interface UseGiveTogetherResult {
  donations: Donation[]
  requests: ShelterRequest[]
  deliveries: Delivery[]
  initialLoading: boolean
  refreshing: boolean
  loadError: string | null
  refreshAll: () => Promise<void>
  refreshDeliveries: () => Promise<void>
  resetDemoData: () => Promise<void>
  addDonation: (input: DonationInput) => Promise<Donation>
  addRequest: (input: ShelterRequestInput) => Promise<ShelterRequest>
  runMatching: () => Promise<MatchResponse>
  claimDelivery: (deliveryId: string, volunteerName: string) => Promise<ClaimDeliveryResponse>
  markDelivered: (deliveryId: string) => Promise<UpdateDeliveryStatusResponse>
}

export function useGiveTogether(): UseGiveTogetherResult {
  const [donations, setDonations] = useState<Donation[]>([])
  const [requests, setRequests] = useState<ShelterRequest[]>([])
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [initialLoading, setInitialLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadInitialData() {
      try {
        const [donationsResponse, requestsResponse, deliveriesResponse] = await Promise.all([
          api.getDonations(),
          api.getRequests(),
          api.getDeliveries(),
        ])

        if (cancelled) return

        setDonations(donationsResponse.donations)
        setRequests(requestsResponse.requests)
        setDeliveries(deliveriesResponse.deliveries)
        setLoadError(null)
      } catch (error) {
        if (!cancelled) {
          setLoadError(getErrorMessage(error, 'Could not load data from the API.'))
        }
      } finally {
        if (!cancelled) {
          setInitialLoading(false)
        }
      }
    }

    void loadInitialData()

    return () => {
      cancelled = true
    }
  }, [])

  const refreshAll = useCallback(async () => {
    setRefreshing(true)
    try {
      const [donationsResponse, requestsResponse, deliveriesResponse] = await Promise.all([
        api.getDonations(),
        api.getRequests(),
        api.getDeliveries(),
      ])

      setDonations(donationsResponse.donations)
      setRequests(requestsResponse.requests)
      setDeliveries(deliveriesResponse.deliveries)
      setLoadError(null)
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Could not refresh data from the API.'))
      throw error
    } finally {
      setRefreshing(false)
    }
  }, [])

  const resetDemoData = useCallback(async () => {
    setRefreshing(true)
    try {
      await api.resetDemoData()
      const [donationsResponse, requestsResponse, deliveriesResponse] = await Promise.all([
        api.getDonations(),
        api.getRequests(),
        api.getDeliveries(),
      ])

      setDonations(donationsResponse.donations)
      setRequests(requestsResponse.requests)
      setDeliveries(deliveriesResponse.deliveries)
      setLoadError(null)
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Could not reset demo data.'))
      throw error
    } finally {
      setRefreshing(false)
    }
  }, [])

  const refreshDeliveries = useCallback(async () => {
    const response = await api.getDeliveries()
    setDeliveries(response.deliveries)
  }, [])

  const addDonation = useCallback(async (input: DonationInput) => {
    const created = await api.createDonation(input)
    setDonations((current) => [
      created,
      ...current.filter((donation) => donation.donationId !== created.donationId),
    ])
    return created
  }, [])

  const addRequest = useCallback(async (input: ShelterRequestInput) => {
    const created = await api.createRequest(input)
    setRequests((current) => [
      created,
      ...current.filter((request) => request.requestId !== created.requestId),
    ])
    return created
  }, [])

  const runMatching = useCallback(async () => {
    const result = await api.runMatching()

    if (result.createdDeliveries.length > 0) {
      setDeliveries((current) => {
        const existingIds = new Set(current.map((delivery) => delivery.deliveryId))
        const newDeliveries = result.createdDeliveries.filter(
          (delivery) => !existingIds.has(delivery.deliveryId),
        )
        return [...newDeliveries, ...current]
      })
    }

    return result
  }, [])

  const claimDelivery = useCallback(
    async (deliveryId: string, volunteerName: string) => {
      try {
        const result = await api.claimDelivery(deliveryId, { volunteerName })

        setDeliveries((current) =>
          current.map((delivery) =>
            delivery.deliveryId === result.deliveryId
              ? { ...delivery, status: 'Claimed', claimedBy: result.claimedBy }
              : delivery,
          ),
        )

        return result
      } catch (error) {
        if (isApiError(error) && error.status === 409) {
          // Sync the board with the server/mock state before surfacing the conflict.
          await refreshDeliveries().catch(() => undefined)
        }
        throw error
      }
    },
    [refreshDeliveries],
  )

  const markDelivered = useCallback(
    async (deliveryId: string) => {
      try {
        const result = await api.markDelivered(deliveryId)

        setDeliveries((current) =>
          current.map((delivery) =>
            delivery.deliveryId === result.deliveryId
              ? { ...delivery, status: 'Delivered' }
              : delivery,
          ),
        )

        return result
      } catch (error) {
        if (isApiError(error) && error.status === 409) {
          await refreshDeliveries().catch(() => undefined)
        }
        throw error
      }
    },
    [refreshDeliveries],
  )

  return {
    donations,
    requests,
    deliveries,
    initialLoading,
    refreshing,
    loadError,
    refreshAll,
    refreshDeliveries,
    resetDemoData,
    addDonation,
    addRequest,
    runMatching,
    claimDelivery,
    markDelivered,
  }
}
