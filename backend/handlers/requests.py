"""Shelter request endpoints: POST /requests, GET /requests."""

from common.http import parse_json_body, response
from common.ids import new_id
from common.time_utils import utc_now
from common.validation import (
    ITEM_TYPES,
    URGENCIES,
    require_enum,
    require_positive_int,
    require_string,
)
from services.db import requests_table, scan_all
from services.matching import URGENCY_RANK


def create_request(event):
    data = parse_json_body(event)

    item = {
        "requestId": new_id("req"),
        "shelterName": require_string(data, "shelterName"),
        "itemType": require_enum(data, "itemType", ITEM_TYPES),
        "quantityNeeded": require_positive_int(data, "quantityNeeded"),
        "urgency": require_enum(data, "urgency", URGENCIES),
        "location": require_string(data, "location"),
        "status": "Open",
        "createdAt": utc_now(),
    }

    requests_table().put_item(Item=item)
    return response(201, item)


def list_requests(event):
    items = scan_all(requests_table())
    items.sort(
        key=lambda r: (
            URGENCY_RANK.get(r.get("urgency"), len(URGENCY_RANK)),
            str(r.get("createdAt", "")),
        )
    )
    return response(200, {"requests": items})
