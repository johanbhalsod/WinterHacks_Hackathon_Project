# GiveTogether (Blanket Run) — Shared API Contract

Both **Backend** (`/backend`, `/infra`) and **Frontend** (`/frontend`) must follow these exact endpoints, HTTP methods, JSON field names, and status codes.

## Base URL & Headers
- **Base URL:** Stored in frontend `.env` as `VITE_API_URL` (e.g. `https://<api-id>.execute-api.ap-south-1.amazonaws.com/prod`).
- **Content-Type:** `application/json`
- **CORS:** Backend must return `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Headers: Content-Type`, and `Access-Control-Allow-Methods: GET,POST,PATCH,OPTIONS` on **every** response (including `400`, `404`, and `409` errors).

---

## 1. Donations

### `POST /donations`
Upload available blankets, jackets, or winter essentials from a donation centre.

**Request Body:**
{
  "donorName": "City Warmth Drive",
  "itemType": "blankets",
  "quantity": 50,
  "location": "Navrangpura",
  "imageUrl": ""
}
- `itemType`: `"blankets"` | `"jackets"` | `"sweaters"` | `"socks"` | `"other"`
- `imageUrl`: Optional string (S3 URL if uploaded, otherwise `""`).

**Response (`201 Created`):**
{
  "donationId": "don_123",
  "donorName": "City Warmth Drive",
  "itemType": "blankets",
  "quantity": 50,
  "location": "Navrangpura",
  "imageUrl": "",
  "status": "Available",
  "createdAt": "2026-12-17T12:00:00Z"
}

### `GET /donations`
Fetch all donations (used on Donation Dashboard & Admin Overview).

**Response (`200 OK`):**
{
  "donations": [
    {
      "donationId": "don_123",
      "donorName": "City Warmth Drive",
      "itemType": "blankets",
      "quantity": 50,
      "location": "Navrangpura",
      "imageUrl": "",
      "status": "Available",
      "createdAt": "2026-12-17T12:00:00Z"
    }
  ]
}

---

## 2. Shelter Requests

### `POST /requests`
Shelter/NGO submits a winter essentials request.

**Request Body:**
{
  "shelterName": "Ashray Night Shelter",
  "itemType": "blankets",
  "quantityNeeded": 40,
  "urgency": "critical",
  "location": "Navrangpura"
}
- `urgency`: `"critical"` | `"high"` | `"normal"`

**Response (`201 Created`):**
{
  "requestId": "req_456",
  "shelterName": "Ashray Night Shelter",
  "itemType": "blankets",
  "quantityNeeded": 40,
  "urgency": "critical",
  "location": "Navrangpura",
  "status": "Open",
  "createdAt": "2026-12-17T12:05:00Z"
}

### `GET /requests`
Fetch all shelter requests, sorted by urgency (`critical` -> `high` -> `normal`).

**Response (`200 OK`):**
{
  "requests": [
    {
      "requestId": "req_456",
      "shelterName": "Ashray Night Shelter",
      "itemType": "blankets",
      "quantityNeeded": 40,
      "urgency": "critical",
      "location": "Navrangpura",
      "status": "Open",
      "createdAt": "2026-12-17T12:05:00Z"
    }
  ]
}

---

## 3. Smart Matching

### `POST /match`
Runs the smart-matching engine on `Available` donations and `Open` requests, scoring by urgency, location match, and quantity fit. Creates `Pending` deliveries.

**Request Body:** `{}` (empty object)

**Response (`200 OK`):**
{
  "matchedCount": 1,
  "createdDeliveries": [
    {
      "deliveryId": "del_789",
      "donationId": "don_123",
      "requestId": "req_456",
      "itemType": "blankets",
      "quantity": 40,
      "pickupLocation": "Navrangpura",
      "dropoffLocation": "Navrangpura",
      "shelterName": "Ashray Night Shelter",
      "donorName": "City Warmth Drive",
      "urgency": "critical",
      "matchScore": 95,
      "status": "Pending",
      "claimedBy": null,
      "createdAt": "2026-12-17T12:10:00Z"
    }
  ]
}

---

## 4. Volunteer Deliveries

### `GET /deliveries`
Fetch all delivery tasks (optional query param: `?status=Pending|Claimed|Delivered`).

**Response (`200 OK`):**
{
  "deliveries": [
    {
      "deliveryId": "del_789",
      "donationId": "don_123",
      "requestId": "req_456",
      "itemType": "blankets",
      "quantity": 40,
      "pickupLocation": "Navrangpura",
      "dropoffLocation": "Navrangpura",
      "shelterName": "Ashray Night Shelter",
      "donorName": "City Warmth Drive",
      "urgency": "critical",
      "matchScore": 95,
      "status": "Pending",
      "claimedBy": null,
      "createdAt": "2026-12-17T12:10:00Z"
    }
  ]
}

### `POST /deliveries/{deliveryId}/claim`
Volunteer claims a `Pending` delivery. **Uses DynamoDB conditional update** so two volunteers cannot claim the same delivery simultaneously.

**Request Body:**
{
  "volunteerName": "Aarav Patel"
}

**Response (`200 OK` — Success):**
{
  "deliveryId": "del_789",
  "status": "Claimed",
  "claimedBy": "Aarav Patel",
  "claimedAt": "2026-12-17T12:15:00Z"
}

**Response (`409 Conflict` — Double-Claim Prevented):**
{
  "error": "ALREADY_CLAIMED",
  "message": "This delivery has already been claimed by another volunteer."
}

### `PATCH /deliveries/{deliveryId}/status`
Updates delivery progress (`Claimed` -> `Delivered`).

**Request Body:**
{
  "status": "Delivered"
}

**Response (`200 OK`):**
{
  "deliveryId": "del_789",
  "status": "Delivered",
  "updatedAt": "2026-12-17T13:00:00Z"
}

---

## Standard Error Format
All `400`, `404`, `409`, and `500` responses return:
{
  "error": "ERROR_CODE",
  "message": "Human-readable explanation."
}
