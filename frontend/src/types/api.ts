export type ItemType = 'blankets' | 'jackets' | 'sweaters' | 'socks' | 'other'

export type Urgency = 'critical' | 'high' | 'normal'

export type DonationStatus = 'Available'

export type RequestStatus = 'Open'

export type DeliveryStatus = 'Pending' | 'Claimed' | 'Delivered'

export interface Donation {
  donationId: string
  donorName: string
  itemType: ItemType
  quantity: number
  location: string
  imageUrl: string
  status: DonationStatus
  createdAt: string
}

export interface DonationInput {
  donorName: string
  itemType: ItemType
  quantity: number
  location: string
  imageUrl: string
}

export interface DonationsResponse {
  donations: Donation[]
}

export interface ShelterRequest {
  requestId: string
  shelterName: string
  itemType: ItemType
  quantityNeeded: number
  urgency: Urgency
  location: string
  status: RequestStatus
  createdAt: string
}

export interface ShelterRequestInput {
  shelterName: string
  itemType: ItemType
  quantityNeeded: number
  urgency: Urgency
  location: string
}

export interface RequestsResponse {
  requests: ShelterRequest[]
}

export interface Delivery {
  deliveryId: string
  donationId: string
  requestId: string
  itemType: ItemType
  quantity: number
  pickupLocation: string
  dropoffLocation: string
  shelterName: string
  donorName: string
  urgency: Urgency
  matchScore: number
  status: DeliveryStatus
  claimedBy: string | null
  createdAt: string
}

export interface MatchResponse {
  matchedCount: number
  createdDeliveries: Delivery[]
}

export interface DeliveriesResponse {
  deliveries: Delivery[]
}

export interface ClaimDeliveryInput {
  volunteerName: string
}

export interface ClaimDeliveryResponse {
  deliveryId: string
  status: 'Claimed'
  claimedBy: string
  claimedAt: string
}

export interface UpdateDeliveryStatusInput {
  status: 'Delivered'
}

export interface UpdateDeliveryStatusResponse {
  deliveryId: string
  status: 'Delivered'
  updatedAt: string
}

export interface ApiErrorResponse {
  error: string
  message: string
}
