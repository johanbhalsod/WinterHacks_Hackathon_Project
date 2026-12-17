"""Pure smart-matching logic: urgency + location + quantity fit.

Scoring (0-100):
  - Urgency: critical 40, high 25, normal 10
  - Location: exact case-insensitive match 30
  - Quantity fit: up to 30, proportional to how much of the request the
    donation can cover (min(available, needed) / needed)
"""

URGENCY_WEIGHT = {"critical": 40, "high": 25, "normal": 10}
URGENCY_RANK = {"critical": 0, "high": 1, "normal": 2}
LOCATION_WEIGHT = 30
QUANTITY_WEIGHT = 30
MAX_SCORE = 100


def normalize_location(value):
    return " ".join(str(value or "").strip().lower().split())


def urgency_score(urgency):
    return URGENCY_WEIGHT.get(urgency, 0)


def location_score(donation_location, request_location):
    left = normalize_location(donation_location)
    right = normalize_location(request_location)
    if left and left == right:
        return LOCATION_WEIGHT
    return 0


def quantity_score(available, needed):
    needed = int(needed)
    available = int(available)
    if needed <= 0 or available <= 0:
        return 0
    covered = min(available, needed)
    return int(round(QUANTITY_WEIGHT * covered / needed))


def score_match(donation, request):
    """Return an integer match score between 0 and 100."""
    total = (
        urgency_score(request.get("urgency"))
        + location_score(donation.get("location"), request.get("location"))
        + quantity_score(donation.get("quantity", 0), request.get("quantityNeeded", 0))
    )
    return max(0, min(MAX_SCORE, int(total)))


def sort_requests_for_matching(requests):
    return sorted(
        requests,
        key=lambda r: (
            URGENCY_RANK.get(r.get("urgency"), len(URGENCY_RANK)),
            str(r.get("createdAt", "")),
        ),
    )


def sort_donations_for_matching(donations):
    return sorted(
        donations,
        key=lambda d: (str(d.get("createdAt", "")), str(d.get("donationId", ""))),
    )


def plan_matches(donations, requests):
    """Greedily allocate donations to open requests.

    Returns (allocations, donation_updates, request_updates):
      - allocations: list of dicts for new Pending deliveries (no IDs/timestamps)
      - donation_updates: {donationId: {"quantity": remaining, "status": ...}}
      - request_updates: {requestId: {"quantityNeeded": remaining, "status": ...}}

    Donations with leftover stock stay Available with a reduced quantity;
    requests with unmet need stay Open with a reduced quantityNeeded.
    """
    ordered_donations = sort_donations_for_matching(
        [d for d in donations if d.get("status") == "Available"]
    )
    ordered_requests = sort_requests_for_matching(
        [r for r in requests if r.get("status") == "Open"]
    )

    remaining_donation = {}
    donation_by_id = {}
    for donation in ordered_donations:
        donation_id = donation.get("donationId")
        remaining_donation[donation_id] = int(donation.get("quantity", 0))
        donation_by_id[donation_id] = donation

    allocations = []
    request_updates = {}

    for request in ordered_requests:
        request_id = request.get("requestId")
        needed = int(request.get("quantityNeeded", 0))
        if needed <= 0:
            continue

        best_donation_id = None
        best_score = -1
        for donation in ordered_donations:
            donation_id = donation.get("donationId")
            if remaining_donation[donation_id] <= 0:
                continue
            if donation.get("itemType") != request.get("itemType"):
                continue
            candidate = dict(donation)
            candidate["quantity"] = remaining_donation[donation_id]
            score = score_match(candidate, request)
            if score > best_score:
                best_score = score
                best_donation_id = donation_id
            # Tie-break: earlier (older) donation wins because ordered_donations
            # is sorted ascending by createdAt and we only replace on strict >.

        if best_donation_id is None or best_score <= 0:
            continue

        donation = donation_by_id[best_donation_id]
        available = remaining_donation[best_donation_id]
        allocated = min(available, needed)

        remaining_donation[best_donation_id] = available - allocated
        needed -= allocated

        allocations.append(
            {
                "donationId": best_donation_id,
                "requestId": request_id,
                "itemType": donation.get("itemType"),
                "quantity": allocated,
                "pickupLocation": donation.get("location"),
                "dropoffLocation": request.get("location"),
                "shelterName": request.get("shelterName"),
                "donorName": donation.get("donorName"),
                "urgency": request.get("urgency"),
                "matchScore": best_score,
            }
        )
        request_updates[request_id] = {
            "quantityNeeded": needed,
            "status": "Matched" if needed == 0 else "Open",
        }

    donation_updates = {}
    for donation in ordered_donations:
        donation_id = donation.get("donationId")
        original = int(donation.get("quantity", 0))
        remaining = remaining_donation[donation_id]
        if remaining != original:
            donation_updates[donation_id] = {
                "quantity": remaining,
                "status": "Matched" if remaining == 0 else "Available",
            }

    return allocations, donation_updates, request_updates
