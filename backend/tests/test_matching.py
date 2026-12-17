import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.matching import (  # noqa: E402
    location_score,
    plan_matches,
    quantity_score,
    score_match,
    urgency_score,
)


def donation(donation_id, location="Navrangpura", quantity=50, item_type="blankets", created="2026-12-17T12:00:00Z"):
    return {
        "donationId": donation_id,
        "donorName": "City Warmth Drive",
        "itemType": item_type,
        "quantity": quantity,
        "location": location,
        "imageUrl": "",
        "status": "Available",
        "createdAt": created,
    }


def request(request_id, location="Navrangpura", quantity_needed=40, urgency="critical", item_type="blankets", created="2026-12-17T12:05:00Z"):
    return {
        "requestId": request_id,
        "shelterName": "Ashray Night Shelter",
        "itemType": item_type,
        "quantityNeeded": quantity_needed,
        "urgency": urgency,
        "location": location,
        "status": "Open",
        "createdAt": created,
    }


class ScoringTests(unittest.TestCase):
    def test_urgency_weights(self):
        self.assertEqual(urgency_score("critical"), 40)
        self.assertEqual(urgency_score("high"), 25)
        self.assertEqual(urgency_score("normal"), 10)

    def test_location_case_insensitive_exact_match(self):
        self.assertEqual(location_score("Navrangpura", "navrangpura "), 30)
        self.assertEqual(location_score("Navrangpura", "Satellite"), 0)

    def test_quantity_fit_is_proportional(self):
        self.assertEqual(quantity_score(50, 40), 30)
        self.assertEqual(quantity_score(20, 40), 15)
        self.assertEqual(quantity_score(10, 40), 8)

    def test_full_score_capped_at_100(self):
        d = donation("don_1", quantity=100)
        r = request("req_1", quantity_needed=40)
        self.assertEqual(score_match(d, r), 100)


class PlanMatchesTests(unittest.TestCase):
    def test_matches_same_item_type_and_creates_pending_delivery(self):
        allocations, donation_updates, request_updates = plan_matches(
            [donation("don_1"), donation("don_2", item_type="jackets")],
            [request("req_1")],
        )
        self.assertEqual(len(allocations), 1)
        allocation = allocations[0]
        self.assertEqual(allocation["donationId"], "don_1")
        self.assertEqual(allocation["requestId"], "req_1")
        self.assertEqual(allocation["quantity"], 40)
        self.assertEqual(allocation["matchScore"], 100)
        self.assertEqual(donation_updates["don_1"], {"quantity": 10, "status": "Available"})
        self.assertEqual(request_updates["req_1"], {"quantityNeeded": 0, "status": "Matched"})

    def test_prioritizes_higher_urgency_request_for_single_donation(self):
        allocations, donation_updates, request_updates = plan_matches(
            [donation("don_1", quantity=30)],
            [
                request("req_normal", urgency="normal", created="2026-12-01T00:00:00Z"),
                request("req_critical", urgency="critical", created="2026-12-02T00:00:00Z"),
            ],
        )
        self.assertEqual(len(allocations), 1)
        self.assertEqual(allocations[0]["requestId"], "req_critical")
        self.assertEqual(allocations[0]["quantity"], 30)
        self.assertEqual(donation_updates["don_1"], {"quantity": 0, "status": "Matched"})
        self.assertEqual(request_updates["req_critical"], {"quantityNeeded": 10, "status": "Open"})
        self.assertNotIn("req_normal", request_updates)

    def test_prefers_same_location_when_quantities_equal(self):
        allocations, _, _ = plan_matches(
            [
                donation("don_far", location="Satellite", quantity=40),
                donation("don_near", location="Navrangpura", quantity=40),
            ],
            [request("req_1", location="Navrangpura", quantity_needed=40)],
        )
        self.assertEqual(allocations[0]["donationId"], "don_near")
        self.assertEqual(allocations[0]["matchScore"], 100)

    def test_exhausted_donations_are_marked_matched(self):
        allocations, donation_updates, _ = plan_matches(
            [donation("don_1", quantity=40)],
            [request("req_1", quantity_needed=40)],
        )
        self.assertEqual(len(allocations), 1)
        self.assertEqual(donation_updates["don_1"], {"quantity": 0, "status": "Matched"})

    def test_ignores_non_available_donations_and_non_open_requests(self):
        d = donation("don_1")
        d["status"] = "Matched"
        r = request("req_1")
        r["status"] = "Matched"
        allocations, donation_updates, request_updates = plan_matches([d], [r])
        self.assertEqual(allocations, [])
        self.assertEqual(donation_updates, {})
        self.assertEqual(request_updates, {})

    def test_no_compatible_item_type_produces_no_delivery(self):
        allocations, _, _ = plan_matches(
            [donation("don_1", item_type="socks")],
            [request("req_1", item_type="blankets")],
        )
        self.assertEqual(allocations, [])


if __name__ == "__main__":
    unittest.main()
