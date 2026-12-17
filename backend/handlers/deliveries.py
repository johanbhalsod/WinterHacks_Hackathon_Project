"""Volunteer delivery endpoints.

GET  /deliveries
POST /deliveries/{deliveryId}/claim
PATCH /deliveries/{deliveryId}/status
"""

from botocore.exceptions import ClientError

from common.http import HttpError, parse_json_body, response
from common.time_utils import utc_now
from common.validation import DELIVERY_STATUSES, require_string
from services.db import deliveries_table, scan_all

ALREADY_CLAIMED_MESSAGE = "This delivery has already been claimed by another volunteer."


def _delivery_id_from(event):
    path_params = event.get("pathParameters") or {}
    delivery_id = path_params.get("deliveryId")
    if not delivery_id or not str(delivery_id).strip():
        raise HttpError(400, "VALIDATION_ERROR", "'deliveryId' path parameter is required.")
    return str(delivery_id).strip()


def list_deliveries(event):
    query = event.get("queryStringParameters") or {}
    status_filter = query.get("status")

    if status_filter is not None and status_filter != "":
        if status_filter not in DELIVERY_STATUSES:
            allowed_text = ", ".join(DELIVERY_STATUSES)
            raise HttpError(
                400,
                "VALIDATION_ERROR",
                f"'status' must be one of: {allowed_text}.",
            )
    else:
        status_filter = None

    items = scan_all(deliveries_table())
    if status_filter is not None:
        items = [d for d in items if d.get("status") == status_filter]
    items.sort(key=lambda d: str(d.get("createdAt", "")), reverse=True)
    return response(200, {"deliveries": items})


def claim_delivery(event):
    delivery_id = _delivery_id_from(event)
    data = parse_json_body(event)
    volunteer_name = require_string(data, "volunteerName")
    claimed_at = utc_now()

    table = deliveries_table()
    try:
        result = table.update_item(
            Key={"deliveryId": delivery_id},
            UpdateExpression="SET #status = :claimed, claimedBy = :volunteer, claimedAt = :claimedAt",
            ConditionExpression="attribute_exists(deliveryId) AND #status = :pending",
            ExpressionAttributeNames={"#status": "status"},
            ExpressionAttributeValues={
                ":pending": "Pending",
                ":claimed": "Claimed",
                ":volunteer": volunteer_name,
                ":claimedAt": claimed_at,
            },
            ReturnValues="ALL_NEW",
        )
    except ClientError as exc:
        error_code = exc.response.get("Error", {}).get("Code", "")
        if error_code != "ConditionalCheckFailedException":
            raise
        # Conditional update failed: either the delivery does not exist or it
        # is no longer Pending (already claimed / delivered).
        existing = table.get_item(Key={"deliveryId": delivery_id}).get("Item")
        if existing is None:
            raise HttpError(404, "NOT_FOUND", "Delivery not found.")
        raise HttpError(409, "ALREADY_CLAIMED", ALREADY_CLAIMED_MESSAGE)

    attributes = result.get("Attributes", {})
    return response(
        200,
        {
            "deliveryId": delivery_id,
            "status": "Claimed",
            "claimedBy": attributes.get("claimedBy", volunteer_name),
            "claimedAt": attributes.get("claimedAt", claimed_at),
        },
    )


def update_delivery_status(event):
    delivery_id = _delivery_id_from(event)
    data = parse_json_body(event)

    new_status = data.get("status")
    if new_status != "Delivered":
        raise HttpError(
            400,
            "VALIDATION_ERROR",
            "'status' must be 'Delivered'.",
        )

    updated_at = utc_now()
    table = deliveries_table()

    try:
        table.update_item(
            Key={"deliveryId": delivery_id},
            UpdateExpression="SET #status = :delivered, updatedAt = :updatedAt",
            ConditionExpression="attribute_exists(deliveryId) AND #status = :claimed",
            ExpressionAttributeNames={"#status": "status"},
            ExpressionAttributeValues={
                ":claimed": "Claimed",
                ":delivered": "Delivered",
                ":updatedAt": updated_at,
            },
        )
    except ClientError as exc:
        error_code = exc.response.get("Error", {}).get("Code", "")
        if error_code != "ConditionalCheckFailedException":
            raise
        existing = table.get_item(Key={"deliveryId": delivery_id}).get("Item")
        if existing is None:
            raise HttpError(404, "NOT_FOUND", "Delivery not found.")
        raise HttpError(
            409,
            "INVALID_STATE",
            "Only claimed deliveries can be marked as Delivered.",
        )

    return response(
        200,
        {
            "deliveryId": delivery_id,
            "status": "Delivered",
            "updatedAt": updated_at,
        },
    )
