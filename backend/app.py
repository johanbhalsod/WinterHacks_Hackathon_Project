"""AWS Lambda entry point for the GiveTogether (Blanket Run) API.

Routes match shared/api-contract.md exactly:
  POST   /donations
  GET    /donations
  POST   /requests
  GET    /requests
  POST   /match
  GET    /deliveries
  POST   /deliveries/{deliveryId}/claim
  PATCH  /deliveries/{deliveryId}/status
"""

import traceback

from common.http import CORS_HEADERS, HttpError, error_response, response
from handlers import deliveries, donations, match, requests


ROUTES = {
    ("POST", "/donations"): donations.create_donation,
    ("GET", "/donations"): donations.list_donations,
    ("POST", "/requests"): requests.create_request,
    ("GET", "/requests"): requests.list_requests,
    ("POST", "/match"): match.run_matching,
    ("GET", "/deliveries"): deliveries.list_deliveries,
    ("POST", "/deliveries/{deliveryId}/claim"): deliveries.claim_delivery,
    ("PATCH", "/deliveries/{deliveryId}/status"): deliveries.update_delivery_status,
}


def _preflight_response():
    headers = dict(CORS_HEADERS)
    headers["Content-Type"] = "application/json"
    return {"statusCode": 204, "headers": headers, "body": ""}


def handler(event, context):
    method = (event.get("httpMethod") or "").upper()
    resource = event.get("resource") or event.get("path") or ""

    try:
        if method == "OPTIONS":
            return _preflight_response()

        route = ROUTES.get((method, resource))
        if route is None:
            raise HttpError(404, "NOT_FOUND", "Route not found.")

        return route(event)
    except HttpError as exc:
        return error_response(exc.status_code, exc.error, exc.message)
    except Exception:
        traceback.print_exc()
        return error_response(500, "INTERNAL_ERROR", "An unexpected error occurred.")
