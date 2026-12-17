"""Donation endpoints: POST /donations, GET /donations."""

from common.http import parse_json_body, response
from common.ids import new_id
from common.time_utils import utc_now
from common.validation import (
    ITEM_TYPES,
    optional_string,
    require_enum,
    require_positive_int,
    require_string,
)
from services.db import donations_table, scan_all


def create_donation(event):
    data = parse_json_body(event)

    item = {
        "donationId": new_id("don"),
        "donorName": require_string(data, "donorName"),
        "itemType": require_enum(data, "itemType", ITEM_TYPES),
        "quantity": require_positive_int(data, "quantity"),
        "location": require_string(data, "location"),
        "imageUrl": optional_string(data, "imageUrl", default=""),
        "status": "Available",
        "createdAt": utc_now(),
    }

    donations_table().put_item(Item=item)
    return response(201, item)


def list_donations(event):
    items = scan_all(donations_table())
    items.sort(key=lambda d: str(d.get("createdAt", "")), reverse=True)
    return response(200, {"donations": items})
