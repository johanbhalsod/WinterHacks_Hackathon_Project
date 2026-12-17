# GiveTogether — Frontend

The React (Vite + TypeScript) frontend for **GiveTogether / Winter Blanket Run**, built for Winter Hacks (AWS).

It has four responsive tabs:

1. **Donation Centre** — add donations and view available winter stock.
2. **Shelter Requests** — raise shelter requests and see them sorted by urgency (`critical → high → normal`).
3. **Volunteer Deliveries** — move tasks through **Pending → Claimed → Delivered**, with a clear alert when a claim returns **409 Conflict**.
4. **Admin Overview** — summary stats, delivery pipeline, urgent requests, recent donations, and smart matching.

The app follows [`../shared/api-contract.md`](../shared/api-contract.md) exactly for endpoints, request bodies, response fields, and error shapes.

## Run locally

Requires Node.js 18+ (Node 22 recommended).

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

Other scripts:

```bash
npm run typecheck   # TypeScript checks
npm run build       # typecheck + production build
npm run preview     # preview the production build
```

## API mode: mock vs live AWS API

Copy the example environment file if you want a local `.env`:

```bash
cp .env.example .env
```

PowerShell equivalent:

```powershell
Copy-Item .env.example .env
```

`frontend/.env.example`:

```env
VITE_API_URL=
```

- **Blank / unset `VITE_API_URL`** → the app uses the in-browser mock API with demo data. No backend is required.
- **Set `VITE_API_URL`** to the deployed AWS API base URL → all requests go to the live API. Example:

```env
VITE_API_URL=https://<api-id>.execute-api.ap-south-1.amazonaws.com/prod
```

The header shows **Demo data** or **Live API** so it is obvious which mode is active. `.env` is gitignored; use `.env.example` for placeholder variable names only. Never put secrets in Vite environment variables.

## API calls used

| Action | Method and path |
| --- | --- |
| List donations | `GET /donations` |
| Add a donation | `POST /donations` |
| List shelter requests | `GET /requests` |
| Raise a shelter request | `POST /requests` |
| Run smart matching | `POST /match` with `{}` |
| List deliveries | `GET /deliveries` |
| Claim a pending delivery | `POST /deliveries/{deliveryId}/claim` with `{ "volunteerName": "..." }` |
| Mark a claimed delivery delivered | `PATCH /deliveries/{deliveryId}/status` with `{ "status": "Delivered" }` |

All request bodies, response fields, and error bodies (`{ "error", "message" }`) match `shared/api-contract.md`. Item types, urgency values, and status strings are unchanged.

## Mock API details

- Seed records live in `src/data/mockData.ts` and use only contract fields.
- Mock endpoints live in `src/api/mockBackend.ts`; `src/api/client.ts` switches between mock and live modes.
- Mock state is stored in `localStorage` under `givetogether.mock.v1`, so new donations, requests, matches, and delivery updates survive a page refresh.

Reset the demo data in the browser console:

```js
localStorage.removeItem('givetogether.mock.v1')
location.reload()
```

### Smart matching in mock mode

`POST /match` scores available donations against open requests by urgency, location match, and quantity fit, then creates `Pending` deliveries. The mock:

- skips donation/request pairs that already appear in a delivery to avoid duplicate matches;
- leaves the public donation/request status fields as `Available` / `Open`, because the contract does **not** define post-match statuses or partial-quantity accounting;
- returns `matchedCount` and `createdDeliveries` exactly as specified.

If the backend team defines post-match status changes, update `src/api/mockBackend.ts` to mirror them.

### Testing the 409 Conflict alert

The mock enforces single claims like DynamoDB's conditional update:

1. Open the app in **two browser tabs** (both start from the same mock state).
2. In both tabs, go to **Volunteer Deliveries** and enter a volunteer name.
3. Claim the same pending delivery in Tab A.
4. In stale Tab B, click **Claim delivery** on that delivery.

Tab B receives:

```json
{
  "error": "ALREADY_CLAIMED",
  "message": "This delivery has already been claimed by another volunteer."
}
```

The UI shows a prominent red **Delivery already claimed** alert with a **409 Conflict** chip, the error code, and the API message, and refreshes the board to show the latest owner (Tab A's volunteer).

Live mode handles any `409` response from the claim endpoint the same way.

## Useful deep links

Tabs can be opened directly with a hash:

- `/#donations`
- `/#requests`
- `/#deliveries`
- `/#admin`

## Folder overview

```text
frontend/
├─ .env.example
├─ public/                  # favicon, robots.txt
├─ src/
│  ├─ api/                  # typed client, ApiError, mock backend
│  ├─ components/           # icons, tabs, alerts, badges, cards, empty states
│  ├─ data/mockData.ts      # contract-shaped seed records
│  ├─ features/             # donations, requests, deliveries, admin tabs
│  ├─ hooks/useGiveTogether.ts
│  ├─ lib/format.ts         # labels, sorting, date/URL helpers
│  ├─ types/api.ts          # contract types
│  ├─ App.tsx
│  ├─ main.tsx
│  └─ styles.css
├─ index.html
├─ package.json
├─ tsconfig.json
├─ tsconfig.node.json
└─ vite.config.ts
```

## UX notes

- Mobile-first responsive layout; tab bar becomes a 2×2 grid on smaller screens and the delivery board stacks vertically.
- Loading, empty, success, validation, and error states are included.
- Tabs support arrow-key/Home/End navigation; forms have labels, inline validation, and focus-visible styles.
- A prominent **409 Conflict** alert is announced with `role="alert"` / `aria-live="assertive"`.
- The volunteer name is saved locally in `givetogether.volunteer-name.v1` for convenience and only sent in claim request bodies.
