"""HTTP helpers: JSON responses and errors that always carry CORS headers."""

import base64
import json
from decimal import Decimal


CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
}


class HttpError(Exception):
    """An expected API error mapped to the standard {error, message} body."""

    def __init__(self, status_code, error, message):
        super().__init__(message)
        self.status_code = status_code
        self.error = error
        self.message = message


def _json_default(value):
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    raise TypeError(f"Object of type {type(value).__name__} is not JSON serializable")


def response(status_code, body):
    headers = dict(CORS_HEADERS)
    headers["Content-Type"] = "application/json"
    return {
        "statusCode": status_code,
        "headers": headers,
        "body": json.dumps(body, default=_json_default),
    }


def error_response(status_code, error, message):
    return response(status_code, {"error": error, "message": message})


def parse_json_body(event):
    """Parse the API Gateway proxy body into a dict."""
    raw = event.get("body")
    if raw is None or raw == "":
        return {}
    if event.get("isBase64Encoded"):
        try:
            raw = base64.b64decode(raw).decode("utf-8")
        except Exception:
            raise HttpError(400, "INVALID_JSON", "Request body is not valid base64-encoded JSON.")
    try:
        data = json.loads(raw)
    except (ValueError, TypeError):
        raise HttpError(400, "INVALID_JSON", "Request body must be valid JSON.")
    if not isinstance(data, dict):
        raise HttpError(400, "INVALID_JSON", "Request body must be a JSON object.")
    return data
