# GiveTogether — Backend & Infrastructure Deployment

AWS SAM stack: API Gateway (REST, stage `prod`) + one Python 3.12 Lambda + three DynamoDB tables (`Donations`, `Requests`, `Deliveries`).

## Prerequisites
- AWS SAM CLI and AWS CLI installed and configured (`aws configure`, region `ap-south-1`)
- Never store AWS keys in this repo; credentials come from your local AWS profile/environment.

## Deploy

Run from the repository root:

```bash
sam build -t infra/template.yaml
sam deploy -t infra/template.yaml --config-file infra/samconfig.toml
```

After deploy, copy the `ApiUrl` output, e.g.:

```
https://<api-id>.execute-api.ap-south-1.amazonaws.com/prod
```

Person 2 sets this as `VITE_API_URL` in `frontend/.env` (not committed).

## Endpoints (see `/shared/api-contract.md`)

| Method | Path |
| --- | --- |
| POST | `/donations` |
| GET | `/donations` |
| POST | `/requests` |
| GET | `/requests` |
| POST | `/match` |
| GET | `/deliveries` (`?status=Pending\|Claimed\|Delivered`) |
| POST | `/deliveries/{deliveryId}/claim` |
| PATCH | `/deliveries/{deliveryId}/status` |

## Notes

- **CORS:** every Lambda response includes `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Headers: Content-Type`, `Access-Control-Allow-Methods: GET,POST,PATCH,OPTIONS`; API Gateway `DEFAULT_4XX`/`DEFAULT_5XX` gateway responses also carry these headers.
- **Concurrency:** `POST /deliveries/{deliveryId}/claim` uses a DynamoDB conditional update (`attribute_exists(deliveryId) AND #status = :pending`) and returns `409 ALREADY_CLAIMED` when the delivery is no longer pending.
- **Status flow after matching:** fully covered donations become `Matched`, partially used donations stay `Available` with reduced `quantity`; fully covered requests become `Matched`, partially covered requests stay `Open` with reduced `quantityNeeded`.
- **Local unit tests (no AWS needed):**

```bash
python -m unittest discover -s backend/tests -t backend
```
