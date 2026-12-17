"""Smart matching endpoint: POST /match."""

from common.http import response
from common.ids import new_id
from common.time_utils import utc_now
from services.db import (
    deliveries_table,
    donations_table,
    requests_table,
    scan_all,
)
from services.matching import plan_matches


def run_matching(event):
    donations = scan_all(donations_table())
    requests = scan_all(requests_table())

    allocations, donation_updates, request_updates = plan_matches(donations, requests)

    donations_by_id = {d["donationId"]: d for d in donations}
    requests_by_id = {r["requestId"]: r for r in requests}

    now = utc_now()
    created_deliveries = []

    for allocation in allocations:
        delivery = {
            "deliveryId": new_id("del"),
            "donationId": allocation["donationId"],
            "requestId": allocation["requestId"],
            "itemType": allocation["itemType"],
            "quantity": allocation["quantity"],
            "pickupLocation": allocation["pickupLocation"],
            "dropoffLocation": allocation["dropoffLocation"],
            "shelterName": allocation["shelterName"],
            "donorName": allocation["donorName"],
            "urgency": allocation["urgency"],
            "matchScore": allocation["matchScore"],
            "status": "Pending",
            "claimedBy": None,
            "createdAt": now,
        }
        deliveries_table().put_item(Item=delivery)
        created_deliveries.append(delivery)

    for donation_id, changes in donation_updates.items():
        updated = dict(donations_by_id[donation_id])
        updated.update(changes)
        donations_table().put_item(Item=updated)

    for request_id, changes in request_updates.items():
        updated = dict(requests_by_id[request_id])
        updated.update(changes)
        requests_table().put_item(Item=updated)

    return response(
        200,
        {
            "matchedCount": len(created_deliveries),
            "createdDeliveries": created_deliveries,
        },
    )
