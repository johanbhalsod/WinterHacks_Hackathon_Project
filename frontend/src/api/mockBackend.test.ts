import { beforeEach, describe, expect, it } from 'vitest'
import { ApiError } from './errors'
import {
  claimDelivery,
  createDonation,
  createRequest,
  getDeliveries,
  getDonations,
  getRequests,
  resetMockData,
  runMatching,
  updateDeliveryStatus,
} from './mockBackend'

describe('mockBackend', () => {
  beforeEach(async () => {
    await resetMockData()
  })

  it('creates and lists donations with validation', async () => {
    const initial = await getDonations()
    expect(initial.donations.length).toBeGreaterThan(0)

    await expect(
      createDonation({
        donorName: '   ',
        itemType: 'blankets',
        quantity: 10,
        location: 'Navrangpura',
        imageUrl: '',
      }),
    ).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' })

    const created = await createDonation({
      donorName: 'Winter Aid Hub',
      itemType: 'blankets',
      quantity: 30,
      location: 'Paldi',
      imageUrl: '',
    })

    expect(created.status).toBe('Available')
    expect(created.donationId).toMatch(/^don_/)

    const updated = await getDonations()
    expect(updated.donations[0].donationId).toBe(created.donationId)
  })

  it('returns shelter requests sorted critical -> high -> normal', async () => {
    const { requests } = await getRequests()
    const ranks = requests.map((item) =>
      item.urgency === 'critical' ? 0 : item.urgency === 'high' ? 1 : 2,
    )

    for (let i = 1; i < ranks.length; i += 1) {
      expect(ranks[i]).toBeGreaterThanOrEqual(ranks[i - 1])
    }

    const created = await createRequest({
      shelterName: 'Sunrise Shelter',
      itemType: 'jackets',
      quantityNeeded: 15,
      urgency: 'critical',
      location: 'Navrangpura',
    })
    expect(created.status).toBe('Open')
  })

  it('matches available donations with open requests without duplicating pairs', async () => {
    const firstRun = await runMatching()
    expect(firstRun.matchedCount).toBeGreaterThan(0)
    expect(firstRun.createdDeliveries.every((delivery) => delivery.status === 'Pending')).toBe(true)

    const secondRun = await runMatching()
    expect(secondRun.matchedCount).toBe(0)
    expect(secondRun.createdDeliveries).toEqual([])
  })

  it('enforces single-claim concurrency (409 ALREADY_CLAIMED) and Delivered transition', async () => {
    const { deliveries } = await getDeliveries('Pending')
    const target = deliveries[0]
    expect(target).toBeDefined()

    // Cannot mark Pending delivery as Delivered directly.
    await expect(
      updateDeliveryStatus(target.deliveryId, { status: 'Delivered' }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'INVALID_STATUS',
    })

    const claimResult = await claimDelivery(target.deliveryId, { volunteerName: 'Aarav Patel' })
    expect(claimResult.status).toBe('Claimed')
    expect(claimResult.claimedBy).toBe('Aarav Patel')

    // Second volunteer gets 409 Conflict.
    let conflictError: unknown
    try {
      await claimDelivery(target.deliveryId, { volunteerName: 'Priya Nair' })
    } catch (error) {
      conflictError = error
    }

    expect(conflictError).toBeInstanceOf(ApiError)
    expect(conflictError).toMatchObject({
      status: 409,
      code: 'ALREADY_CLAIMED',
    })

    const delivered = await updateDeliveryStatus(target.deliveryId, { status: 'Delivered' })
    expect(delivered.status).toBe('Delivered')

    await expect(
      updateDeliveryStatus(target.deliveryId, { status: 'Delivered' }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'ALREADY_DELIVERED',
    })
  })
})
